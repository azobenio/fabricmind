"""
FabricMind — Scraper for Microsoft Fabric documentation.
Fetches pages from the official sitemap or fallback URLs,
extracts structured sections with headings.
"""

import asyncio
import hashlib
import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from typing import Optional

import httpx
from bs4 import BeautifulSoup

FABRIC_SITEMAP = "https://learn.microsoft.com/en-us/fabric/sitemap.xml"
MAX_PAGES = 500
CONCURRENT_REQUESTS = 10

FALLBACK_URLS = [
    "https://learn.microsoft.com/en-us/fabric/get-started/microsoft-fabric-overview",
    "https://learn.microsoft.com/en-us/fabric/data-engineering/lakehouse-overview",
    "https://learn.microsoft.com/en-us/fabric/data-factory/data-factory-overview",
    "https://learn.microsoft.com/en-us/fabric/data-warehouse/data-warehousing",
    "https://learn.microsoft.com/en-us/fabric/data-science/data-science-overview",
    "https://learn.microsoft.com/en-us/fabric/real-time-intelligence/overview",
    "https://learn.microsoft.com/en-us/fabric/onelake/onelake-overview",
    "https://learn.microsoft.com/en-us/fabric/admin/admin-overview",
]

CATEGORY_MAP = {
    "get-started": "Getting Started",
    "data-engineering": "Data Engineering",
    "data-factory": "Data Factory",
    "data-warehouse": "Data Warehouse",
    "data-science": "Data Science",
    "real-time-intelligence": "Real-Time Intelligence",
    "real-time-analytics": "Real-Time Intelligence",
    "onelake": "OneLake",
    "admin": "Administration",
    "governance": "Governance",
    "cicd": "CI/CD",
    "security": "Security",
}


@dataclass
class ScrapedSection:
    heading: str
    text: str


@dataclass
class ScrapedPage:
    url: str
    title: str
    category: str
    sections: list[ScrapedSection] = field(default_factory=list)
    checksum: str = ""


def detect_category(url: str) -> str:
    """Extract Fabric category from URL path."""
    for key, label in CATEGORY_MAP.items():
        if f"/fabric/{key}/" in url:
            return label
    return "General"


async def get_fabric_urls(client: httpx.AsyncClient) -> list[str]:
    """Fetch URLs from Microsoft Fabric sitemap, fallback to hardcoded list."""
    try:
        resp = await client.get(FABRIC_SITEMAP, timeout=20)
        resp.raise_for_status()
        root = ET.fromstring(resp.text)
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}

        urls = []
        for loc in root.findall(".//s:loc", ns):
            url = loc.text.strip() if loc.text else ""
            # Only keep /fabric/ doc pages, exclude media/image URLs
            if "/fabric/" in url and not url.endswith((".png", ".jpg", ".gif", ".svg")):
                urls.append(url)

        if urls:
            print(f"[scraper] Found {len(urls)} URLs from sitemap")
            return urls[:MAX_PAGES]
    except Exception as e:
        print(f"[scraper] Sitemap fetch failed: {e}")

    print(f"[scraper] Using {len(FALLBACK_URLS)} fallback URLs")
    return FALLBACK_URLS


def extract_sections(soup: BeautifulSoup) -> list[ScrapedSection]:
    """Extract text sections grouped by headings from the main content area."""
    main = soup.select_one("main") or soup.select_one("#main-column") or soup
    sections: list[ScrapedSection] = []
    current_heading = "Introduction"
    current_text: list[str] = []

    for el in main.find_all(["h1", "h2", "h3", "p", "li", "pre", "code", "td"]):
        tag = el.name
        text = el.get_text(strip=True)
        if not text or len(text) < 5:
            continue

        if tag in ("h1", "h2", "h3"):
            # Save previous section
            if current_text:
                joined = "\n".join(current_text)
                if len(joined) > 50:
                    sections.append(ScrapedSection(heading=current_heading, text=joined))
            current_heading = text
            current_text = []
        else:
            current_text.append(text)

    # Don't forget the last section
    if current_text:
        joined = "\n".join(current_text)
        if len(joined) > 50:
            sections.append(ScrapedSection(heading=current_heading, text=joined))

    return sections


async def scrape_page(client: httpx.AsyncClient, url: str) -> Optional[ScrapedPage]:
    """Scrape a single Fabric documentation page."""
    try:
        resp = await client.get(url, timeout=15, follow_redirects=True)
        resp.raise_for_status()
    except Exception as e:
        print(f"[scraper] Failed to fetch {url}: {e}")
        return None

    soup = BeautifulSoup(resp.text, "html.parser")

    title_el = soup.select_one("h1") or soup.select_one("title")
    title = title_el.get_text(strip=True) if title_el else url.split("/")[-1]

    sections = extract_sections(soup)
    if not sections:
        return None

    full_text = "\n".join(s.text for s in sections)
    checksum = hashlib.sha256(full_text.encode()).hexdigest()

    return ScrapedPage(
        url=url,
        title=title,
        category=detect_category(url),
        sections=sections,
        checksum=checksum,
    )


async def scrape_all(max_concurrent: int = CONCURRENT_REQUESTS) -> list[ScrapedPage]:
    """Scrape all Fabric documentation pages with concurrency control."""
    headers = {
        "User-Agent": "FabricMind-Bot/1.0 (RAG documentation indexer)",
        "Accept": "text/html",
    }
    semaphore = asyncio.Semaphore(max_concurrent)

    async with httpx.AsyncClient(headers=headers) as client:
        urls = await get_fabric_urls(client)

        async def _scrape(url: str) -> Optional[ScrapedPage]:
            async with semaphore:
                return await scrape_page(client, url)

        tasks = [_scrape(url) for url in urls]
        results = await asyncio.gather(*tasks, return_exceptions=True)

    pages = [r for r in results if isinstance(r, ScrapedPage)]
    print(f"[scraper] Successfully scraped {len(pages)}/{len(urls)} pages")
    return pages
