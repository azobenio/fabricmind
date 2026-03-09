"""
FabricMind — Deep scraper: crawls Microsoft Fabric docs
starting from hub pages, following internal links 2 levels deep.
"""

import asyncio
import re
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

BASE = "https://learn.microsoft.com"
FABRIC_PREFIX = "/en-us/fabric/"

# Hub pages to start crawling from (cover all Fabric areas)
SEED_URLS = [
    f"{BASE}/en-us/fabric/get-started/microsoft-fabric-overview",
    f"{BASE}/en-us/fabric/get-started/fabric-trial",
    f"{BASE}/en-us/fabric/get-started/workspaces",
    f"{BASE}/en-us/fabric/data-engineering/lakehouse-overview",
    f"{BASE}/en-us/fabric/data-engineering/create-lakehouse",
    f"{BASE}/en-us/fabric/data-engineering/notebook-overview",
    f"{BASE}/en-us/fabric/data-engineering/spark-compute",
    f"{BASE}/en-us/fabric/data-factory/data-factory-overview",
    f"{BASE}/en-us/fabric/data-factory/create-first-pipeline-with-sample-data",
    f"{BASE}/en-us/fabric/data-factory/connector-overview",
    f"{BASE}/en-us/fabric/data-factory/dataflow-gen2-overview",
    f"{BASE}/en-us/fabric/data-warehouse/data-warehousing",
    f"{BASE}/en-us/fabric/data-warehouse/create-warehouse",
    f"{BASE}/en-us/fabric/data-warehouse/sql-query-editor",
    f"{BASE}/en-us/fabric/data-warehouse/tables",
    f"{BASE}/en-us/fabric/data-science/data-science-overview",
    f"{BASE}/en-us/fabric/data-science/machine-learning-model",
    f"{BASE}/en-us/fabric/data-science/machine-learning-experiment",
    f"{BASE}/en-us/fabric/real-time-intelligence/overview",
    f"{BASE}/en-us/fabric/real-time-intelligence/event-streams/overview",
    f"{BASE}/en-us/fabric/real-time-intelligence/create-database",
    f"{BASE}/en-us/fabric/onelake/onelake-overview",
    f"{BASE}/en-us/fabric/onelake/onelake-shortcuts-overview",
    f"{BASE}/en-us/fabric/onelake/onelake-security",
    f"{BASE}/en-us/fabric/admin/admin-overview",
    f"{BASE}/en-us/fabric/admin/admin-center",
    f"{BASE}/en-us/fabric/security/security-overview",
    f"{BASE}/en-us/fabric/governance/governance-compliance-overview",
    f"{BASE}/en-us/fabric/cicd/cicd-overview",
    f"{BASE}/en-us/fabric/get-started/copilot-fabric-overview",
    f"{BASE}/en-us/fabric/get-started/direct-lake-overview",
    f"{BASE}/en-us/fabric/data-engineering/delta-optimization",
    f"{BASE}/en-us/fabric/data-warehouse/monitoring-overview",
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
    "Accept": "text/html",
}


def normalize_url(base_url: str, href: str) -> str | None:
    """Resolve a relative link and return a clean Fabric doc URL or None."""
    # Skip anchors, media, non-doc links
    if not href or href.startswith("#") or href.startswith("mailto:"):
        return None
    if any(href.endswith(ext) for ext in (".png", ".jpg", ".gif", ".svg", ".pdf", ".zip")):
        return None

    # Resolve relative URLs
    full = urljoin(base_url, href).split("?")[0].split("#")[0]

    # Must be a Fabric doc
    parsed = urlparse(full)
    if parsed.hostname != "learn.microsoft.com":
        return None
    if FABRIC_PREFIX not in parsed.path:
        return None

    return full


async def extract_links(client: httpx.AsyncClient, url: str) -> set[str]:
    """Fetch a page and extract all internal Fabric doc links."""
    try:
        resp = await client.get(url, timeout=15, follow_redirects=True)
        resp.raise_for_status()
    except Exception:
        return set()

    soup = BeautifulSoup(resp.text, "html.parser")
    links = set()

    for a in soup.find_all("a", href=True):
        resolved = normalize_url(url, a["href"])
        if resolved:
            links.add(resolved)

    return links


async def discover_all_urls(max_pages: int = 300) -> list[str]:
    """
    Two-level crawl:
    1. Start from seed URLs
    2. Follow links found on each seed page
    Returns deduplicated list of Fabric doc URLs.
    """
    all_urls: set[str] = set(SEED_URLS)
    sem = asyncio.Semaphore(10)

    async with httpx.AsyncClient(headers=HEADERS) as client:
        # Level 1: extract links from all seed pages
        async def _crawl(url: str) -> set[str]:
            async with sem:
                return await extract_links(client, url)

        print(f"[deep_scraper] Level 1: crawling {len(SEED_URLS)} seed pages...")
        tasks = [_crawl(url) for url in SEED_URLS]
        results = await asyncio.gather(*tasks)

        for link_set in results:
            all_urls.update(link_set)

        level1_count = len(all_urls)
        print(f"[deep_scraper] Found {level1_count} URLs after level 1")

        # Level 2: crawl newly discovered pages (cap to avoid explosion)
        new_urls = list(all_urls - set(SEED_URLS))[:100]
        if new_urls:
            print(f"[deep_scraper] Level 2: crawling {len(new_urls)} new pages...")
            tasks2 = [_crawl(url) for url in new_urls]
            results2 = await asyncio.gather(*tasks2)

            for link_set in results2:
                all_urls.update(link_set)

        final = sorted(all_urls)[:max_pages]
        print(f"[deep_scraper] Total unique Fabric URLs: {len(final)}")
        return final


if __name__ == "__main__":
    urls = asyncio.run(discover_all_urls())
    print(f"\nDiscovered {len(urls)} URLs")
    for u in urls[:20]:
        print(f"  {u}")
