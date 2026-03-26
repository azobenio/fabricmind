"""FabricMind — FastAPI entry point."""

import os

from dotenv import load_dotenv

load_dotenv(override=False)  # never override real env vars (e.g. Render)

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from api.routes.chat import router as chat_router
from api.routes.filters import router as filters_router
from api.routes.feedback import router as feedback_router
from api.routes.analytics import router as analytics_router
from api.routes.quiz import router as quiz_router

# --- Rate Limiter -----------------------------------------------------------
limiter = Limiter(key_func=get_remote_address, default_limits=["200/minute"])

app = FastAPI(
    title="FabricMind API",
    description="RAG Agent for Microsoft Fabric documentation",
    version="1.0.0",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Return a clean 422 with a safe error message (no internal details leaked)."""
    return JSONResponse(
        status_code=422,
        content={"detail": "Invalid request. Please check your input and try again."},
    )

# CORS — restrict methods and headers to what is actually needed
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Admin-Key"],
)

app.include_router(chat_router, tags=["chat"])
app.include_router(filters_router, tags=["filters"])
app.include_router(feedback_router, tags=["feedback"])
app.include_router(analytics_router, tags=["analytics"])
app.include_router(quiz_router)


# --- Security Headers Middleware --------------------------------------------
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response


@app.get("/health")
async def health():
    return {"status": "ok", "service": "fabricmind"}
