"""FabricMind — FastAPI entry point."""

import os

from dotenv import load_dotenv

load_dotenv(override=False)  # never override real env vars (e.g. Render)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes.chat import router as chat_router
from api.routes.filters import router as filters_router
from api.routes.feedback import router as feedback_router
from api.routes.analytics import router as analytics_router
from api.routes.quiz import router as quiz_router

app = FastAPI(
    title="FabricMind API",
    description="RAG Agent for Microsoft Fabric documentation",
    version="1.0.0",
)

# CORS — strip whitespace from each origin
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router, tags=["chat"])
app.include_router(filters_router, tags=["filters"])
app.include_router(feedback_router, tags=["feedback"])
app.include_router(analytics_router, tags=["analytics"])
app.include_router(quiz_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "fabricmind"}
