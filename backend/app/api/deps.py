import os
import re
import uuid
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client, create_client

security = HTTPBearer()

def _clean_env(name: str) -> str:
    return (os.environ.get(name) or "").strip().strip('"').strip("'")


def get_supabase_client() -> Client:
    supabase_url = _clean_env("SUPABASE_URL") or _clean_env("NEXT_PUBLIC_SUPABASE_URL")
    supabase_key = _clean_env("SUPABASE_SERVICE_ROLE_KEY")
    if not supabase_url or not supabase_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase credentials not configured (check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)",
        )
    return create_client(supabase_url, supabase_key)

async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
):
    token = credentials.credentials
    supabase = get_supabase_client()
    
    try:
        # Authenticate with the provided JWT
        user_res = supabase.auth.get_user(token)
        if not user_res.user:
            raise ValueError("Invalid user")
        return user_res.user
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


def get_user_organization_id(supabase: Client, user) -> str:
    """Return the active organization_id for the authenticated user, auto-provisioning one if missing."""
    org_res = (
        supabase.table("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .limit(1)
        .execute()
    )
    if org_res.data:
        return org_res.data[0]["organization_id"]

    # Check if the user's email has a pending workspace invitation
    user_email = (getattr(user, "email", None) or "").strip().lower()
    if user_email:
        try:
            inv_res = (
                supabase.table("organization_invitations")
                .select("id, organization_id, role")
                .eq("email", user_email)
                .eq("status", "pending")
                .order("created_at", desc=True)
                .limit(1)
                .execute()
            )
            if inv_res.data:
                invite = inv_res.data[0]
                supabase.table("organization_members").insert(
                    {
                        "organization_id": invite["organization_id"],
                        "user_id": user.id,
                        "role": invite.get("role") or "member",
                    }
                ).execute()
                supabase.table("organization_invitations").update({"status": "accepted"}).eq(
                    "id", invite["id"]
                ).execute()
                return invite["organization_id"]
        except Exception:
            pass

    # Auto-provision a default workspace so newly confirmed/first-time users never hit 403
    try:
        meta = getattr(user, "user_metadata", None) or {}
        company_name = meta.get("company_name") or meta.get("full_name")
        email_prefix = (getattr(user, "email", None) or "User").split("@")[0]
        workspace_name = company_name.strip() if isinstance(company_name, str) and company_name.strip() else f"{email_prefix.capitalize()}'s Workspace"
        if company_name and not meta.get("company_name"):
            workspace_name = f"{company_name.strip()}'s Workspace"

        base_slug = re.sub(r"[^a-z0-9]+", "-", workspace_name.lower()).strip("-") or "workspace"
        org_slug = f"{base_slug}-{uuid.uuid4().hex[:8]}"

        new_org = (
            supabase.table("organizations")
            .insert({"name": workspace_name, "slug": org_slug})
            .execute()
        )
        if not new_org.data:
            raise ValueError("Failed to create organization record")

        org_id = new_org.data[0]["id"]
        member_res = (
            supabase.table("organization_members")
            .insert({"organization_id": org_id, "user_id": user.id, "role": "admin"})
            .execute()
        )
        if not member_res.data:
            raise ValueError("Failed to create organization membership")

        return org_id
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"User does not belong to any organization and auto-provisioning failed: {exc}",
        )


def verify_contract_access(supabase: Client, contract_id: str, org_id: str, columns: str = "id") -> dict:
    """Ensure the contract exists and belongs to the caller's organization."""
    res = (
        supabase.table("contracts")
        .select(columns)
        .eq("id", contract_id)
        .eq("organization_id", org_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contract not found")
    return res.data[0]
