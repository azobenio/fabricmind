"""FabricMind — Chat history endpoints."""

import os

from fastapi import APIRouter, HTTPException
from supabase import create_client, Client

from api.models.schemas import SessionResponse, MessageResponse, Source

router = APIRouter()

supabase: Client = create_client(
    os.environ.get("SUPABASE_URL", ""),
    os.environ.get("SUPABASE_SERVICE_KEY", ""),
)


@router.get("/sessions", response_model=list[SessionResponse])
async def list_sessions():
    """List all chat sessions, most recent first."""
    result = (
        supabase.table("chat_sessions")
        .select("id, title, created_at")
        .order("updated_at", desc=True)
        .limit(50)
        .execute()
    )
    return result.data or []


@router.get("/sessions/{session_id}/messages", response_model=list[MessageResponse])
async def get_session_messages(session_id: str):
    """Get all messages for a specific session."""
    result = (
        supabase.table("chat_messages")
        .select("id, role, content, sources, created_at")
        .eq("session_id", session_id)
        .order("created_at", desc=False)
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Session not found")

    messages = []
    for msg in result.data:
        sources = [Source(**s) for s in (msg.get("sources") or [])]
        messages.append(MessageResponse(
            id=msg["id"],
            role=msg["role"],
            content=msg["content"],
            sources=sources,
            created_at=msg["created_at"],
        ))
    return messages


@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str):
    """Delete a chat session and all its messages."""
    supabase.table("chat_sessions").delete().eq("id", session_id).execute()
    return {"status": "deleted"}
