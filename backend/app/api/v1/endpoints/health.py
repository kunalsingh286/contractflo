"""Health check endpoints."""

import os

from fastapi import APIRouter

from app.core.version import APP_VERSION

router = APIRouter()


@router.get("/health")
async def health_check() -> dict[str, object]:
    has_supa_url = bool((os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL") or "").strip())
    has_supa_key = bool((os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or "").strip())
    has_openai = bool((os.environ.get("OPENAI_API_KEY") or "").strip())
    return {
        "status": "ok",
        "service": "contractflo-api",
        "version": APP_VERSION,
        "supabase_configured": has_supa_url and has_supa_key,
        "openai_configured": has_openai,
    }
