"""OpenAI Service for Contract Intelligence, Risk Analysis, Obligations & Grounded Copilot.
Uses gpt-4o-mini with structured JSON outputs and fallback support.
"""

import json
import logging
import os

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

logger = logging.getLogger(__name__)

# Initialize client
_openai_client: OpenAI | None = None

def get_openai_client() -> OpenAI | None:
    global _openai_client
    api_key = (os.getenv("OPENAI_API_KEY") or "").strip().strip('"').strip("'")
    if not api_key:
        return None
    if _openai_client is None:
        _openai_client = OpenAI(api_key=api_key)
    return _openai_client

def get_openai_model() -> str:
    return os.getenv("OPENAI_MODEL", "gpt-4o-mini")


# ─── 1. Contract Intelligence Extraction ─────────────────────────────────────

INTEL_PROMPT = """ROLE:
You are an expert contract intelligence extraction engine.

TASK:
Extract structured metadata from the supplied contract text into a valid JSON object.

RULES:
* Use only information explicitly present in the contract text.
* Never invent, assume, or hallucinate missing information.
* Return null when information is unavailable.
* Preserve important legal meaning, especially for payment terms.
* Identify all relevant parties with their names and legal roles (e.g., 'Vendor', 'Client', 'Disclosing Party', 'Recipient').
* Distinguish contract effective date from expiration/termination dates.
* Identify renewal dates or renewal notice mechanisms when explicitly present (set `auto_renew` to true if automatic renewal applies, else false).
* Extract numeric `contract_value` (annual or total fee amount, e.g., 120000) and 3-letter `currency` (e.g., "USD", "EUR", "INR", "GBP") if explicitly stated; return null for contract_value if absent.
* Identify the contract type (e.g., 'Master Services Agreement', 'Non-Disclosure Agreement', 'SaaS Agreement', 'Vendor Agreement').
* Confidence scores MUST be numbers between 0.0 and 1.0.

JSON SCHEMA:
{
  "contract_type": "string or null",
  "parties": [
    { "name": "string", "role": "string" }
  ],
  "effective_date": "YYYY-MM-DD or null",
  "expiration_date": "YYYY-MM-DD or null",
  "renewal_date": "YYYY-MM-DD or null",
  "payment_terms": "string or null",
  "contract_value": 120000,
  "currency": "USD",
  "auto_renew": false,
  "confidence": {
    "contract_type": 0.95,
    "parties": 0.95,
    "effective_date": 0.95,
    "expiration_date": 0.95,
    "renewal_date": 0.95,
    "payment_terms": 0.95
  }
}"""

def openai_extract_intelligence(text: str) -> dict:
    client = get_openai_client()
    if not client:
        raise ValueError("OPENAI_API_KEY is not configured.")

    response = client.chat.completions.create(
        model=get_openai_model(),
        response_format={"type": "json_object"},
        temperature=0.0,
        messages=[
            {"role": "system", "content": INTEL_PROMPT},
            {"role": "user", "content": f"CONTRACT TEXT:\n{text[:60000]}"}
        ]
    )

    content = response.choices[0].message.content or "{}"
    return json.loads(content)


# ─── 2. Risk & Missing Clause Analysis ────────────────────────────────────────

RISK_PROMPT = """ROLE:
You are an expert legal contract risk analyst.

TASK:
Analyze the contract text and identify legal and business risks, as well as critical missing protections.

RULES:
1. ONLY use the provided contract text. Do not invent clauses or hallucinate risks.
2. Every risk MUST include direct 'evidence' (an exact quote or section reference) from the text.
3. Categorize risks logically: 'Liability', 'Indemnification', 'Payment', 'Termination', 'Renewal', 'IP', 'Data Privacy', 'Compliance'.
4. Severity MUST be based on actual contract exposure: uncapped liability, one-sided termination, unilateral IP ownership, or high penalty clauses.
5. Identify critical missing clauses (e.g., No limitation of liability, no indemnification cap, missing confidentiality term, no dispute resolution).
6. 'confidence' MUST be a float between 0.0 and 1.0.

OUTPUT JSON SCHEMA:
{
  "high_risks": [
    {
      "category": "Liability",
      "severity": "high",
      "title": "Uncapped Liability",
      "explanation": "Clear explanation of the exposure",
      "evidence": "Exact quote from contract",
      "recommendation": "Negotiate standard liability cap (e.g. 12 months fees)",
      "confidence": 0.95
    }
  ],
  "medium_risks": [],
  "low_risks": [],
  "missing_clauses": [
    {
      "category": "Confidentiality",
      "importance": "high",
      "explanation": "No standard confidentiality or non-disclosure clause found",
      "confidence": 0.90
    }
  ]
}"""

