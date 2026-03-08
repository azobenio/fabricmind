"""
FabricMind — Re-ranking service using Cohere.
Takes top-N retrieved chunks and re-ranks them for precision.
Falls back to original score ordering if Cohere is unavailable.
"""

import os
from typing import Optional

from dotenv import load_dotenv

load_dotenv()

COHERE_API_KEY = os.environ.get("COHERE_API_KEY", "")

# Only initialize Cohere client if API key is provided
co = None
if COHERE_API_KEY:
    try:
        import cohere
        co = cohere.Client(COHERE_API_KEY)
    except ImportError:
        print("[reranker] cohere package not installed, using fallback scoring")


def rerank_chunks(
    query: str,
    chunks: list[dict],
    top_n: int = 3,
) -> list[dict]:
    """
    Re-rank chunks using Cohere Rerank API.
    Falls back to sorting by vector similarity score if Cohere is unavailable.
    """
    if not chunks:
        return []

    if co is not None:
        try:
            docs = [c.get("content", "") for c in chunks]
            response = co.rerank(
                query=query,
                documents=docs,
                model="rerank-english-v3.0",
                top_n=top_n,
            )
            reranked = []
            for result in response.results:
                chunk = chunks[result.index].copy()
                chunk["rerank_score"] = result.relevance_score
                reranked.append(chunk)
            return reranked
        except Exception as e:
            print(f"[reranker] Cohere rerank failed: {e}, using fallback")

    # Fallback: sort by original vector similarity score
    sorted_chunks = sorted(chunks, key=lambda c: c.get("score", 0), reverse=True)
    return sorted_chunks[:top_n]
