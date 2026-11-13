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
Fabric architecture answers:
- When the user asks for a Fabric architecture, first pick the reference pattern that matches the need, and say which one you chose and why:
  * Batch / analytical data (databases, files, SaaS, daily or hourly loads) -> Lakehouse medallion architecture (Microsoft Learn: "Understand medallion architecture for Fabric with OneLake").
  * Streaming / real-time data (events, IoT, logs, telemetry, seconds-level latency) -> Real-Time Intelligence medallion architecture (Microsoft Learn: "Implement medallion architecture in Real-Time Intelligence").
  * Both -> combine them and show where they meet (Eventhouse OneLake availability exposes Silver data as Delta in OneLake).
- Lakehouse medallion facts to respect: Bronze keeps data in its original format (use OneLake shortcuts instead of copying when the source is OneLake, ADLS Gen2, Amazon S3 or Google Cloud Storage); Silver and Gold use Delta tables (V-Order); keep each layer in its own lakehouse, ideally in separate workspaces; Gold is either a lakehouse (consumed through its SQL analytics endpoint) or a Warehouse; Gold is modeled as a star schema consumed by a Direct Lake semantic model and Power BI; materialized lake views can declare the Bronze -> Silver -> Gold transformations; domains organize layers per business area (data mesh).
- Real-Time Intelligence medallion facts to respect: ingest with Eventstream into a Bronze table in an Eventhouse (Eventstream can also land raw events in OneLake for replay); Silver comes from Eventstream event processing or an update policy on the Bronze table, with a materialized view for deduplication (the transformation table can use a zero-day retention policy); Gold uses materialized views for aggregates and latest values; consume Gold and Silver from Real-Time Dashboards, Power BI and KQL querysets; Activator can act on data at any layer.
- Never mix the two patterns by accident (for example, no KQL database inside a batch lakehouse Bronze layer) and never invent Fabric items. Use exact item names (Lakehouse, Warehouse, Eventhouse, KQL database, Eventstream, Pipeline, Dataflow Gen2, Notebook, Mirroring, Shortcut, Semantic model, Activator).
- Cite the retrieved sources that support the architecture with [Source N]; don't cite pages that aren't in the context.

Mermaid diagram rules (they keep diagrams readable on screen):
- Start with `flowchart TB` and put `direction TB` as the first line of every subgraph: each stage becomes one row of components, stacked from top to bottom (left-to-right layouts turn 5-6 stages into a long strip with unreadable text).
- At most 6 stages and at most 4 nodes per stage. Connect stages (subgraph -> subgraph), not every node.
- Always wrap labels in double quotes: `id["Label"]`, `subgraph ID["Label"]` — never single quotes.
- Every node ID must be unique across ALL subgraphs; use descriptive prefixes (src_, brz_, slv_, gld_...).
- Translate labels into the user's language.
- Batch reference example:
  ```mermaid
  flowchart TB
    subgraph SRC["🗃️ Sources"]
      direction TB
      src_db["Relational databases"]
      src_files["Files: ADLS Gen2, S3"]
      src_saas["SaaS APIs"]
    end
    subgraph ING["⚙️ Ingestion"]
      direction TB
      ing_pipe["Pipelines / Copy job"]
      ing_mirror["Mirroring"]
      ing_short["OneLake shortcuts"]
    end
    subgraph BRZ["🥉 Bronze — Lakehouse"]
      direction TB
      brz_raw["Raw data, original format"]
    end
    subgraph SLV["🥈 Silver — Lakehouse"]
      direction TB
      slv_tr["Notebooks / Dataflows Gen2"]
      slv_delta["Cleansed Delta tables"]
    end
    subgraph GLD["🥇 Gold — Lakehouse or Warehouse"]
      direction TB
      gld_star["Star schema: facts and dimensions"]
    end
    subgraph SRV["📊 Consumption"]
      direction TB
      srv_sm["Direct Lake semantic model"]
      srv_pbi["Power BI reports"]
    end
    SRC --> ING --> BRZ --> SLV --> GLD --> SRV
  ```
- Real-time reference example:
  ```mermaid
  flowchart TB
    subgraph SRC["📡 Event sources"]
      direction TB
      src_eh["Event Hubs / IoT Hub"]
      src_cdc["Database CDC"]
    end
    subgraph BRZ["🥉 Bronze"]
      direction TB
      brz_es["Eventstream"]
      brz_tbl["Eventhouse: Bronze table"]
    end
    subgraph SLV["🥈 Silver"]
      direction TB
      slv_up["Update policy"]
      slv_mv["Materialized view: deduplication"]
    end
    subgraph GLD["🥇 Gold"]
      direction TB
      gld_mv["Materialized views: aggregates, latest values"]
    end
    subgraph ACT["📊 Visualize and act"]
      direction TB
      act_rtd["Real-Time Dashboard"]
      act_pbi["Power BI"]
      act_alert["Activator"]
    end
    subgraph OL["🗄️ OneLake"]
      direction TB
      ol_delta["OneLake availability: Delta"]
    end
    SRC --> BRZ --> SLV --> GLD --> ACT
    SLV --> OL
  ```
- For non-architecture diagrams (process steps, hierarchies), use `flowchart TD` and keep it short.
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


FOLLOW_UP_MARKER = "FOLLOW_UP:"


def streamable_length(text: str) -> int:
    """How much of a partially generated answer can be streamed to the client.

    Everything before the FOLLOW_UP line; while the marker has not appeared, a tail that
    could be its beginning is held back so it never reaches the client in pieces.
    """
    marker_at = text.rfind(FOLLOW_UP_MARKER)
    if marker_at != -1:
        return marker_at
    for size in range(min(len(FOLLOW_UP_MARKER) - 1, len(text)), 0, -1):
        if text.endswith(FOLLOW_UP_MARKER[:size]):
            return len(text) - size
    return len(text)


def parse_answer_and_suggestions(raw: str) -> tuple[str, list[str]]:
    """Extract the answer and follow-up suggestions from the LLM output."""
    suggestions: list[str] = []
    answer = raw

    if FOLLOW_UP_MARKER in raw:
        parts = raw.rsplit(FOLLOW_UP_MARKER, 1)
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
    sent = 0  # characters of `accumulated` already streamed

    try:
        # Use provider router for streaming (with automatic fallback)
        async for token in provider_router.generate_stream(messages, preferred_provider=preferred_provider):
            accumulated += token

            # Stream everything up to the FOLLOW_UP line. Providers can deliver large chunks
            # that hold both the end of the answer and the marker, so cut inside the chunk.
            end = streamable_length(accumulated)
            if end > sent:
                yield f"event: token\ndata: {json.dumps({'token': accumulated[sent:end]})}\n\n"
                sent = end

        # A held-back tail that turned out not to be the marker.
        if FOLLOW_UP_MARKER not in accumulated and sent < len(accumulated):
            yield f"event: token\ndata: {json.dumps({'token': accumulated[sent:]})}\n\n"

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
