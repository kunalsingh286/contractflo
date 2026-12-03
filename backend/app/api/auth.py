from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from supabase import Client

from .deps import get_current_user, get_supabase_client, get_user_organization_id

router = APIRouter(prefix="/auth", tags=["Auth"])


class UpdateOrganizationRequest(BaseModel):
    name: str | None = None
    playbook_rules: str | None = None
    alert_email: str | None = None
    alert_webhook_url: str | None = None
    renewal_alert_days: int | None = None


class InviteMemberRequest(BaseModel):
    email: str
    role: str = "member"


def _require_admin(supabase: Client, org_id: str, user_id: str) -> None:
    member_res = (
        supabase.table("organization_members")
        .select("role")
        .eq("organization_id", org_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    if not member_res.data or member_res.data[0]["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only workspace admins can perform this action")


@router.get("/me")
def get_me(
    user=Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client),
):
    """Return current authenticated user profile and active workspace organization."""
    org_id = get_user_organization_id(supabase, user)
    org_res = (
        supabase.table("organizations")
        .select("id, name, slug, created_at, playbook_rules, alert_email, alert_webhook_url, renewal_alert_days")
        .eq("id", org_id)
        .limit(1)
        .execute()
    )
    member_res = (
        supabase.table("organization_members")
        .select("role")
        .eq("organization_id", org_id)
        .eq("user_id", user.id)
        .limit(1)
        .execute()
    )
    meta = getattr(user, "user_metadata", None) or {}
    return {
        "user": {
            "id": user.id,
            "email": getattr(user, "email", None),
            "full_name": meta.get("full_name") or meta.get("name"),
        },
        "organization": {
            **(org_res.data[0] if org_res.data else {"id": org_id, "name": "My Workspace", "slug": ""}),
            "role": member_res.data[0]["role"] if member_res.data else "member",
        },
    }


@router.patch("/organization")
def update_organization(
    payload: UpdateOrganizationRequest,
    user=Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client),
):
    """Update active organization settings, custom AI playbook, or alert configuration (admin only)."""
    org_id = get_user_organization_id(supabase, user)
    _require_admin(supabase, org_id, user.id)

    update_data: dict = {}
    if payload.name is not None:
        clean_name = payload.name.strip()
        if not clean_name:
            raise HTTPException(status_code=400, detail="Workspace name cannot be empty")
        update_data["name"] = clean_name
    if payload.playbook_rules is not None:
        update_data["playbook_rules"] = payload.playbook_rules.strip() or None
    if payload.alert_email is not None:
        update_data["alert_email"] = payload.alert_email.strip() or None
    if payload.alert_webhook_url is not None:
        url_val = payload.alert_webhook_url.strip()
        if url_val and not (url_val.startswith("https://") or url_val.startswith("http://")):
            raise HTTPException(status_code=400, detail="Webhook URL must start with http:// or https://")
        update_data["alert_webhook_url"] = url_val or None
    if payload.renewal_alert_days is not None:
        if payload.renewal_alert_days < 1 or payload.renewal_alert_days > 365:
            raise HTTPException(status_code=400, detail="Renewal alert lead time must be between 1 and 365 days")
        update_data["renewal_alert_days"] = payload.renewal_alert_days

    if not update_data:
        raise HTTPException(status_code=400, detail="No organization fields provided to update")

    res = supabase.table("organizations").update(update_data).eq("id", org_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Organization not found")
    return res.data[0]


@router.get("/team")
def list_team_members(
    user=Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client),
):
    """Return active members and pending invitations for the caller's workspace."""
    org_id = get_user_organization_id(supabase, user)
    members_res = (
        supabase.table("organization_members")
        .select("id, user_id, role, created_at")
        .eq("organization_id", org_id)
        .order("created_at")
        .execute()
    )

    members = []
    for row in members_res.data or []:
        email = None
        full_name = None
        if row["user_id"] == user.id:
            email = getattr(user, "email", None)
            meta = getattr(user, "user_metadata", None) or {}
            full_name = meta.get("full_name") or meta.get("name")
        else:
            try:
                u_resp = supabase.auth.admin.get_user_by_id(row["user_id"])
                u_obj = getattr(u_resp, "user", None)
                if u_obj:
                    email = getattr(u_obj, "email", None)
                    meta = getattr(u_obj, "user_metadata", None) or {}
                    full_name = meta.get("full_name") or meta.get("name")
            except Exception:
                pass
        members.append({
            "id": row["id"],
            "user_id": row["user_id"],
            "role": row["role"],
            "email": email,
            "full_name": full_name,
            "created_at": row["created_at"],
        })

    inv_res = (
        supabase.table("organization_invitations")
        .select("id, email, role, status, created_at")
        .eq("organization_id", org_id)
        .eq("status", "pending")
        .order("created_at", desc=True)
        .execute()
    )

    return {"members": members, "invitations": inv_res.data or []}


@router.post("/team/invite")
def invite_team_member(
    payload: InviteMemberRequest,
    user=Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client),
):
    """Invite a teammate by email into the workspace (auto-joined upon first sign-in)."""
    org_id = get_user_organization_id(supabase, user)
    _require_admin(supabase, org_id, user.id)

    email = payload.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address")

    role = payload.role if payload.role in ("admin", "member") else "member"

    existing = (
        supabase.table("organization_invitations")
        .select("id")
        .eq("organization_id", org_id)
        .eq("email", email)
        .eq("status", "pending")
        .limit(1)
        .execute()
    )
    if existing.data:
        raise HTTPException(status_code=409, detail="An active invitation already exists for this email")

    res = (
        supabase.table("organization_invitations")
        .insert(
            {
                "organization_id": org_id,
                "email": email,
                "role": role,
                "invited_by": user.id,
                "status": "pending",
            }
        )
        .execute()
    )
    return res.data[0]


@router.delete("/team/invite/{invite_id}")
def revoke_team_invite(
    invite_id: str,
    user=Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client),
):
    """Revoke a pending workspace invitation (admin only)."""
    org_id = get_user_organization_id(supabase, user)
    _require_admin(supabase, org_id, user.id)
    res = (
        supabase.table("organization_invitations")
        .delete()
        .eq("id", invite_id)
        .eq("organization_id", org_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Invitation not found")
    return {"status": "revoked", "id": invite_id}
