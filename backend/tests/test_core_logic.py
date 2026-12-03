from app.core.config import Settings
from app.services.analytics_service import _safe_parse_date
from app.services.embedding_service import chunk_markdown
from app.services.risk_scoring import calculate_risk_score
from app.services.risk_service import (
    MissingClauseSchema,
    RiskAnalysisSchema,
    RiskFindingSchema,
)
from app.services.search_parser import parse_search_query


def test_risk_scoring_deterministic():
    analysis = RiskAnalysisSchema(
        high_risks=[
            RiskFindingSchema(
                category="Liability",
                severity="high",
                title="Uncapped Liability",
                explanation="Liability is uncapped.",
                evidence="Section 5",
                recommendation="Add 12-month cap.",
                confidence=0.95,
            )
        ],
        medium_risks=[],
        low_risks=[],
        missing_clauses=[
            MissingClauseSchema(
                category="Confidentiality",
                importance="high",
                explanation="Missing confidentiality clause.",
                confidence=0.9,
            )
        ],
    )
    score, level = calculate_risk_score(analysis)
    assert score == 35
    assert level == "Medium"


def test_chunk_markdown_tracks_pages_and_sections():
    sample = (
        "--- Page 1 ---\n"
        "1. PARTIES AND PURPOSE\n\n"
        "This agreement is between Alpha and Beta.\n\n"
        "--- Page 2 ---\n"
        "2. LIABILITY CAP\n\n"
        "Liability shall be capped at fees paid."
    )
    chunks = chunk_markdown(sample, max_chunk_length=500)
    assert len(chunks) >= 2
    assert chunks[0]["page_number"] == 1
    assert "PARTIES" in chunks[0]["section_title"]
    assert chunks[-1]["page_number"] == 2
    assert "LIABILITY" in chunks[-1]["section_title"]


def test_search_parser_extracts_filters():
    parsed = parse_search_query("high risk vendor agreements expiring next quarter")
    assert parsed["contract_type"] == "Vendor Agreement"
    assert parsed["risk_level"] == "high"
    assert parsed["expiration_from"] is not None
    assert parsed["expiration_to"] is not None


def test_safe_parse_date():
    assert str(_safe_parse_date("2027-03-15")) == "2027-03-15"
    assert _safe_parse_date("not-a-date") is None
    assert _safe_parse_date(None) is None


def test_cors_origins_parses_csv_and_json(monkeypatch):
    csv_cfg = Settings(CORS_ORIGINS="https://contractflo.vercel.app/, http://localhost:3000")
    assert csv_cfg.CORS_ORIGINS == ["https://contractflo.vercel.app", "http://localhost:3000"]
    json_cfg = Settings(CORS_ORIGINS='["https://example.com/"]')
    assert json_cfg.CORS_ORIGINS == ["https://example.com"]

    # Exercise EnvSettingsSource directly (the exact Render env-var path)
    monkeypatch.setenv("CORS_ORIGINS", "https://my-app.vercel.app,http://localhost:3000")
    env_cfg = Settings(_env_file=None)
    assert env_cfg.CORS_ORIGINS == ["https://my-app.vercel.app", "http://localhost:3000"]

    monkeypatch.setenv("CORS_ORIGINS", "*")
    star_cfg = Settings(_env_file=None)
    assert star_cfg.CORS_ORIGINS == ["*"]

    monkeypatch.setenv("API_V1_PREFIX", "api/v1/")
    prefix_cfg = Settings(_env_file=None)
    assert prefix_cfg.API_V1_PREFIX == "/api/v1"
