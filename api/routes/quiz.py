"""FabricMind — Quiz endpoint for DP-600 / DP-700 exam preparation."""

import json

from fastapi import APIRouter, Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from api.models.schemas import QuizRequest, QuizQuestion
from api.services.retriever import retrieve_chunks
from api.services.reranker import rerank_chunks
from api.services.llm import generate_quiz_questions

router = APIRouter(prefix="/quiz", tags=["quiz"])
limiter = Limiter(key_func=get_remote_address)


@router.post("/generate", response_model=list[QuizQuestion])
@limiter.limit("5/minute")
async def generate_quiz(request: Request, quiz_request: QuizRequest):
    """Generate quiz questions from RAG context on a specific topic.

    Retrieves relevant chunks, then asks the LLM to create
    multiple-choice questions based on the documentation.
    """
    # Retrieve relevant chunks for the topic
    # Don't filter by category — the topic text provides enough
    # semantic context for accurate retrieval
    raw_chunks = await retrieve_chunks(
        query=quiz_request.topic,
        match_count=10,
        category=None,
    )

    if not raw_chunks:
        return []

    # Rerank for best context
    top_chunks = rerank_chunks(
        query=quiz_request.topic,
        chunks=raw_chunks,
        top_n=5,
    )

    # Generate quiz questions with LLM
    questions = await generate_quiz_questions(
        topic=quiz_request.topic,
        chunks=top_chunks,
        count=quiz_request.count,
        difficulty=quiz_request.difficulty,
        language=quiz_request.language,
        certification=quiz_request.certification,
    )

    return questions
