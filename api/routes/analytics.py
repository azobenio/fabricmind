"""FabricMind — Anonymous analytics tracking for global usage insights."""

import hashlib
import os
import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException, Request, Header

from api.models.schemas import AnalyticsEvent, GlobalAnalyticsResponse
from api.services.supabase_client import get_supabase

router = APIRouter()

ADMIN_API_KEY = os.environ.get("ADMIN_API_KEY", "")


def verify_admin_key(x_admin_key: str | None):
    """Verify the admin API key. Raises 401/403 if invalid."""
    if not ADMIN_API_KEY:
        raise HTTPException(status_code=503, detail="Admin endpoint not configured")
    if not x_admin_key:
        raise HTTPException(status_code=401, detail="Missing X-Admin-Key header")
    if not secrets.compare_digest(x_admin_key, ADMIN_API_KEY):
        raise HTTPException(status_code=403, detail="Invalid admin key")


@router.post("/analytics/track")
async def track_event(event: AnalyticsEvent, request: Request):
    """
    Track an anonymous usage event.
    No PII is stored — only event type, category, language, and a hashed fingerprint.
    """
    try:
        # Create a simple anonymous fingerprint from user-agent + date
        # This allows counting unique users per day without storing any PII
        ua = request.headers.get("user-agent", "unknown")
        ip = request.client.host if request.client else "unknown"
        today = datetime.utcnow().strftime("%Y-%m-%d")
        raw = f"{ua}:{ip}:{today}"
        fingerprint = hashlib.sha256(raw.encode()).hexdigest()[:16]

        get_supabase().table("analytics_events").insert({
            "event": event.event,
            "category": event.category,
            "language": event.language,
            "country": event.country,
            "metadata": event.metadata or {},
            "fingerprint": fingerprint,
        }).execute()

        return {"status": "ok"}
    except Exception as e:
        # Analytics is non-critical — don't crash the app
        print(f"[analytics] tracking error: {e}")
        return {"status": "skipped", "reason": "table may not exist yet"}


@router.get("/analytics/global", response_model=GlobalAnalyticsResponse)
async def get_global_analytics(x_admin_key: str | None = Header(None)):
    """
    Return aggregated global analytics.
    Protected by admin API key (X-Admin-Key header).
    """
    verify_admin_key(x_admin_key)
    try:
        supabase = get_supabase()

        # Total questions (event = "question")
        q_result = supabase.table("analytics_events") \
            .select("id", count="exact") \
            .eq("event", "question") \
            .execute()
        total_questions = q_result.count or 0

        # Unique users (distinct fingerprints)
        users_result = supabase.table("analytics_events") \
            .select("fingerprint") \
            .execute()
        unique_fingerprints = set()
        if users_result.data:
            for row in users_result.data:
                unique_fingerprints.add(row.get("fingerprint", ""))
        total_users = len(unique_fingerprints)

        # Visitors today (unique fingerprints with event='visit' today)
        today_start = datetime.utcnow().strftime("%Y-%m-%dT00:00:00")
        today_result = supabase.table("analytics_events") \
            .select("fingerprint") \
            .eq("event", "visit") \
            .gte("created_at", today_start) \
            .execute()
        today_fingerprints = set()
        if today_result.data:
            for row in today_result.data:
                today_fingerprints.add(row.get("fingerprint", ""))
        visitors_today = len(today_fingerprints)

        # Feedback counts
        fb_up = supabase.table("chat_feedback") \
            .select("id", count="exact") \
            .eq("feedback", "up") \
            .execute()
        fb_down = supabase.table("chat_feedback") \
            .select("id", count="exact") \
            .eq("feedback", "down") \
            .execute()

        # Questions per day (last 14 days)
        fourteen_days_ago = (datetime.utcnow() - timedelta(days=14)).isoformat()
        daily_result = supabase.table("analytics_events") \
            .select("created_at") \
            .eq("event", "question") \
            .gte("created_at", fourteen_days_ago) \
            .execute()

        day_counts: dict[str, int] = {}
        if daily_result.data:
            for row in daily_result.data:
                day = row["created_at"][:10]
                day_counts[day] = day_counts.get(day, 0) + 1

        questions_per_day = []
        for i in range(13, -1, -1):
            d = (datetime.utcnow() - timedelta(days=i)).strftime("%Y-%m-%d")
            questions_per_day.append({"date": d, "count": day_counts.get(d, 0)})

        # Top categories
        cat_result = supabase.table("analytics_events") \
            .select("category") \
            .eq("event", "question") \
            .not_.is_("category", "null") \
            .execute()

        cat_counts: dict[str, int] = {}
        if cat_result.data:
            for row in cat_result.data:
                cat = row.get("category", "general") or "general"
                cat_counts[cat] = cat_counts.get(cat, 0) + 1

        top_categories = sorted(
            [{"category": k, "count": v} for k, v in cat_counts.items()],
            key=lambda x: x["count"],
            reverse=True,
        )[:8]

        # Top languages
        lang_result = supabase.table("analytics_events") \
            .select("language") \
            .eq("event", "question") \
            .not_.is_("language", "null") \
            .execute()

        lang_counts: dict[str, int] = {}
        if lang_result.data:
            for row in lang_result.data:
                lang = row.get("language", "en") or "en"
                lang_counts[lang] = lang_counts.get(lang, 0) + 1

        top_languages = sorted(
            [{"language": k, "count": v} for k, v in lang_counts.items()],
            key=lambda x: x["count"],
            reverse=True,
        )

        # Unique visitors per country (one daily fingerprint counts once per country)
        country_result = supabase.table("analytics_events") \
            .select("country, fingerprint") \
            .eq("event", "visit") \
            .not_.is_("country", "null") \
            .execute()

        country_visitors: dict[str, set[str]] = {}
        for row in country_result.data or []:
            country_visitors.setdefault(row["country"], set()).add(row.get("fingerprint", ""))

        top_countries = sorted(
            [{"country": k, "count": len(v)} for k, v in country_visitors.items()],
            key=lambda x: x["count"],
            reverse=True,
        )[:10]

        return GlobalAnalyticsResponse(
            total_questions=total_questions,
            total_users=total_users,
            visitors_today=visitors_today,
            total_feedback_up=fb_up.count or 0,
            total_feedback_down=fb_down.count or 0,
            questions_per_day=questions_per_day,
            top_categories=top_categories,
            top_languages=top_languages,
            top_countries=top_countries,
        )
    except Exception as e:
        print(f"[analytics] global error: {e}")
        return GlobalAnalyticsResponse()
