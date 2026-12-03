import json
import urllib.request
from datetime import date, timedelta

from supabase import Client

from app.api.schemas.analytics import (
    ActivityEvent,
    AlertDigestSchema,
    AlertItem,
    AnalyticsDashboardSchema,
    ContractTypeCount,
    HighRiskContract,
    LifecycleCount,
    ObligationMetrics,
    RiskDistribution,
    UpcomingRenewal,
)


def _safe_parse_date(val: str | None) -> date | None:
    if not val or not isinstance(val, str):
        return None
    try:
        return date.fromisoformat(val.strip()[:10])
    except ValueError:
        return None


def _safe_float(val) -> float | None:
    if val is None:
        return None
    try:
        num = float(val)
        return num if num >= 0 else None
    except (TypeError, ValueError):
        return None


def get_dashboard_analytics(supabase: Client, organization_id: str) -> AnalyticsDashboardSchema:
    # 1. Base contracts
    contracts_res = (
        supabase.table("contracts")
        .select("id, title, contract_type, status, counterparty, expiration_date, renewal_date, contract_value, currency, auto_renew")
        .eq("organization_id", organization_id)
        .execute()
    )
    contracts = contracts_res.data or []
    total_contracts = len(contracts)
    valid_cids = [c["id"] for c in contracts]

    # Pull extracted dates & financial metadata from contract_intelligence as fallback
    intel_map: dict[str, dict] = {}
    if valid_cids:
        intel_res = (
            supabase.table("contract_intelligence")
            .select("contract_id, renewal_date, expiration_date, contract_value, currency, auto_renew")
            .in_("contract_id", valid_cids)
            .execute()
        )
        intel_map = {row["contract_id"]: row for row in (intel_res.data or [])}

    type_counts: dict[str, int] = {}
    lifecycle_counts: dict[str, int] = {}
    lifecycle_values: dict[str, float] = {}
    currency_counts: dict[str, int] = {}
    today = date.today()
    upcoming_renewals: list[UpcomingRenewal] = []
    expired_list: list[UpcomingRenewal] = []

    active_contracts_count = 0
    in_review_count = 0
    total_portfolio_value = 0.0
    renewing_value_90d = 0.0
    contract_value_map: dict[str, tuple[float | None, str]] = {}

    for c in contracts:
        cid = c["id"]
        c_type = c.get("contract_type") or "Uncategorized"
        type_counts[c_type] = type_counts.get(c_type, 0) + 1

        status = c.get("status") or "Unknown"
        lifecycle_counts[status] = lifecycle_counts.get(status, 0) + 1
        if status in ("Approved", "Executed"):
            active_contracts_count += 1
        elif status in ("Draft", "Review"):
            in_review_count += 1

        intel = intel_map.get(cid, {})
        val = _safe_float(c.get("contract_value"))
        if val is None:
            val = _safe_float(intel.get("contract_value"))
        currency = (c.get("currency") or intel.get("currency") or "USD").upper()
        auto_renew = bool(c.get("auto_renew") if c.get("auto_renew") is not None else intel.get("auto_renew"))
        contract_value_map[cid] = (val, currency)

        if val is not None:
            lifecycle_values[status] = lifecycle_values.get(status, 0.0) + val
            total_portfolio_value += val
            currency_counts[currency] = currency_counts.get(currency, 0) + 1

        renewal_str = c.get("renewal_date") or intel.get("renewal_date")
        expiration_str = c.get("expiration_date") or intel.get("expiration_date")
        target_str = renewal_str or expiration_str
        target_date = _safe_parse_date(target_str)

        # Keep pre-signature Drafts out of post-signature renewal/expiry alarms
        if target_date and status != "Draft":
            days_remaining = (target_date - today).days
            entry = UpcomingRenewal(
                contract_id=cid,
                title=c["title"],
                contract_type=c_type,
                counterparty=c.get("counterparty"),
                renewal_date=renewal_str or expiration_str,
                expiration_date=expiration_str,
                days_remaining=days_remaining,
                risk_level=None,
                contract_value=val,
                currency=currency,
                auto_renew=auto_renew,
            )
            if days_remaining < 0:
                expired_list.append(entry)
            elif 0 <= days_remaining <= 90:
                upcoming_renewals.append(entry)
                if val is not None:
                    renewing_value_90d += val

    expired_contracts = len(expired_list)
    primary_currency = max(currency_counts, key=currency_counts.get) if currency_counts else "USD"

    # 2. Risk Distribution & High Risk Contracts
    risk_distribution = RiskDistribution()
    high_risk_list: list[HighRiskContract] = []
    assessed_scores: list[int] = []
    high_risk_value = 0.0

    if valid_cids:
        risks_res = (
            supabase.table("contract_risks")
            .select("contract_id, risk_score, risk_level, findings, missing_clauses")
            .in_("contract_id", valid_cids)
            .execute()
        )
        risk_map = {r["contract_id"]: r for r in (risks_res.data or [])}

        for r in risks_res.data or []:
            level = (r.get("risk_level") or "").lower()
            score = r.get("risk_score")
            if isinstance(score, (int, float)):
                assessed_scores.append(int(score))

            if level == "high":
                risk_distribution.high += 1
            elif level == "medium":
                risk_distribution.medium += 1
            elif level == "low":
                risk_distribution.low += 1
            elif level == "critical":
                risk_distribution.critical += 1

            if level in ("high", "critical") and score is not None:
                c_meta = next((c for c in contracts if c["id"] == r["contract_id"]), None)
                if c_meta:
                    c_val, c_curr = contract_value_map.get(c_meta["id"], (None, "USD"))
                    if c_val is not None:
                        high_risk_value += c_val

                    findings = r.get("findings") if isinstance(r.get("findings"), dict) else {}
                    high_findings = findings.get("high") or []
                    med_findings = findings.get("medium") or []
                    missing = r.get("missing_clauses") or []
                    top_title = None
                    if high_findings and isinstance(high_findings[0], dict):
                        top_title = high_findings[0].get("title")
                    elif med_findings and isinstance(med_findings[0], dict):
                        top_title = med_findings[0].get("title")

                    high_risk_list.append(
                        HighRiskContract(
                            contract_id=c_meta["id"],
                            title=c_meta["title"],
                            contract_type=c_meta.get("contract_type"),
                            counterparty=c_meta.get("counterparty"),
                            risk_score=int(score),
                            risk_level=r["risk_level"],
                            high_risk_count=len(high_findings),
                            missing_clauses_count=len(missing),
                            top_risk_title=top_title,
                            contract_value=c_val,
                            currency=c_curr,
                        )
                    )

        for ur in upcoming_renewals:
            if ur.contract_id in risk_map:
                ur.risk_level = risk_map[ur.contract_id].get("risk_level")
        for ex in expired_list:
            if ex.contract_id in risk_map:
                ex.risk_level = risk_map[ex.contract_id].get("risk_level")

    high_risk_list.sort(key=lambda x: x.risk_score or 0, reverse=True)
    high_risk_contracts = high_risk_list[:5]
    upcoming_renewals.sort(key=lambda x: x.days_remaining)
    upcoming_renewals = upcoming_renewals[:5]
    expired_list.sort(key=lambda x: x.days_remaining, reverse=True)
    expired_contracts_list = expired_list[:5]

    # 3. Obligations
    ob_metrics = ObligationMetrics()
    if valid_cids:
        obs_res = (
            supabase.table("obligations")
            .select("status, due_date")
            .in_("contract_id", valid_cids)
            .eq("status", "open")
            .execute()
        )
        for o in obs_res.data or []:
            ob_metrics.total += 1
            d_date = _safe_parse_date(o.get("due_date"))
            if d_date:
                if d_date < today:
                    ob_metrics.overdue += 1
                elif d_date <= today + timedelta(days=30):
                    ob_metrics.due_soon += 1

    # 4. Portfolio Health Score (0-100)
    avg_risk = round(sum(assessed_scores) / len(assessed_scores), 1) if assessed_scores else None
    if total_contracts == 0:
        health_score = 100
    else:
        base_health = 100 - (avg_risk if avg_risk is not None else 25)
        overdue_penalty = min(ob_metrics.overdue * 5, 20)
        expired_penalty = min(expired_contracts * 4, 15)
        health_score = max(0, min(100, round(base_health - overdue_penalty - expired_penalty)))

    # 5. Recent Activity Feed from audit_logs
    recent_activity: list[ActivityEvent] = []
    try:
        act_res = (
            supabase.table("audit_logs")
            .select("id, action, resource_type, resource_id, metadata, created_at")
            .eq("organization_id", organization_id)
            .order("created_at", desc=True)
            .limit(8)
            .execute()
        )
        recent_activity = [ActivityEvent(**row) for row in (act_res.data or [])]
    except Exception:
        pass

    stage_order = ["Draft", "Review", "Approved", "Executed", "Expired"]
    ordered_statuses = [s for s in stage_order if s in lifecycle_counts] + [
        s for s in lifecycle_counts if s not in stage_order
    ]

    return AnalyticsDashboardSchema(
        total_contracts=total_contracts,
        analyzed_contracts=max(len(intel_map), len(assessed_scores)),
        active_contracts_count=active_contracts_count,
        in_review_count=in_review_count,
        average_risk_score=avg_risk,
        portfolio_health_score=health_score,
        expired_contracts=expired_contracts,
        total_portfolio_value=round(total_portfolio_value, 2),
        primary_currency=primary_currency,
        renewing_value_90d=round(renewing_value_90d, 2),
        high_risk_value=round(high_risk_value, 2),
        expired_contracts_list=expired_contracts_list,
        contracts_by_type=[ContractTypeCount(contract_type=k, count=v) for k, v in type_counts.items()],
        risk_distribution=risk_distribution,
        lifecycle_distribution=[
            LifecycleCount(
                status=k,
                count=lifecycle_counts[k],
                total_value=round(lifecycle_values.get(k, 0.0), 2),
            )
            for k in ordered_statuses
        ],
        upcoming_renewals=upcoming_renewals,
        open_obligations=ob_metrics,
        high_risk_contracts=high_risk_contracts,
        recent_activity=recent_activity,
    )


