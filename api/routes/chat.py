"""FabricMind — Chat endpoint (RAG query pipeline)."""

from fastapi import APIRouter, HTTPException

from api.models.schemas import ChatRequest, ChatResponse
from api.services.retriever import retrieve_chunks, format_sources
from api.services.reranker import rerank_chunks
from api.services.llm import generate_answer

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Main RAG endpoint: retrieve, rerank, generate.

    Conversation history is now sent by the client (localStorage)
    instead of being fetched from the database.
    """
    # Use client-sent history (last 10 messages max)
    history = [{"role": m.role, "content": m.content} for m in request.history[-10:]]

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

    return ChatResponse(
        answer=answer,
        sources=sources,
        suggestions=suggestions,
    )
