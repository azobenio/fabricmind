"""Pydantic models for the FabricMind API."""

from pydantic import BaseModel, Field
from typing import Optional


class Source(BaseModel):
    title: str
    url: str
    category: str
    heading: str = ""
    score: float = 0.0
    snippet: str = ""


class HistoryMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(default="", max_length=10000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=5000)
    category: Optional[str] = Field(default=None, max_length=100)
    history: list[HistoryMessage] = Field(default=[], max_length=50)
    provider: Optional[str] = Field(default=None, pattern="^(openai|anthropic|google)$")


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source] = []
    suggestions: list[str] = []


class FeedbackRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=5000)
    answer: str = Field(..., min_length=1, max_length=15000)
    feedback: str = Field(..., pattern="^(up|down)$")


class CategoryResponse(BaseModel):
    category: str
    doc_count: int


# ---------- Analytics ----------

class AnalyticsEvent(BaseModel):
    event: str = Field(..., min_length=1, max_length=50, pattern="^[a-z_]+$")
    category: Optional[str] = Field(default=None, max_length=100)
    language: Optional[str] = Field(default=None, max_length=10, pattern="^[a-z]{2}$")
    country: Optional[str] = Field(default=None, pattern="^[A-Z]{2}$")
    metadata: Optional[dict] = None


class GlobalAnalyticsResponse(BaseModel):
    total_questions: int = 0
    total_users: int = 0
    visitors_today: int = 0
    total_feedback_up: int = 0
    total_feedback_down: int = 0
    questions_per_day: list[dict] = []
    top_categories: list[dict] = []
    top_languages: list[dict] = []
    top_countries: list[dict] = []


# ---------- Quiz (DP-600 / DP-700) ----------

class QuizRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=500)
    category: Optional[str] = None
    count: int = Field(default=5, ge=1, le=10)
    difficulty: str = Field(default="intermediate", pattern="^(beginner|intermediate|advanced)$")
    language: str = Field(default="en", pattern="^(en|fr)$")
    certification: str = Field(default="DP-600", pattern="^(DP-600|DP-700)$")


class QuizQuestion(BaseModel):
    id: int
    question: str
    options: list[str]
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str
    source_hint: str = ""
    difficulty: str = "intermediate"
