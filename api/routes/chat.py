"""FabricMind — Chat endpoints (RAG query pipeline)."""

import json

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from slowapi import Limiter
from slowapi.util import get_remote_address

from api.models.schemas import ChatRequest, ChatResponse
from api.services.retriever import retrieve_chunks, format_sources
from api.services.reranker import rerank_chunks
from api.services.llm import generate_answer, generate_answer_stream

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)


@router.post("/chat", response_model=ChatResponse)
@limiter.limit("30/minute")
async def chat(request: Request, chat_request: ChatRequest):
    """Main RAG endpoint: retrieve, rerank, generate.

    Conversation history is now sent by the client (localStorage)
    instead of being fetched from the database.
    """
    # Use client-sent history (last 10 messages max)
    history = [{"role": m.role, "content": m.content} for m in chat_request.history[-10:]]

    # Retrieve relevant chunks
    raw_chunks = await retrieve_chunks(
        query=chat_request.message,
        match_count=8,
        category=chat_request.category,
    )

    if not raw_chunks:
        return ChatResponse(
            answer="I couldn't find any relevant information in the Fabric documentation for your question. Try rephrasing or selecting a different category.",
            sources=[],
        )

    # Rerank for precision
    top_chunks = rerank_chunks(
        query=chat_request.message,
        chunks=raw_chunks,
        top_n=3,
    )

    # Generate answer with LLM
    answer, suggestions = await generate_answer(
        query=chat_request.message,
        chunks=top_chunks,
        conversation_history=history,
        preferred_provider=chat_request.provider,
    )

    # Format sources
    sources = format_sources(top_chunks)

    return ChatResponse(
        answer=answer,
        sources=sources,
        suggestions=suggestions,
    )


@router.post("/chat/stream")
@limiter.limit("30/minute")
async def chat_stream(request: Request, chat_request: ChatRequest):
    """Streaming RAG endpoint using Server-Sent Events.

    Emits:
      event: sources  — retrieved sources (sent first)
      event: token    — individual text tokens
      event: suggestions — follow-up questions
      event: done     — stream complete
      event: error    — error occurred
    """
    history = [{"role": m.role, "content": m.content} for m in chat_request.history[-10:]]

    # Retrieve relevant chunks
    raw_chunks = await retrieve_chunks(
        query=chat_request.message,
        match_count=8,
        category=chat_request.category,
    )

    if not raw_chunks:
        async def empty_stream():
            yield f"event: token\ndata: {json.dumps({'token': 'I could not find any relevant information in the Fabric documentation for your question. Try rephrasing or selecting a different category.'})}\n\n"
            yield f"event: done\ndata: {{}}\n\n"

        return StreamingResponse(empty_stream(), media_type="text/event-stream")

    # Rerank for precision
    top_chunks = rerank_chunks(
        query=chat_request.message,
        chunks=raw_chunks,
        top_n=3,
    )

    # Format and send sources upfront
    sources = format_sources(top_chunks)

    async def event_stream():
        # Send sources first so the UI can display them immediately
        sources_data = [s.model_dump() for s in sources]
        yield f"event: sources\ndata: {json.dumps({'sources': sources_data})}\n\n"

        # Stream LLM answer tokens
        async for sse_chunk in generate_answer_stream(
            query=chat_request.message,
            chunks=top_chunks,
            conversation_history=history,
            preferred_provider=chat_request.provider,
        ):
            yield sse_chunk

    return StreamingResponse(event_stream(), media_type="text/event-stream")
