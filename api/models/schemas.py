"""Pydantic models for the FabricMind API."""

from pydantic import BaseModel, Field
from typing import Optional


class Source(BaseModel):
    title: str
    url: str
    category: str
    heading: str = ""
    score: float = 0.0


class HistoryMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    category: Optional[str] = None
    history: list[HistoryMessage] = []


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source] = []
    suggestions: list[str] = []


class FeedbackRequest(BaseModel):
    question: str
    answer: str
    feedback: str = Field(..., pattern="^(up|down)$")


class CategoryResponse(BaseModel):
    category: str
    doc_count: int


# ---------- Analytics ----------

class AnalyticsEvent(BaseModel):
    event: str = Field(..., min_length=1, max_length=50)
    category: Optional[str] = None
    language: Optional[str] = None
    metadata: Optional[dict] = None


class GlobalAnalyticsResponse(BaseModel):
    total_questions: int = 0
    total_users: int = 0
    total_feedback_up: int = 0
    total_feedback_down: int = 0
    questions_per_day: list[dict] = []
    top_categories: list[dict] = []
    top_languages: list[dict] = []
