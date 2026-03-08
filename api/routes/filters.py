"""FabricMind — Category filter endpoint."""

import os

from fastapi import APIRouter
from supabase import create_client, Client

from api.models.schemas import CategoryResponse

router = APIRouter()

supabase: Client = create_client(
    os.environ.get("SUPABASE_URL", ""),
    os.environ.get("SUPABASE_SERVICE_KEY", ""),
)


@router.get("/categories", response_model=list[CategoryResponse])
async def list_categories():
    """Return all document categories with their doc counts."""
    result = supabase.rpc("get_categories").execute()
    return result.data or []
