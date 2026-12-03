from pydantic import BaseModel


class ContractTypeCount(BaseModel):
    contract_type: str
    count: int


class LifecycleCount(BaseModel):
    status: str
    count: int
    total_value: float = 0.0


class RiskDistribution(BaseModel):
    high: int = 0
    medium: int = 0
    low: int = 0
    critical: int = 0


class UpcomingRenewal(BaseModel):
    contract_id: str
    title: str
    contract_type: str | None
    counterparty: str | None
    renewal_date: str | None
    expiration_date: str | None
    days_remaining: int
    risk_level: str | None
    contract_value: float | None = None
    currency: str | None = "USD"
    auto_renew: bool = False


class ObligationMetrics(BaseModel):
    total: int = 0
    overdue: int = 0
    due_soon: int = 0


class HighRiskContract(BaseModel):
    contract_id: str
    title: str
    contract_type: str | None
    counterparty: str | None
    risk_score: int | None
    risk_level: str | None
    high_risk_count: int = 0
    missing_clauses_count: int = 0
    top_risk_title: str | None = None
    contract_value: float | None = None
    currency: str | None = "USD"


class ActivityEvent(BaseModel):
    id: str
    action: str
    resource_type: str | None = None
    resource_id: str | None = None
    metadata: dict | None = None
    created_at: str


class AlertItem(BaseModel):
    id: str
    severity: str
    category: str
    title: str
    subtitle: str
    contract_id: str | None = None
    due_date: str | None = None
    owner_email: str | None = None


class AlertDigestSchema(BaseModel):
    renewal_alert_days: int = 30
    alert_email: str | None = None
    webhook_configured: bool = False
    total_alerts: int = 0
    alerts: list[AlertItem] = []
    digest_markdown: str = ""


class AnalyticsDashboardSchema(BaseModel):
    total_contracts: int
    analyzed_contracts: int = 0
    active_contracts_count: int = 0
    in_review_count: int = 0
    average_risk_score: float | None = None
    portfolio_health_score: int = 100
    expired_contracts: int = 0
    total_portfolio_value: float = 0.0
    primary_currency: str = "USD"
    renewing_value_90d: float = 0.0
    high_risk_value: float = 0.0
    expired_contracts_list: list[UpcomingRenewal] = []
    contracts_by_type: list[ContractTypeCount]
    risk_distribution: RiskDistribution
    lifecycle_distribution: list[LifecycleCount]
    upcoming_renewals: list[UpcomingRenewal]
    open_obligations: ObligationMetrics
    high_risk_contracts: list[HighRiskContract]
    recent_activity: list[ActivityEvent] = []
