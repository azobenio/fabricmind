"""
FabricMind — Vector retrieval service.
Queries Supabase pgvector for semantically similar chunks.
"""

import os

from dotenv import load_dotenv
from openai import AsyncOpenAI

from ingestion.config import EMBEDDING_MODEL
from api.models.schemas import Source
from api.services.supabase_client import get_supabase

load_dotenv()

openai_client = AsyncOpenAI(api_key=os.environ.get("OPENAI_API_KEY", ""))


async def get_query_embedding(query: str) -> list[float]:
    """Generate embedding for a search query."""
    response = await openai_client.embeddings.create(
        model=EMBEDDING_MODEL,
        input=query,
    )
    return response.data[0].embedding


async def retrieve_chunks(
    query: str,
    match_count: int = 8,
    category: str | None = None,
) -> list[dict]:
    """Retrieve the most relevant chunks for a query."""
    embedding = await get_query_embedding(query)

    params = {
        "query_embedding": embedding,
        "match_count": match_count,
    }
    if category:
        params["category_filter"] = category

    result = get_supabase().rpc("match_chunks", params).execute()
    return result.data or []


def format_sources(chunks: list[dict]) -> list[Source]:
    """Convert raw chunk dicts to Source models for the API response."""
    seen_urls: set[str] = set()
    sources: list[Source] = []

    for chunk in chunks:
        url = chunk.get("doc_url", "")
        if url in seen_urls:
            continue
        seen_urls.add(url)

        raw_content = chunk.get("content", "")
        snippet = raw_content[:280].rsplit(" ", 1)[0] + "…" if len(raw_content) > 280 else raw_content

        sources.append(Source(
            title=chunk.get("doc_title", "Unknown"),
            url=url,
            category=chunk.get("doc_category", "General"),
            heading=chunk.get("heading", ""),
            score=round(chunk.get("rerank_score", chunk.get("score", 0)), 3),
            snippet=snippet,
        ))

    return sources