def openai_extract_risks(
    text: str,
    contract_type: str,
    intelligence: dict,
    playbook_rules: str | None = None,
) -> dict:
    client = get_openai_client()
    if not client:
        raise ValueError("OPENAI_API_KEY is not configured.")

    context = f"Contract Type: {contract_type}\n"
    if intelligence and "parties" in intelligence:
        context += f"Parties: {json.dumps(intelligence['parties'])}\n"
    if playbook_rules and playbook_rules.strip():
        context += (
            "\nWORKSPACE CUSTOM PLAYBOOK RULES (flag any deviation as high/medium risk with exact evidence):\n"
            f"{playbook_rules.strip()}\n"
        )

    response = client.chat.completions.create(
        model=get_openai_model(),
        response_format={"type": "json_object"},
        temperature=0.0,
        messages=[
            {"role": "system", "content": RISK_PROMPT},
            {"role": "user", "content": f"CONTEXT:\n{context}\n\nCONTRACT TEXT:\n{text[:60000]}"}
        ]
    )

    content = response.choices[0].message.content or "{}"
    return json.loads(content)


# ─── 3. Obligations Extraction ────────────────────────────────────────────────

OBLIGATION_PROMPT = """ROLE:
You are an expert AI legal analyst specializing in contract intelligence and post-signature operations.

TASK:
Analyze the contract text and identify all actionable obligations (deliverables, deadlines, payment terms, notice requirements, reporting, renewals).

RULES:
1. An obligation is a mandatory duty or commitment explicitly stated in the contract.
2. DO NOT extract general descriptive definitions or non-binding statements.
3. Every obligation MUST have an 'evidence' field with an EXACT QUOTE from the text.
4. Date types:
   - 'exact': only if a specific calendar date is stated (e.g. '2026-12-31'). Populate due_date with YYYY-MM-DD.
   - 'relative': relative timeframe (e.g. 'within 30 days of invoice'). due_date is null, populate due_date_expression.
   - 'recurring': regular cadence (e.g. 'quarterly audit'). due_date is null, populate recurrence.
   - 'event_based': triggered by event (e.g. 'upon termination'). due_date is null, populate due_date_expression.
   - 'not_specified': no date mentioned.
5. 'confidence' MUST be a float between 0.0 and 1.0.

OUTPUT JSON SCHEMA:
{
  "obligations": [
    {
      "type": "deliverable | payment | notice | reporting | renewal | other",
      "title": "Short title",
      "description": "Full description of duty",
      "responsible_party": "Name of party or null",
      "counterparty": "Name of counterparty or null",
      "due_date": "YYYY-MM-DD or null",
      "due_date_type": "exact | relative | recurring | event_based | not_specified",
      "due_date_expression": "string or null",
      "recurrence": "monthly | quarterly | annual or null",
      "notice_period_days": 30,
      "source_clause": "Section 4.2",
      "evidence": "Exact quoted sentence from contract",
      "confidence": 0.95
    }
  ]
}"""

def openai_extract_obligations(text: str, contract_type: str = "Unknown") -> dict:
    client = get_openai_client()
    if not client:
        raise ValueError("OPENAI_API_KEY is not configured.")

    response = client.chat.completions.create(
        model=get_openai_model(),
        response_format={"type": "json_object"},
        temperature=0.0,
        messages=[
            {"role": "system", "content": OBLIGATION_PROMPT},
            {"role": "user", "content": f"Contract Type: {contract_type}\n\nCONTRACT TEXT:\n{text[:60000]}"}
        ]
    )

    content = response.choices[0].message.content or "{}"
    return json.loads(content)


# ─── 4. Grounded Contract Copilot ─────────────────────────────────────────────

COPILOT_PROMPT = """ROLE:
You are ContractFlo Contract Copilot, an enterprise-grade AI legal assistant.

RULES:
1. Answer strictly and only using the supplied contract context (structured data and document chunks).
2. Never invent contract terms, facts, or dates.
3. If the answer is not established in the supplied context, explicitly state: "The provided contract context does not establish this information."
4. Do not provide unsupported legal advice.
5. Every claim MUST be supported by a citation containing the chunk_id (if available), page_number, section_title, and exact quote excerpt.
6. Confidence score MUST be a float between 0.0 and 1.0.

OUTPUT JSON SCHEMA:
{
  "answer": "Clear, grounded answer to user question",
  "citations": [
    {
      "chunk_id": "string or null",
      "page_number": 1,
      "section_title": "Section 12.1",
      "excerpt": "Exact quote supporting answer"
    }
  ],
  "confidence": 0.95
}"""

def openai_generate_copilot(
    structured_data: dict,
    chunks: list[dict],
    query: str,
    history: list[dict] | None = None
) -> dict:
    client = get_openai_client()
    if not client:
        raise ValueError("OPENAI_API_KEY is not configured.")

    context_parts = []
    context_parts.append("--- STRUCTURED METADATA & INTELLIGENCE ---")
    context_parts.append(json.dumps(structured_data, indent=2, default=str))

    context_parts.append("\n--- RETRIEVED CONTRACT CHUNKS ---")
    for chunk in chunks:
        context_parts.append(f"Chunk ID: {chunk.get('chunk_id')}")
        context_parts.append(f"Section: {chunk.get('section_title')}")
        context_parts.append(f"Page: {chunk.get('page_number')}")
        context_parts.append(f"Text:\n{chunk.get('text')}\n")

    messages = [{"role": "system", "content": COPILOT_PROMPT}]

    # Add historical messages
    if history:
        for msg in history[-4:]:
            messages.append({"role": msg.get("role", "user"), "content": msg.get("content", "")})

    messages.append({
        "role": "user",
        "content": "CONTEXT:\n" + "\n".join(context_parts) + f"\n\nQUESTION: {query}"
    })

    response = client.chat.completions.create(
        model=get_openai_model(),
        response_format={"type": "json_object"},
        temperature=0.1,
        messages=messages
    )

    content = response.choices[0].message.content or "{}"
    return json.loads(content)


