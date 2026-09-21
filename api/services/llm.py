"""
FabricMind — LLM service for answer generation.
Uses provider abstraction with RAG context to produce cited answers.
Supports both batch and streaming (SSE) modes.
Integrates hook pipeline and tool manifest.
"""

import os
import json
import logging
from collections.abc import AsyncGenerator

from dotenv import load_dotenv

from api.services.providers import router as provider_router
from api.services.hooks import default_pipeline, HookRejectError
from api.services.tools import manifest as tool_manifest

load_dotenv()

logger = logging.getLogger("fabricmind.llm")

SYSTEM_PROMPT = """You are FabricMind, an expert AI assistant specialized in Microsoft Fabric documentation.

Rules:
- Answer questions based ONLY on the provided context chunks.
- Cite your sources using [Source N] notation where N matches the chunk number.
- If the context doesn't contain enough information, say so clearly.
- Be concise but thorough. Use bullet points for lists.
- Include code examples from the documentation when relevant.
- When explaining architectures, data flows, or multi-step processes, include a Mermaid diagram in a ```mermaid code block to visualize the concept.
- For Microsoft Fabric architecture diagrams, use `graph LR` with subgraphs. CRITICAL: every node ID must be globally unique across ALL subgraphs (never reuse S1, B1, etc. in different subgraphs). Use descriptive prefixes. Example for Medallion Architecture:
  ```mermaid
  graph LR
    subgraph SRC["🗃️ Data Sources"]
      src1[Azure SQL]
      src2[REST APIs]
      src3[Files / ADLS]
    end
    subgraph ING["⚙️ Ingestion — Data Factory"]
      ing1[Pipelines]
      ing2[Dataflows Gen2]
      ing3[Spark Notebooks]
    end
    subgraph BRONZE["🥉 Bronze — Raw"]
      br1[Lakehouse]
      br2[KQL Database]
    end
    subgraph SILVER["🥈 Silver — Cleansed"]
      si1[Lakehouse]
      si2[Warehouse]
    end
    subgraph GOLD["🥇 Gold — Curated"]
      go1[Lakehouse Production]
      go2[Lakehouse Finance]
      go3[Lakehouse HR]
    end
    subgraph RPT["📊 Reporting"]
      rp1[Semantic Models]
      rp2[Power BI Reports]
    end
    SRC --> ING --> BRONZE --> SILVER --> GOLD --> RPT
  ```
- Adapt the diagram to the specific topic: show only the relevant Fabric components (OneLake, Lakehouse, Warehouse, Eventhouse, Data Factory, Spark, Power BI, Real-Time Analytics, etc.).
- Prefer `graph LR` (left-right) for data flow and pipeline diagrams, `graph TD` (top-down) for hierarchical or component breakdowns.
- NEVER reuse a node ID in two different subgraphs — always use unique prefixes (src1, br1, si1, go1…).
- Answer in the same language as the user's question.
- At the very end of your answer, on a NEW line, provide exactly 3 short follow-up questions the user might want to ask next, formatted as:
  FOLLOW_UP: question 1 | question 2 | question 3
  The follow-up questions should be in the same language as the user's question, relevant to the topic discussed, and help the user explore deeper.

{tool_context}"""


def get_system_prompt() -> str:
    """Build system prompt with dynamic tool context."""
    tool_context = tool_manifest.get_tool_descriptions_for_llm()
    return SYSTEM_PROMPT.format(tool_context=tool_context)


def build_context(chunks: list[dict]) -> str:
    """Format retrieved chunks into a context string for the LLM."""
    parts = []
    for i, chunk in enumerate(chunks, 1):
        title = chunk.get("doc_title", "Unknown")
        heading = chunk.get("heading", "")
        url = chunk.get("doc_url", "")
        content = chunk.get("content", "")

        header = f"[Source {i}] {title}"
        if heading:
            header += f" > {heading}"
        header += f"\nURL: {url}"

        parts.append(f"{header}\n{content}")

    return "\n\n---\n\n".join(parts)


async def generate_answer(
    query: str,
    chunks: list[dict],
    conversation_history: list[dict] | None = None,
    preferred_provider: str | None = None,
) -> tuple[str, list[str]]:
    """Generate an answer using the provider router with hook pipeline."""
    # --- Pre-hooks ---
    hook_context = {"chunks_count": len(chunks)}
    try:
        query, hook_context = await default_pipeline.run_pre_hooks(query, hook_context)
    except HookRejectError as e:
        return str(e), []

    # Detect tool intent
    tool_intent = tool_manifest.detect_tool_intent(query)
    if tool_intent:
        hook_context["tool_intent"] = tool_intent
        logger.info(f"Tool intent detected: {tool_intent}")

    context = build_context(chunks)

    messages = [{"role": "system", "content": get_system_prompt()}]

    # Add conversation history (last 6 messages for context window management)
    if conversation_history:
        for msg in conversation_history[-6:]:
            messages.append({
                "role": msg["role"],
                "content": msg["content"],
            })

    # Add current query with context
    user_message = f"""Context from Microsoft Fabric documentation:

{context}

---

Question: {query}"""

    messages.append({"role": "user", "content": user_message})

    # --- Provider Router (with automatic fallback) ---
    raw = await provider_router.generate(messages, preferred_provider=preferred_provider)

    if not raw:
        raw = "I could not generate an answer."

    # --- Post-hooks ---
    raw, hook_context = await default_pipeline.run_post_hooks(raw, hook_context)

    logger.info(
        f"Answer generated | provider: {provider_router.get_available_providers()[0].name if provider_router.get_available_providers() else 'none'} "
        f"| quality: {hook_context.get('quality_score', 'N/A')} "
        f"| citations: {hook_context.get('citation_count', 'N/A')} "
        f"| latency: {hook_context.get('latency_ms', 'N/A')}ms"
    )

    return parse_answer_and_suggestions(raw)


