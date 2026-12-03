from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from app.api.schemas.analytics import AlertDigestSchema, AnalyticsDashboardSchema
from app.services.analytics_service import (
    dispatch_alert_digest,
    get_alert_digest,
    get_dashboard_analytics,
)

from .deps import get_current_user, get_supabase_client, get_user_organization_id

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview", response_model=AnalyticsDashboardSchema)
def get_analytics_overview(
    user=Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client),
):
    """Returns organization-scoped analytics for the main dashboard."""
    org_id = get_user_organization_id(supabase, user)
    return get_dashboard_analytics(supabase, org_id)


@router.get("/alerts", response_model=AlertDigestSchema)
def get_analytics_alerts(
    user=Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client),
):
    """Returns actionable overdue obligation and upcoming renewal alerts."""
    org_id = get_user_organization_id(supabase, user)
    return get_alert_digest(supabase, org_id)


@router.post("/alerts/dispatch")
def send_analytics_alerts(
    user=Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client),
):
    """Send proactive alert digest to configured webhook and log delivery."""
    org_id = get_user_organization_id(supabase, user)
    try:
        return dispatch_alert_digest(supabase, org_id, user.id)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Alert webhook delivery failed: {exc}")
