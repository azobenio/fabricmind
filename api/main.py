"""FabricMind — FastAPI entry point."""

import os

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes.chat import router as chat_router
from api.routes.history import router as history_router
from api.routes.filters import router as filters_router

app = FastAPI(
    title="FabricMind API",
    description="RAG Agent for Microsoft Fabric documentation",
    version="1.0.0",
)

# CORS — restrict in production
ALLOWED_ORIGINS = os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router, tags=["chat"])
app.include_router(history_router, tags=["history"])
app.include_router(filters_router, tags=["filters"])


@app.get("/health")
async def health():
    return {"status": "ok", "service": "fabricmind"}