def parse_answer_and_suggestions(raw: str) -> tuple[str, list[str]]:
    """Extract the answer and follow-up suggestions from the LLM output."""
    suggestions: list[str] = []
    answer = raw

    if "FOLLOW_UP:" in raw:
        parts = raw.rsplit("FOLLOW_UP:", 1)
        answer = parts[0].strip()
        raw_suggestions = parts[1].strip()
        suggestions = [s.strip() for s in raw_suggestions.split("|") if s.strip()][:3]

    return answer, suggestions


CERTIFICATION_INFO = {
    "DP-600": {
        "name": "DP-600",
        "title": "Microsoft Fabric Analytics Engineer Associate",
        "focus": "analytics engineering, semantic models, Power BI integration, data modeling, DAX, and report optimization",
    },
    "DP-700": {
        "name": "DP-700",
        "title": "Microsoft Fabric Data Engineer Associate",
        "focus": "data ingestion, transformation, lakehouse architecture, Spark notebooks, data pipelines, data warehousing, orchestration, and real-time analytics",
    },
}

QUIZ_PROMPT = """You are a Microsoft Fabric certification exam question writer for the {certification} exam ({cert_title}).

This certification focuses on: {cert_focus}.

Based on the provided documentation context, generate exactly {count} multiple-choice questions.

Rules:
- Each question must have exactly 4 options (A, B, C, D)
- Only ONE option is correct
- Questions should test practical understanding, not just memorization
- Questions must be relevant to the {certification} exam scope
- Difficulty level: {difficulty}
- Language: {language_name}
- Include a brief explanation for the correct answer
- Include a hint about which source the question relates to

Respond ONLY with a JSON array in this exact format:
[
  {{
    "id": 1,
    "question": "The question text",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_index": 0,
    "explanation": "Brief explanation of why the correct answer is right",
    "source_hint": "Related topic or source title",
    "difficulty": "{difficulty}"
  }}
]

Do not include any text outside the JSON array."""


async def generate_quiz_questions(
    topic: str,
    chunks: list[dict],
    count: int = 5,
    difficulty: str = "intermediate",
    language: str = "en",
    certification: str = "DP-600",
) -> list[dict]:
    """Generate certification quiz questions from RAG context."""
    context = build_context(chunks)
    language_name = "French" if language == "fr" else "English"

    cert_info = CERTIFICATION_INFO.get(certification, CERTIFICATION_INFO["DP-600"])

    system = QUIZ_PROMPT.format(
        certification=cert_info["name"],
        cert_title=cert_info["title"],
        cert_focus=cert_info["focus"],
        count=count,
        difficulty=difficulty,
        language_name=language_name,
    )

    user_message = f"""Context from Microsoft Fabric documentation:

{context}

---

Topic for {certification} quiz questions: {topic}

Generate {count} {difficulty}-level multiple-choice questions in {language_name}."""

    # Use provider router for quiz generation too
    raw = await provider_router.generate(
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user_message},
        ],
        temperature=0.4,
        max_tokens=3000,
    )

    # Extract JSON from response (handle markdown code blocks)
    if "```json" in raw:
        raw = raw.split("```json")[1].split("```")[0]
    elif "```" in raw:
        raw = raw.split("```")[1].split("```")[0]

    try:
        questions = json.loads(raw.strip())
        # Ensure it's a list and each item has required fields
        if isinstance(questions, list):
            return questions[:count]
    except json.JSONDecodeError:
        pass

    return []


async def generate_answer_stream(
    query: str,
    chunks: list[dict],
    conversation_history: list[dict] | None = None,
    preferred_provider: str | None = None,
) -> AsyncGenerator[str, None]:
    """Stream answer tokens using SSE format.

    Yields SSE-formatted strings:
      event: token\\ndata: {"token": "..."}\\n\\n
      event: suggestions\\ndata: {"suggestions": [...]}\\n\\n
      event: done\\ndata: {}\\n\\n
    """
    # --- Pre-hooks ---
    hook_context = {"chunks_count": len(chunks)}
    try:
        query, hook_context = await default_pipeline.run_pre_hooks(query, hook_context)
    except HookRejectError as e:
        yield f"event: token\ndata: {json.dumps({'token': str(e)})}\n\n"
        yield f"event: done\ndata: {{}}\n\n"
        return

    context = build_context(chunks)

    messages = [{"role": "system", "content": get_system_prompt()}]

    if conversation_history:
        for msg in conversation_history[-6:]:
            messages.append({
                "role": msg["role"],
                "content": msg["content"],
            })

    user_message = f"""Context from Microsoft Fabric documentation:

{context}

---

Question: {query}"""

    messages.append({"role": "user", "content": user_message})

    accumulated = ""

    try:
        # Use provider router for streaming (with automatic fallback)
        async for token in provider_router.generate_stream(messages, preferred_provider=preferred_provider):
            accumulated += token

            # Don't stream the FOLLOW_UP line — buffer it
            if "FOLLOW_UP:" not in accumulated:
                yield f"event: token\ndata: {json.dumps({'token': token})}\n\n"

        # Parse final text for suggestions
        _, suggestions = parse_answer_and_suggestions(accumulated)
        if suggestions:
            yield f"event: suggestions\ndata: {json.dumps({'suggestions': suggestions})}\n\n"

        # --- Post-hooks ---
        accumulated, hook_context = await default_pipeline.run_post_hooks(accumulated, hook_context)

    except Exception as e:
        logger.error(f"Streaming error: {e}")
        yield f"event: error\ndata: {json.dumps({'message': 'An error occurred while generating the answer. Please try again.'})}\n\n"

    yield f"event: done\ndata: {{}}\n\n"
