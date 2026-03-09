"""
FabricMind — Main ingestion script.
Usage: python -m ingestion.run_ingestion          (deep crawl, ~300 pages)
       python -m ingestion.run_ingestion --quick   (fallback URLs only, ~8 pages)
"""

import asyncio
import sys
import time

from dotenv import load_dotenv

load_dotenv()

from ingestion.scraper import scrape_all, scrape_page
from ingestion.deep_scraper import discover_all_urls
from ingestion.chunker import chunk_all_pages
from ingestion.embedder import embed_and_store

import httpx


async def main():
    quick = "--quick" in sys.argv

    print("=" * 60)
    print("FabricMind — Documentation Ingestion Pipeline")
    print(f"Mode: {'QUICK (fallback URLs)' if quick else 'DEEP (crawl + scrape)'}")
    print("=" * 60)

    t0 = time.time()

    if quick:
        # Quick mode: use original scraper with fallback URLs
        print("\n[1/3] Scraping (quick mode)...")
        pages = await scrape_all()
    else:
        # Deep mode: discover URLs via 2-level crawl, then scrape all
        print("\n[1/4] Discovering Fabric doc URLs (2-level crawl)...")
        urls = await discover_all_urls(max_pages=300)

        print(f"\n[2/4] Scraping {len(urls)} pages...")
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
            "Accept": "text/html",
        }
        sem = asyncio.Semaphore(10)

        async def _scrape(client: httpx.AsyncClient, url: str):
            async with sem:
                return await scrape_page(client, url)

        async with httpx.AsyncClient(headers=headers) as client:
            tasks = [_scrape(client, url) for url in urls]
            results = await asyncio.gather(*tasks, return_exceptions=True)

        pages = [r for r in results if hasattr(r, "url")]
        print(f"[scraper] Successfully scraped {len(pages)}/{len(urls)} pages")

    if not pages:
        print("No pages scraped. Exiting.")
        sys.exit(1)

    # Chunk
    step = "2/3" if quick else "3/4"
    print(f"\n[{step}] Chunking pages into sections...")
    chunks = chunk_all_pages(pages)
    if not chunks:
        print("No chunks created. Exiting.")
        sys.exit(1)

    # Embed & Store
    step = "3/3" if quick else "4/4"
    print(f"\n[{step}] Generating embeddings and storing in Supabase...")
    await embed_and_store(chunks)

    elapsed = time.time() - t0
    print(f"\nDone in {elapsed:.1f}s")
    print(f"Pages: {len(pages)} | Chunks: {len(chunks)}")


if __name__ == "__main__":
    asyncio.run(main())
