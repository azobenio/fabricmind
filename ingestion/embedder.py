"""
FabricMind — Embedding generator + Supabase storage.
Generates embeddings via OpenAI and stores chunks in pgvector.
Handles deduplication via document checksums.
"""

import asyncio
import os
from dataclasses import asdict

from dotenv import load_dotenv
from openai import AsyncOpenAI
from supabase import create_client, Client

from ingestion.chunker import Chunk
from ingestion.config import EMBEDDING_MODEL

load_dotenv()

BATCH_SIZE = 30  # Keep well under OpenAI's 300k token/request limit
MAX_CONCURRENT_BATCHES = 3

openai_client = AsyncOpenAI(api_key=os.environ.get("OPENAI_API_KEY", ""))

supabase: Client = create_client(
    os.environ.get("SUPABASE_URL", ""),
    os.environ.get("SUPABASE_SERVICE_KEY", ""),
)


def doc_already_indexed(url: str, checksum: str) -> bool:
    """Check if a document with the same URL and checksum already exists."""
    result = (
        supabase.table("documents")
        .select("checksum")
        .eq("url", url)
        .execute()
    )
    if result.data and result.data[0]["checksum"] == checksum:
        return True
    return False


def upsert_document(url: str, title: str, category: str, checksum: str, chunk_count: int) -> str:
    """Insert or update a document record. Returns the document ID."""
    result = (
        supabase.table("documents")
        .upsert(
            {
                "url": url,
                "title": title,
                "category": category,
                "checksum": checksum,
                "chunk_count": chunk_count,
            },
            on_conflict="url",
        )
        .execute()
    )
    return result.data[0]["id"]


def delete_old_chunks(document_id: str) -> None:
    """Remove existing chunks for a document before re-indexing."""
    supabase.table("chunks").delete().eq("document_id", document_id).execute()


def push_chunks_to_supabase(document_id: str, chunks: list[dict]) -> None:
    """Insert chunks with embeddings into Supabase in batches."""
    batch_size = 50
    for i in range(0, len(chunks), batch_size):
        batch = chunks[i : i + batch_size]
        rows = [
            {
                "document_id": document_id,
                "content": c["content"],
                "heading": c["heading"],
                "chunk_index": c["chunk_index"],
                "token_count": c["token_count"],
                "embedding": c["embedding"],
                "metadata": {
                    "doc_url": c["doc_url"],
                    "doc_title": c["doc_title"],
                    "doc_category": c["doc_category"],
                },
            }
            for c in batch
        ]
        supabase.table("chunks").insert(rows).execute()


def truncate_text(text: str, max_chars: int = 20000) -> str:
    """Truncate text to fit within embedding model's 8192 token limit.
    Conservative: ~3 chars/token for technical docs with code."""
    if len(text) <= max_chars:
        return text
    return text[:max_chars]


async def generate_embeddings(texts: list[str]) -> list[list[float]]:
    """Generate embeddings for a batch of texts using OpenAI, with retry on failure."""
    # Truncate any oversized texts before sending
    safe_texts = [truncate_text(t) for t in texts]

    for attempt in range(3):
        try:
            response = await openai_client.embeddings.create(
                model=EMBEDDING_MODEL,
                input=safe_texts,
            )
            return [item.embedding for item in response.data]
        except Exception as e:
            err_str = str(e)
            if attempt < 2:
                # If batch too large in total tokens, split in half
                if ("max_tokens" in err_str or "maximum context" in err_str) and len(safe_texts) > 1:
                    mid = len(safe_texts) // 2
                    first = await generate_embeddings(safe_texts[:mid])
                    second = await generate_embeddings(safe_texts[mid:])
                    return first + second
                print(f"[embedder] Retry {attempt + 1}/3: {e}")
                await asyncio.sleep(2 ** attempt)
            else:
                raise


async def embed_and_store(chunks: list[Chunk]) -> None:
    """Full pipeline: generate embeddings, deduplicate, store in Supabase."""
    if not chunks:
        print("[embedder] No chunks to process")
        return

    # Group chunks by document URL
    doc_chunks: dict[str, list[Chunk]] = {}
    for chunk in chunks:
        doc_chunks.setdefault(chunk.doc_url, []).append(chunk)

    total_stored = 0

    import hashlib

    for url, url_chunks in doc_chunks.items():
        first = url_chunks[0]

        # Deduplication: skip if document content hasn't changed
        combined = "".join(c.content for c in url_chunks)
        checksum = hashlib.sha256(combined.encode()).hexdigest()

        if doc_already_indexed(url, checksum):
            print(f"[embedder] Skipping (unchanged): {first.doc_title}")
            continue

        try:
            # Generate embeddings in batches
            texts = [c.content for c in url_chunks]
            all_embeddings: list[list[float]] = []

            semaphore = asyncio.Semaphore(MAX_CONCURRENT_BATCHES)

            async def _embed_batch(batch_texts: list[str]) -> list[list[float]]:
                async with semaphore:
                    return await generate_embeddings(batch_texts)

            tasks = []
            for i in range(0, len(texts), BATCH_SIZE):
                batch = texts[i : i + BATCH_SIZE]
                tasks.append(_embed_batch(batch))

            results = await asyncio.gather(*tasks)
            for batch_embeddings in results:
                all_embeddings.extend(batch_embeddings)
        except Exception as e:
            print(f"[embedder] SKIPPED (error): {first.doc_title} — {e}")
            continue

        # Upsert document and clear old chunks
        doc_id = upsert_document(
            url=url,
            title=first.doc_title,
            category=first.doc_category,
            checksum=checksum,
            chunk_count=len(url_chunks),
        )
        delete_old_chunks(doc_id)

        # Prepare chunk dicts with embeddings
        chunk_dicts = []
        for chunk, embedding in zip(url_chunks, all_embeddings):
            d = {
                "content": chunk.content,
                "heading": chunk.heading,
                "chunk_index": chunk.chunk_index,
                "token_count": chunk.token_count,
                "doc_url": chunk.doc_url,
                "doc_title": chunk.doc_title,
                "doc_category": chunk.doc_category,
                "embedding": embedding,
            }
            chunk_dicts.append(d)

        push_chunks_to_supabase(doc_id, chunk_dicts)
        total_stored += len(chunk_dicts)
        print(f"[embedder] Stored {len(chunk_dicts)} chunks for: {first.doc_title}")

    print(f"[embedder] Total chunks stored: {total_stored}")
