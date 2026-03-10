"""
FabricMind — LLM service for answer generation.
Uses GPT-4o with RAG context to produce cited answers.
"""

import os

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
