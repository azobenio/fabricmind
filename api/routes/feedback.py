"""FabricMind — Feedback endpoint for thumbs up/down ratings."""

from fastapi import APIRouter, HTTPException, Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from api.models.schemas import FeedbackRequest
from api.services.supabase_client import get_supabase

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)


@router.post("/feedback")
@limiter.limit("10/minute")
async def submit_feedback(request: Request, feedback: FeedbackRequest):
    """Store user feedback on an answer."""
    try:
        get_supabase().table("chat_feedback").insert({
            "question": feedback.question,
            "answer": feedback.answer[:500],
            "feedback": feedback.feedback,
        }).execute()
        return {"status": "ok"}
    except Exception as e:
        print(f"[feedback] error: {e}")
        raise HTTPException(status_code=500, detail="Failed to save feedback")
