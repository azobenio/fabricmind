"""Pydantic models for the FabricMind API."""

from pydantic import BaseModel, Field
from typing import Optional


class Source(BaseModel):
    title: str
    url: str
    category: str
    heading: str = ""
    score: float = 0.0


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_id: Optional[str] = None
    category: Optional[str] = None


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source] = []
    session_id: str
    suggestions: list[str] = []


class FeedbackRequest(BaseModel):
    session_id: str
    question: str
    answer: str
    feedback: str = Field(..., pattern="^(up|down)$")


class SessionResponse(BaseModel):
    id: str
    title: str
    created_at: str


class MessageResponse(BaseModel):
    id: str
    role: str
    content: str
    sources: list[Source] = []
    created_at: str


class CategoryResponse(BaseModel):
    category: str
    doc_count: int
