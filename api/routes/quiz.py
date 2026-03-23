"""FabricMind — Quiz endpoint for DP-600 / DP-700 exam preparation."""

import json

from fastapi import APIRouter

from api.models.schemas import QuizRequest, QuizQuestion
from api.services.retriever import retrieve_chunks
from api.services.reranker import rerank_chunks
from api.services.llm import generate_quiz_questions

router = APIRouter(prefix="/quiz", tags=["quiz"])


@router.post("/generate", response_model=list[QuizQuestion])
async def generate_quiz(request: QuizRequest):
    """Generate quiz questions from RAG context on a specific topic.

    Retrieves relevant chunks, then asks the LLM to create
    multiple-choice questions based on the documentation.
    """
    # Retrieve relevant chunks for the topic
    # Don't filter by category — the topic text provides enough
    # semantic context for accurate retrieval
    raw_chunks = await retrieve_chunks(
        query=request.topic,
        match_count=10,
        category=None,
    )

    if not raw_chunks:
        return []

    # Rerank for best context
    top_chunks = rerank_chunks(
        query=request.topic,
        chunks=raw_chunks,
        top_n=5,
    )

    # Generate quiz questions with LLM
    questions = await generate_quiz_questions(
        topic=request.topic,
        chunks=top_chunks,
        count=request.count,
        difficulty=request.difficulty,
        language=request.language,
        certification=request.certification,
    )

    return questions
