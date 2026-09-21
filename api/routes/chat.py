"""FabricMind — Chat endpoints (RAG query pipeline)."""

import json
import logging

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
logger = logging.getLogger("fabricmind.chat")


@router.post("/chat", response_model=ChatResponse)
@limiter.limit("30/minute")
async def chat(request: Request, chat_request: ChatRequest):
    """Main RAG endpoint: retrieve, rerank, generate."""
    history = [{"role": m.role, "content": m.content} for m in chat_request.history[-10:]]

    try:
        raw_chunks = await retrieve_chunks(
            query=chat_request.message,
            match_count=8,
            category=chat_request.category,
        )
    except Exception as e:
        logger.error(f"retrieve_chunks failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Retrieval error: {e}")

    if not raw_chunks:
        return ChatResponse(
            answer="I couldn't find any relevant information in the Fabric documentation for your question. Try rephrasing or selecting a different category.",
            sources=[],
        )

    top_chunks = rerank_chunks(
        query=chat_request.message,
        chunks=raw_chunks,
        top_n=3,
    )

    try:
        answer, suggestions = await generate_answer(
            query=chat_request.message,
            chunks=top_chunks,
            conversation_history=history,
            preferred_provider=chat_request.provider,
        )
    except Exception as e:
        logger.error(f"generate_answer failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"LLM error: {e}")

    sources = format_sources(top_chunks)

    return ChatResponse(
        answer=answer,
        sources=sources,
        suggestions=suggestions,
    )


@router.post("/chat/stream")
@limiter.limit("30/minute")
async def chat_stream(request: Request, chat_request: ChatRequest):
    """Streaming RAG endpoint using Server-Sent Events."""
    history = [{"role": m.role, "content": m.content} for m in chat_request.history[-10:]]

    try:
        raw_chunks = await retrieve_chunks(
            query=chat_request.message,
            match_count=8,
            category=chat_request.category,
        )
    except Exception as e:
        logger.error(f"retrieve_chunks failed (stream): {e}", exc_info=True)

        async def error_stream():
            yield f"event: error\ndata: {json.dumps({'message': f'Retrieval error: {e}'})}\n\n"
            yield f"event: done\ndata: {{}}\n\n"

        return StreamingResponse(error_stream(), media_type="text/event-stream")

    if not raw_chunks:
        async def empty_stream():
            yield f"event: token\ndata: {json.dumps({'token': 'I could not find any relevant information in the Fabric documentation for your question. Try rephrasing or selecting a different category.'})}\n\n"
            yield f"event: done\ndata: {{}}\n\n"

        return StreamingResponse(empty_stream(), media_type="text/event-stream")

    top_chunks = rerank_chunks(
        query=chat_request.message,
        chunks=raw_chunks,
        top_n=3,
    )

    sources = format_sources(top_chunks)

    async def event_stream():
        sources_data = [s.model_dump() for s in sources]
        yield f"event: sources\ndata: {json.dumps({'sources': sources_data})}\n\n"

        async for sse_chunk in generate_answer_stream(
            query=chat_request.message,
            chunks=top_chunks,
            conversation_history=history,
            preferred_provider=chat_request.provider,
        ):
            yield sse_chunk

    return StreamingResponse(event_stream(), media_type="text/event-stream")
