"""Service for structured and AI-powered side-by-side comparison of two contracts."""

import json
import os
from typing import Any

from fastapi import HTTPException
from supabase import Client


def _build_contract_snapshot(supabase: Client, contract: dict) -> tuple[dict[str, Any], dict[str, Any]]:
    """Gather metadata, intelligence, risk, obligations, and text excerpt for one contract."""
    cid = contract["id"]

    intel_res = supabase.table("contract_intelligence").select("*").eq("contract_id", cid).limit(1).execute()
    intel = intel_res.data[0] if intel_res.data else {}

    risk_res = supabase.table("contract_risks").select("risk_score, risk_level, findings, missing_clauses").eq("contract_id", cid).limit(1).execute()
    risk = risk_res.data[0] if risk_res.data else {}

    obs_res = supabase.table("obligations").select("type, title, status, due_date, due_date_expression").eq("contract_id", cid).execute()
    obligations = obs_res.data or []

    doc_res = supabase.table("contract_documents").select("extracted_text").eq("contract_id", cid).order("created_at", desc=True).limit(1).execute()
    extracted_text = (doc_res.data[0].get("extracted_text") or "") if doc_res.data else ""

    snapshot = {
        "id": cid,
        "title": contract.get("title"),
        "contract_type": intel.get("contract_type") or contract.get("contract_type"),
        "status": contract.get("status"),
        "counterparty": contract.get("counterparty"),
        "effective_date": intel.get("effective_date") or contract.get("effective_date"),
        "expiration_date": intel.get("expiration_date") or contract.get("expiration_date"),
        "renewal_date": intel.get("renewal_date") or contract.get("renewal_date"),
        "payment_terms": intel.get("payment_terms"),
        "contract_value": contract.get("contract_value") if contract.get("contract_value") is not None else intel.get("contract_value"),
        "currency": contract.get("currency") or intel.get("currency") or "USD",
        "auto_renew": bool(contract.get("auto_renew") if contract.get("auto_renew") is not None else intel.get("auto_renew")),
        "parties": intel.get("parties") or [],
        "risk_score": risk.get("risk_score"),
        "risk_level": risk.get("risk_level"),
        "missing_clauses_count": len(risk.get("missing_clauses") or []),
        "obligations_count": len(obligations),
    }

    ai_context = {
        "metadata": snapshot,
        "risk_findings": risk.get("findings") or {},
        "missing_clauses": risk.get("missing_clauses") or [],
        "obligations": obligations[:15],
        "text_excerpt": extracted_text[:15000],
    }

    return snapshot, ai_context


def _fallback_comparison(snap_a: dict, snap_b: dict) -> dict[str, Any]:
    """Deterministic fallback comparison if LLM call is unavailable."""
    score_a = snap_a.get("risk_score")
    score_b = snap_b.get("risk_score")
    safer = "equal"
    if score_a is not None and score_b is not None:
        if score_a < score_b:
            safer = "contract_a"
        elif score_b < score_a:
            safer = "contract_b"

    return {
        "executive_summary": (
            f"Comparing {snap_a.get('title')} ({snap_a.get('contract_type') or 'Unknown'}) "
            f"with {snap_b.get('title')} ({snap_b.get('contract_type') or 'Unknown'}) based on extracted metadata and risk profiles."
        ),
        "safer_contract": safer,
        "recommendation": "Review high-risk terms and missing protective clauses in the higher-risk agreement.",
        "dimension_comparisons": [
            {
                "dimension": "Risk & Liability Profile",
                "contract_a_position": f"Risk Score: {score_a if score_a is not None else 'Not assessed'} ({snap_a.get('risk_level') or 'N/A'})",
                "contract_b_position": f"Risk Score: {score_b if score_b is not None else 'Not assessed'} ({snap_b.get('risk_level') or 'N/A'})",
                "difference_level": "moderate" if score_a != score_b else "aligned",
                "more_favorable": safer if safer != "equal" else "neutral",
                "analysis": "Lower risk score indicates fewer high-severity legal exposures and missing protections.",
            },
            {
                "dimension": "Payment & Financial Terms",
                "contract_a_position": snap_a.get("payment_terms") or "Not specified",
                "contract_b_position": snap_b.get("payment_terms") or "Not specified",
                "difference_level": "moderate",
                "more_favorable": "neutral",
                "analysis": "Compare payment schedules, fees, and late-payment penalties.",
            },
            {
                "dimension": "Term & Renewal",
                "contract_a_position": f"Expires: {snap_a.get('expiration_date') or 'Not specified'}",
                "contract_b_position": f"Expires: {snap_b.get('expiration_date') or 'Not specified'}",
                "difference_level": "minor",
                "more_favorable": "neutral",
                "analysis": "Check expiration and renewal notice deadlines.",
            },
        ],
        "key_differences": [
            f"Contract Types: {snap_a.get('contract_type') or 'N/A'} vs {snap_b.get('contract_type') or 'N/A'}",
            f"Obligations Extracted: {snap_a.get('obligations_count', 0)} vs {snap_b.get('obligations_count', 0)}",
        ],
    }


def compare_two_contracts(
    supabase: Client,
    organization_id: str,
    contract_a_id: str,
    contract_b_id: str,
) -> dict[str, Any]:
    """Compare two contracts belonging to the caller's organization."""
    if contract_a_id == contract_b_id:
        raise HTTPException(status_code=400, detail="Please select two different contracts to compare.")

    res = (
        supabase.table("contracts")
        .select("*")
        .eq("organization_id", organization_id)
        .in_("id", [contract_a_id, contract_b_id])
        .execute()
    )
    rows = {row["id"]: row for row in (res.data or [])}
    if contract_a_id not in rows or contract_b_id not in rows:
        raise HTTPException(status_code=404, detail="One or both contracts were not found in your organization.")

    snap_a, ctx_a = _build_contract_snapshot(supabase, rows[contract_a_id])
    snap_b, ctx_b = _build_contract_snapshot(supabase, rows[contract_b_id])

    ai_comparison = None
    if os.getenv("OPENAI_API_KEY"):
        try:
            from app.services.openai_service import openai_compare_contracts
            ai_comparison = openai_compare_contracts(ctx_a, ctx_b)
        except Exception as e:
            print(f"OpenAI contract comparison failed, trying Gemini fallback: {e}")

    if ai_comparison is None and os.getenv("GEMINI_API_KEY"):
        try:
            import google.generativeai as genai

            from app.services.openai_service import COMPARE_PROMPT

            model = genai.GenerativeModel(os.getenv("GEMINI_MODEL", "gemini-1.5-flash"))
            payload = (
                f"{COMPARE_PROMPT}\n\n"
                f"=== CONTRACT A ===\n{json.dumps(ctx_a, indent=2, default=str)}\n\n"
                f"=== CONTRACT B ===\n{json.dumps(ctx_b, indent=2, default=str)}"
            )
            resp = model.generate_content(
                payload,
                generation_config=genai.GenerationConfig(response_mime_type="application/json", temperature=0.0),
            )
            ai_comparison = json.loads(resp.text)
        except Exception as e:
            print(f"Gemini contract comparison failed, using deterministic fallback: {e}")

    if ai_comparison is None:
        ai_comparison = _fallback_comparison(snap_a, snap_b)

    return {
        "contract_a": snap_a,
        "contract_b": snap_b,
        "ai_comparison": ai_comparison,
    }

