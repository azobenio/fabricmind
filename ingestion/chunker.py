"""
FabricMind — Intelligent chunker for scraped documentation.
Chunks by section with overlap for better retrieval context.
"""

import re
from dataclasses import dataclass
from typing import Optional

from ingestion.scraper import ScrapedPage

MAX_CHUNK_TOKENS = 400
OVERLAP_SENTENCES = 2


@dataclass
class Chunk:
    content: str
    heading: str
    chunk_index: int
    token_count: int
    doc_url: str
    doc_title: str
    doc_category: str


def estimate_tokens(text: str) -> int:
    """Rough token estimate: ~1 token per 4 characters for English."""
    return len(text) // 4


def split_sentences(text: str) -> list[str]:
    """Split text into sentences using regex."""
    sentences = re.split(r'(?<=[.!?])\s+', text)
    return [s.strip() for s in sentences if s.strip()]


def chunk_section(
    sentences: list[str],
    heading: str,
    start_index: int,
    doc_url: str,
    doc_title: str,
    doc_category: str,
) -> list[Chunk]:
    """Split a list of sentences into chunks respecting token limits."""
    chunks: list[Chunk] = []
    current_sentences: list[str] = []
    current_tokens = 0
    idx = start_index

    for sentence in sentences:
        s_tokens = estimate_tokens(sentence)

        if current_tokens + s_tokens > MAX_CHUNK_TOKENS and current_sentences:
            text = " ".join(current_sentences)
            chunks.append(Chunk(
                content=text,
                heading=heading,
                chunk_index=idx,
                token_count=estimate_tokens(text),
                doc_url=doc_url,
                doc_title=doc_title,
                doc_category=doc_category,
            ))
            idx += 1
            # Overlap: keep last N sentences for context continuity
            overlap = current_sentences[-OVERLAP_SENTENCES:]
            current_sentences = overlap
            current_tokens = sum(estimate_tokens(s) for s in overlap)

        current_sentences.append(sentence)
        current_tokens += s_tokens

    # Flush remaining sentences
    if current_sentences:
        text = " ".join(current_sentences)
        if estimate_tokens(text) > 20:  # Skip trivially small chunks
            chunks.append(Chunk(
                content=text,
                heading=heading,
                chunk_index=idx,
                token_count=estimate_tokens(text),
                doc_url=doc_url,
                doc_title=doc_title,
                doc_category=doc_category,
            ))
            idx += 1

    return chunks


def chunk_page(page: ScrapedPage) -> list[Chunk]:
    """Chunk all sections of a scraped page."""
    all_chunks: list[Chunk] = []
    idx = 0

    for section in page.sections:
        sentences = split_sentences(section.text)
        if not sentences:
            continue

        section_chunks = chunk_section(
            sentences=sentences,
            heading=section.heading,
            start_index=idx,
            doc_url=page.url,
            doc_title=page.title,
            doc_category=page.category,
        )
        all_chunks.extend(section_chunks)
        idx += len(section_chunks)

    return all_chunks


def chunk_all_pages(pages: list[ScrapedPage]) -> list[Chunk]:
    """Chunk all scraped pages. Returns flat list of all chunks."""
    all_chunks: list[Chunk] = []
    for page in pages:
        page_chunks = chunk_page(page)
        all_chunks.extend(page_chunks)

    print(f"[chunker] Created {len(all_chunks)} chunks from {len(pages)} pages")
    return all_chunks