def get_alert_digest(supabase: Client, organization_id: str) -> AlertDigestSchema:
    """Build proactive post-signature alerts for renewals, expirations, and overdue obligations."""
    org_res = (
        supabase.table("organizations")
        .select("name, alert_email, alert_webhook_url, renewal_alert_days")
        .eq("id", organization_id)
        .limit(1)
        .execute()
    )
    org = org_res.data[0] if org_res.data else {}
    alert_days = int(org.get("renewal_alert_days") or 30)
    alert_email = org.get("alert_email")
    webhook_configured = bool((org.get("alert_webhook_url") or "").strip())

    today = date.today()
    alerts: list[AlertItem] = []

    contracts_res = (
        supabase.table("contracts")
        .select("id, title, counterparty, expiration_date, renewal_date, owner_email, contract_value, currency")
        .eq("organization_id", organization_id)
        .execute()
    )
    contracts = contracts_res.data or []
    c_map = {c["id"]: c for c in contracts}

    # Renewals & Expirations
    for c in contracts:
        target = c.get("renewal_date") or c.get("expiration_date")
        d = _safe_parse_date(target)
        if not d:
            continue
        days_rem = (d - today).days
        val_txt = f" · {c.get('currency') or 'USD'} {float(c['contract_value']):,.0f}" if c.get("contract_value") else ""
        if days_rem < 0:
            alerts.append(
                AlertItem(
                    id=f"exp-{c['id']}",
                    severity="critical",
                    category="expiration",
                    title=f"Expired {abs(days_rem)}d ago: {c['title']}",
                    subtitle=f"{c.get('counterparty') or 'Counterparty N/A'}{val_txt} · Ended {target}",
                    contract_id=c["id"],
                    due_date=target,
                    owner_email=c.get("owner_email"),
                )
            )
        elif days_rem <= alert_days:
            alerts.append(
                AlertItem(
                    id=f"ren-{c['id']}",
                    severity="high" if days_rem <= 14 else "medium",
                    category="renewal",
                    title=f"Renews in {days_rem}d: {c['title']}",
                    subtitle=f"{c.get('counterparty') or 'Counterparty N/A'}{val_txt} · Target {target}",
                    contract_id=c["id"],
                    due_date=target,
                    owner_email=c.get("owner_email"),
                )
            )

    # Overdue / Urgent Obligations
    if contracts:
        obs_res = (
            supabase.table("obligations")
            .select("id, contract_id, title, type, due_date, owner_email, responsible_party")
            .eq("organization_id", organization_id)
            .eq("status", "open")
            .execute()
        )
        for o in obs_res.data or []:
            d = _safe_parse_date(o.get("due_date"))
            if not d:
                continue
            days_rem = (d - today).days
            c_title = (c_map.get(o["contract_id"]) or {}).get("title") or "Contract"
            owner = o.get("owner_email") or o.get("responsible_party")
            if days_rem < 0:
                alerts.append(
                    AlertItem(
                        id=f"ob-{o['id']}",
                        severity="critical",
                        category="obligation",
                        title=f"Overdue obligation ({abs(days_rem)}d): {o['title']}",
                        subtitle=f"{c_title} · {(o.get('type') or 'obligation').capitalize()}",
                        contract_id=o["contract_id"],
                        due_date=o.get("due_date"),
                        owner_email=owner,
                    )
                )
            elif days_rem <= 14:
                alerts.append(
                    AlertItem(
                        id=f"ob-{o['id']}",
                        severity="high",
                        category="obligation",
                        title=f"Due in {days_rem}d: {o['title']}",
                        subtitle=f"{c_title} · {(o.get('type') or 'obligation').capitalize()}",
                        contract_id=o["contract_id"],
                        due_date=o.get("due_date"),
                        owner_email=owner,
                    )
                )

    sev_rank = {"critical": 0, "high": 1, "medium": 2}
    alerts.sort(key=lambda a: sev_rank.get(a.severity, 3))

    md_lines = [
        f"# ContractFlo Proactive Alert Digest — {org.get('name') or 'Workspace'}",
        f"Window: {alert_days}-day renewal shield + overdue/14-day obligations",
        f"Total active alerts: {len(alerts)}",
        "",
    ]
    if not alerts:
        md_lines.append("All renewals and dated obligations are currently clear.")
    else:
        for a in alerts:
            owner_note = f" (Owner: {a.owner_email})" if a.owner_email else ""
            md_lines.append(f"- [{a.severity.upper()}] {a.title} — {a.subtitle}{owner_note}")

    return AlertDigestSchema(
        renewal_alert_days=alert_days,
        alert_email=alert_email,
        webhook_configured=webhook_configured,
        total_alerts=len(alerts),
        alerts=alerts,
        digest_markdown="\n".join(md_lines),
    )


