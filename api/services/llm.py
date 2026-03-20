"""
FabricMind — LLM service for answer generation.
Uses GPT-4o with RAG context to produce cited answers.
Supports both batch and streaming (SSE) modes.
"""

import os
import json
from collections.abc import AsyncGenerator

from dotenv import load_dotenv
from openai import AsyncOpenAI

load_dotenv()

openai_client = AsyncOpenAI(api_key=os.environ.get("OPENAI_API_KEY", ""))

SYSTEM_PROMPT = """You are FabricMind, an expert AI assistant specialized in Microsoft Fabric documentation.

Rules:
- Answer questions based ONLY on the provided context chunks.
- Cite your sources using [Source N] notation where N matches the chunk number.
- If the context doesn't contain enough information, say so clearly.
- Be concise but thorough. Use bullet points for lists.
- Include code examples from the documentation when relevant.
- When explaining architectures, data flows, or multi-step processes, include a Mermaid diagram in a ```mermaid code block to visualize the concept.
- Answer in the same language as the user's question.
- At the very end of your answer, on a NEW line, provide exactly 3 short follow-up questions the user might want to ask next, formatted as:
  FOLLOW_UP: question 1 | question 2 | question 3
  The follow-up questions should be in the same language as the user's question, relevant to the topic discussed, and help the user explore deeper."""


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
) -> tuple[str, list[str]]:
    """Generate an answer using GPT-4o with RAG context."""
    context = build_context(chunks)

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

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

    response = await openai_client.chat.completions.create(
        model="gpt-4o",
        messages=messages,
        temperature=0.1,
        max_tokens=1500,
    )

    raw = response.choices[0].message.content or "I could not generate an answer."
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


async def generate_answer_stream(
    query: str,
    chunks: list[dict],
    conversation_history: list[dict] | None = None,
) -> AsyncGenerator[str, None]:
    """Stream answer tokens using SSE format.

    Yields SSE-formatted strings:
      event: token\\ndata: {"token": "..."}\\n\\n
      event: suggestions\\ndata: {"suggestions": [...]}\\n\\n
      event: done\\ndata: {}\\n\\n
    """
    context = build_context(chunks)

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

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
        stream = await openai_client.chat.completions.create(
            model="gpt-4o",
            messages=messages,
            temperature=0.1,
            max_tokens=1500,
            stream=True,
        )

        async for chunk in stream:
            delta = chunk.choices[0].delta
            if delta.content:
                token = delta.content
                accumulated += token

                # Don't stream the FOLLOW_UP line — buffer it
                if "FOLLOW_UP:" not in accumulated:
                    yield f"event: token\ndata: {json.dumps({'token': token})}\n\n"
                else:
                    # We've hit the FOLLOW_UP marker — stop streaming tokens
                    # Send whatever was before FOLLOW_UP that hasn't been sent yet
                    before_marker = accumulated.rsplit("FOLLOW_UP:", 1)[0]
                    # The last token might contain part of FOLLOW_UP, skip it
                    pass

        # Parse final text for suggestions
        _, suggestions = parse_answer_and_suggestions(accumulated)
        if suggestions:
            yield f"event: suggestions\ndata: {json.dumps({'suggestions': suggestions})}\n\n"

    except Exception as e:
        yield f"event: error\ndata: {json.dumps({'message': str(e)})}\n\n"

    yield f"event: done\ndata: {{}}\n\n"
