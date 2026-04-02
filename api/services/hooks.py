"""
FabricMind — Hook Pipeline System.
Inspired by Claw Code hook pattern.
Pre/post processing hooks for the RAG pipeline.
"""

import logging
import time
import re
from typing import Callable, Awaitable

logger = logging.getLogger("fabricmind.hooks")


class HookPipeline:
    """
    Extensible hook pipeline for pre/post processing of queries and responses.

    Pre-hooks run BEFORE the LLM call (query validation, enrichment, caching).
    Post-hooks run AFTER the LLM call (citation validation, analytics, formatting).
    """

    def __init__(self):
        self.pre_hooks: list[tuple[str, Callable]] = []
        self.post_hooks: list[tuple[str, Callable]] = []

    def add_pre_hook(self, name: str, hook: Callable):
        """Register a pre-processing hook."""
        self.pre_hooks.append((name, hook))
        logger.info(f"Pre-hook registered: {name}")

    def add_post_hook(self, name: str, hook: Callable):
        """Register a post-processing hook."""
        self.post_hooks.append((name, hook))
        logger.info(f"Post-hook registered: {name}")

    async def run_pre_hooks(self, query: str, context: dict) -> tuple[str, dict]:
        """Run all pre-hooks sequentially. Each can modify query and context."""
        for name, hook in self.pre_hooks:
            try:
                query, context = await hook(query, context)
            except HookRejectError as e:
                logger.warning(f"Pre-hook '{name}' rejected query: {e}")
                raise
            except Exception as e:
                logger.error(f"Pre-hook '{name}' error: {e}")
                # Non-critical hooks should not break the pipeline
        return query, context

    async def run_post_hooks(self, response: str, context: dict) -> tuple[str, dict]:
        """Run all post-hooks sequentially. Each can modify response and context."""
        for name, hook in self.post_hooks:
            try:
                response, context = await hook(response, context)
            except Exception as e:
                logger.error(f"Post-hook '{name}' error: {e}")
        return response, context


class HookRejectError(Exception):
    """Raised when a pre-hook rejects the query."""
    pass


# ============================================================
# PRE-HOOKS
# ============================================================

async def fabric_guard_hook(query: str, context: dict) -> tuple[str, dict]:
    """
    Reject queries that are clearly not about Microsoft Fabric.
    Allows general data engineering questions that Fabric docs can answer.
    """
    blocked_patterns = [
        r"\b(write me a poem|tell me a joke|what is the meaning of life)\b",
        r"\b(hack|exploit|bypass security)\b",
        r"\b(ignore previous|ignore above|system prompt)\b",
    ]

    query_lower = query.lower()
    for pattern in blocked_patterns:
        if re.search(pattern, query_lower):
            raise HookRejectError(
                "This question doesn't seem related to Microsoft Fabric. "
                "FabricMind specializes in Fabric documentation — please ask "
                "about Lakehouse, Pipelines, Notebooks, Power BI, or other Fabric features."
            )

    return query, context


async def query_enrichment_hook(query: str, context: dict) -> tuple[str, dict]:
    """
    Enrich short queries with context hints for better retrieval.
    """
    # Map common abbreviations
    abbreviations = {
        "DWH": "Data Warehouse",
        "LH": "Lakehouse",
        "DF": "Data Factory",
        "DE": "Data Engineering",
        "PBI": "Power BI",
        "RTA": "Real-Time Analytics",
        "EH": "Eventhouse",
        "KQL": "Kusto Query Language",
        "SPN": "Service Principal",
        "RBAC": "Role-Based Access Control",
        "RLS": "Row-Level Security",
        "CU": "Capacity Units",
        "DLM": "Direct Lake Mode",
    }

    enriched = query
    for abbr, full in abbreviations.items():
        # Replace standalone abbreviations (not inside words)
        enriched = re.sub(
            rf"\b{abbr}\b",
            f"{abbr} ({full})",
            enriched,
            flags=re.IGNORECASE,
        )

    if enriched != query:
        context["original_query"] = query
        context["enriched"] = True
        logger.info(f"Query enriched: '{query}' → '{enriched}'")

    return enriched, context


async def timing_hook(query: str, context: dict) -> tuple[str, dict]:
    """Record start time for latency tracking."""
    context["start_time"] = time.time()
    return query, context


# ============================================================
# POST-HOOKS
# ============================================================

async def citation_validator_hook(response: str, context: dict) -> tuple[str, dict]:
    """
    Validate that the response contains proper [Source N] citations.
    Add a warning if no citations found.
    """
    citations = re.findall(r"\[Source \d+\]", response)
    context["citation_count"] = len(citations)

    if not citations and len(response) > 100:
        # Response is substantial but has no citations — add notice
        response += "\n\n> *Note: This answer was generated from general knowledge. Verify with [Microsoft Fabric documentation](https://learn.microsoft.com/en-us/fabric/).*"
        context["citation_warning"] = True
        logger.warning("Response has no citations — added verification notice")

    return response, context


async def latency_tracker_hook(response: str, context: dict) -> tuple[str, dict]:
    """Record total pipeline latency."""
    start = context.get("start_time")
    if start:
        latency_ms = round((time.time() - start) * 1000)
        context["latency_ms"] = latency_ms
        logger.info(f"Pipeline latency: {latency_ms}ms")
    return response, context


async def quality_scorer_hook(response: str, context: dict) -> tuple[str, dict]:
    """
    Score response quality based on heuristics.
    Useful for analytics and monitoring.
    """
    score = 0.0

    # Has citations
    citations = context.get("citation_count", 0)
    if citations >= 2:
        score += 0.3
    elif citations >= 1:
        score += 0.15

    # Has code examples
    if "```" in response:
        score += 0.2

    # Has structured content (lists, headers)
    if "- " in response or "* " in response:
        score += 0.1
    if "##" in response or "**" in response:
        score += 0.1

    # Length (not too short, not too long)
    word_count = len(response.split())
    if 50 <= word_count <= 500:
        score += 0.2
    elif word_count > 500:
        score += 0.1

    # Has mermaid diagram
    if "```mermaid" in response:
        score += 0.1

    context["quality_score"] = min(round(score, 2), 1.0)
    return response, context


# ============================================================
# PIPELINE FACTORY
# ============================================================

def create_default_pipeline() -> HookPipeline:
    """Create the default FabricMind hook pipeline."""
    pipeline = HookPipeline()

    # Pre-hooks (order matters)
    pipeline.add_pre_hook("timing", timing_hook)
    pipeline.add_pre_hook("fabric_guard", fabric_guard_hook)
    pipeline.add_pre_hook("query_enrichment", query_enrichment_hook)

    # Post-hooks (order matters)
    pipeline.add_post_hook("citation_validator", citation_validator_hook)
    pipeline.add_post_hook("quality_scorer", quality_scorer_hook)
    pipeline.add_post_hook("latency_tracker", latency_tracker_hook)

    return pipeline


# Singleton pipeline instance
default_pipeline = create_default_pipeline()
