"""
FabricMind — Main ingestion script.
Usage: python -m ingestion.run_ingestion
"""

import asyncio
import sys
import time

from dotenv import load_dotenv

load_dotenv()

from ingestion.scraper import scrape_all
from ingestion.chunker import chunk_all_pages
from ingestion.embedder import embed_and_store


async def main():
    print("=" * 60)
    print("FabricMind — Documentation Ingestion Pipeline")
    print("=" * 60)

    t0 = time.time()

    # Step 1: Scrape
    print("\n[1/3] Scraping Microsoft Fabric documentation...")
    pages = await scrape_all()
    if not pages:
        print("No pages scraped. Exiting.")
        sys.exit(1)

    # Step 2: Chunk
    print("\n[2/3] Chunking pages into sections...")
    chunks = chunk_all_pages(pages)
    if not chunks:
        print("No chunks created. Exiting.")
        sys.exit(1)

    # Step 3: Embed & Store
    print("\n[3/3] Generating embeddings and storing in Supabase...")
    await embed_and_store(chunks)

    elapsed = time.time() - t0
    print(f"\nDone in {elapsed:.1f}s")
    print(f"Pages: {len(pages)} | Chunks: {len(chunks)}")


if __name__ == "__main__":
    asyncio.run(main())
