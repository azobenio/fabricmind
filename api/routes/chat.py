"""FabricMind — Chat endpoint (RAG query pipeline)."""

import os
import uuid

from fastapi import APIRouter, HTTPException
from supabase import create_client, Client

from api.models.schemas import ChatRequest, ChatResponse, Source
from api.services.retriever import retrieve_chunks, format_sources
from api.services.reranker import rerank_chunks
from api.services.llm import generate_answer

router = APIRouter()

supabase: Client = create_client(
    os.environ.get("SUPABASE_URL", ""),
    os.environ.get("SUPABASE_SERVICE_KEY", ""),
)


def create_session() -> str:
    """Create a new chat session and return its ID."""
    result = supabase.table("chat_sessions").insert({"title": "New Chat"}).execute()
    return result.data[0]["id"]


def get_conversation_history(session_id: str, limit: int = 10) -> list[dict]:
    """Get recent messages for a session."""
    result = (
        supabase.table("chat_messages")
        .select("role, content")
        .eq("session_id", session_id)
        .order("created_at", desc=False)
        .limit(limit)
        .execute()
    )
    return result.data or []


def save_messages(session_id: str, user_msg: str, assistant_msg: str, sources: list[Source]):
    """Persist the user question and assistant answer."""
    supabase.table("chat_messages").insert([
        {
            "session_id": session_id,
            "role": "user",
            "content": user_msg,
            "sources": [],
        },
        {
            "session_id": session_id,
            "role": "assistant",
            "content": assistant_msg,
            "sources": [s.model_dump() for s in sources],
        },
    ]).execute()

    # Update session title from first user message
    existing = (
        supabase.table("chat_messages")
        .select("id")
        .eq("session_id", session_id)
        .execute()
    )
    if len(existing.data) <= 2:  # First exchange
        title = user_msg[:80] + ("..." if len(user_msg) > 80 else "")
        supabase.table("chat_sessions").update({"title": title}).eq("id", session_id).execute()


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Main RAG endpoint: retrieve, rerank, generate."""
    # Session management
    session_id = request.session_id or create_session()

    # Get conversation history
    history = get_conversation_history(session_id) if request.session_id else []

    # Retrieve relevant chunks
    raw_chunks = await retrieve_chunks(
        query=request.message,
        match_count=8,
        category=request.category,
    )

    if not raw_chunks:
        return ChatResponse(
            answer="I couldn't find any relevant information in the Fabric documentation for your question. Try rephrasing or selecting a different category.",
            sources=[],
            session_id=session_id,
        )

    # Rerank for precision
    top_chunks = rerank_chunks(
        query=request.message,
        chunks=raw_chunks,
        top_n=3,
    )

    # Generate answer with LLM
    answer, suggestions = await generate_answer(
        query=request.message,
        chunks=top_chunks,
        conversation_history=history,
    )

    # Format sources
    sources = format_sources(top_chunks)

    # Persist conversation
    save_messages(session_id, request.message, answer, sources)

    return ChatResponse(
        answer=answer,
        sources=sources,
        session_id=session_id,
        suggestions=suggestions,
    )