def dispatch_alert_digest(supabase: Client, organization_id: str, user_id: str) -> dict:
    """Deliver alert digest to the configured webhook (if set) and log an audit record."""
    digest = get_alert_digest(supabase, organization_id)
    org_res = (
        supabase.table("organizations")
        .select("alert_webhook_url, alert_email")
        .eq("id", organization_id)
        .limit(1)
        .execute()
    )
    webhook_url = ((org_res.data[0].get("alert_webhook_url") or "").strip()) if org_res.data else ""
    delivered_via = "logged_preview"
    webhook_status = None

    if webhook_url and (webhook_url.startswith("https://") or webhook_url.startswith("http://")):
        payload = json.dumps(
            {
                "text": digest.digest_markdown,
                "total_alerts": digest.total_alerts,
                "alerts": [a.model_dump() for a in digest.alerts[:10]],
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            webhook_url,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            webhook_status = resp.status
            delivered_via = "webhook"

    try:
        supabase.table("audit_logs").insert(
            {
                "organization_id": organization_id,
                "user_id": user_id,
                "action": "ALERT_DIGEST_SENT",
                "resource_type": "organization",
                "resource_id": organization_id,
                "metadata": {
                    "total_alerts": digest.total_alerts,
                    "delivered_via": delivered_via,
                },
            }
        ).execute()
    except Exception:
        pass

    return {
        "delivered_via": delivered_via,
        "webhook_status": webhook_status,
        "total_alerts": digest.total_alerts,
        "alert_email": digest.alert_email,
    }
