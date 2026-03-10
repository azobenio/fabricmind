"""FabricMind — Feedback endpoint for thumbs up/down ratings."""

import os

from fastapi import APIRouter, HTTPException
from supabase import create_client, Client

from api.models.schemas import FeedbackRequest

router = APIRouter()

supabase: Client = create_client(
    os.environ.get("SUPABASE_URL", ""),
    os.environ.get("SUPABASE_SERVICE_KEY", ""),
)


@router.post("/feedback")
async def submit_feedback(request: FeedbackRequest):
    """Store user feedback on an answer."""
    try:
        supabase.table("chat_feedback").insert({
            "session_id": request.session_id,
            "question": request.question,
            "answer": request.answer[:500],  # truncate to save space
            "feedback": request.feedback,
        }).execute()
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