# ─── 5. Two-Contract Side-by-Side Comparison ──────────────────────────────────

COMPARE_PROMPT = """ROLE:
You are an expert commercial legal counsel comparing two contracts side by side.

TASK:
Compare Contract A and Contract B across key legal, financial, and operational dimensions based strictly on the supplied metadata, extracted text, risks, and obligations.

RULES:
1. Rely ONLY on the supplied contract facts and text. Never invent clauses or terms.
2. If a topic is absent in one or both contracts, explicitly state "Not specified".
3. Be crisp, objective, and actionable for a business/legal decision maker.
4. For `safer_contract`, pick `"contract_a"`, `"contract_b"`, or `"equal"` based on overall risk score, liability caps, indemnity balance, and missing protections.
5. Compare across these 5 dimensions:
   - "Liability & Indemnification"
   - "Payment & Financial Terms"
   - "Term, Termination & Auto-Renewal"
   - "Confidentiality & IP Rights"
   - "Obligations & Compliance"
6. `difference_level` MUST be one of: "major", "moderate", "minor", "aligned".
7. `more_favorable` MUST be one of: "contract_a", "contract_b", "neutral".

OUTPUT JSON SCHEMA:
{
  "executive_summary": "2-3 sentence synthesis of how these contracts compare overall.",
  "safer_contract": "contract_a | contract_b | equal",
  "recommendation": "Actionable 1-2 sentence recommendation.",
  "dimension_comparisons": [
    {
      "dimension": "Liability & Indemnification",
      "contract_a_position": "Concise summary of Contract A's terms",
      "contract_b_position": "Concise summary of Contract B's terms",
      "difference_level": "major",
      "more_favorable": "contract_b",
      "analysis": "Why they differ and what the business impact is."
    }
  ],
  "key_differences": [
    "Specific difference 1",
    "Specific difference 2"
  ]
}"""


def openai_compare_contracts(contract_a_ctx: dict, contract_b_ctx: dict) -> dict:
    """Compare two contract contexts side by side using OpenAI gpt-4o-mini."""
    client = get_openai_client()
    if not client:
        raise ValueError("OPENAI_API_KEY is not configured.")

    payload = (
        f"=== CONTRACT A ===\n{json.dumps(contract_a_ctx, indent=2, default=str)}\n\n"
        f"=== CONTRACT B ===\n{json.dumps(contract_b_ctx, indent=2, default=str)}"
    )

    response = client.chat.completions.create(
        model=get_openai_model(),
        response_format={"type": "json_object"},
        temperature=0.0,
        messages=[
            {"role": "system", "content": COMPARE_PROMPT},
            {"role": "user", "content": payload},
        ],
    )

    content = response.choices[0].message.content or "{}"
    return json.loads(content)


# ─── 6. Clause Redline Counter-Proposal Generator ─────────────────────────────

REDLINE_PROMPT = """ROLE:
You are an expert commercial contracts attorney helping a client negotiate safer terms.

TASK:
Draft a balanced, market-standard replacement clause to mitigate the flagged contract risk.

RULES:
1. Keep the replacement clause clear, enforceable, and concise (ready to copy-paste into a contract or negotiation email).
2. Base your proposal strictly on the flagged clause evidence and contract type.
3. Explain briefly why the change protects the client and give a short, polite negotiation message they can send to the counterparty.

OUTPUT JSON SCHEMA:
{
  "proposed_clause": "Exact replacement clause language ready to insert.",
  "rationale": "1-2 sentence explanation of how this mitigates the legal/business risk.",
  "negotiation_note": "Short polite 1-2 sentence email note to propose this edit to the counterparty."
}"""


def openai_generate_redline(
    contract_type: str,
    title: str,
    category: str,
    severity: str,
    evidence: str,
    explanation: str,
    recommendation: str,
) -> dict:
    """Generate a copy-ready safer replacement clause for a flagged risk finding."""
    client = get_openai_client()
    if not client:
        raise ValueError("OPENAI_API_KEY is not configured.")

    user_msg = (
        f"Contract Type: {contract_type}\n"
        f"Risk Title: {title} ({severity} severity, Category: {category})\n"
        f"Current Clause Evidence:\n{evidence}\n\n"
        f"Risk Explanation: {explanation}\n"
        f"Recommendation: {recommendation}"
    )

    response = client.chat.completions.create(
        model=get_openai_model(),
        response_format={"type": "json_object"},
        temperature=0.1,
        messages=[
            {"role": "system", "content": REDLINE_PROMPT},
            {"role": "user", "content": user_msg},
        ],
    )

    content = response.choices[0].message.content or "{}"
    return json.loads(content)
