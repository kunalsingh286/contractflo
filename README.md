# ContractFlo

**AI-Native Contract Intelligence & Post-Signature Control Tower**

ContractFlo converts static PDFs and DOCX agreements into a live post-signature command center — extracting financial value (`$ ACV` / multi-currency), catching auto-renewal traps, scoring legal risk against your custom company playbook, drafting safer replacement clauses, and tracking assigned obligations across your organization.

---

## Core Capabilities

### 1. Post-Signature Control Tower (`/dashboard`)
- **Portfolio Health Score (0–100):** Real-time posture score factoring assessed risk exposure, overdue obligations, and active expirations (excluding unsigned `Draft` proposals from false expiry alarms).
- **Financial Exposure & Value Tracking:** Automatically extracts `contract_value`, `currency`, and `auto_renew` flags to quantify total portfolio spend/revenue tracked, 90-day renewing value, and high-risk exposure.
- **Interactive Lifecycle Pipeline:** Clickable stage breakdown (`Draft → Review → Approved → Executed → Expired`) with stage value rollups linking straight into pre-filtered Vault views.
- **Renewal & Expiration Shield:** Dedicated `Upcoming` (90-day window) and `Expired` tabs with `Auto-Renew` indicators and days-remaining countdowns.
- **Proactive Alert Center & Webhooks:** In-app digest of overdue duties and expiring contracts with one-click clipboard copy or live dispatch to Slack/Teams/Zapier webhooks.
- **Executive Portfolio Brief Export:** Download a ready-to-share Markdown summary of portfolio posture, priority risks, and upcoming renewals.

### 2. AI Risk Radar, Playbooks & Safer Redlines (`/risks`, `/contracts/[id]`)
- **Custom Company AI Playbooks (`/organization`):** Define workspace-level guardrails (e.g., mutual 12-month liability caps, max notice windows, GDPR/DPDP requirements) injected directly into AI Risk Analysis.
- **One-Click Safer Clause Redline Generator:** Turn flagged high/medium risks into balanced fallback clauses, mitigation rationale, and polite negotiation email notes.
- **Missing Protection Detection & Evidence Quotes:** Every finding cites verbatim source text from the contract.

### 3. Deal Comparison, Obligations & Grounded Copilot
- **Side-by-Side Deal Comparison (`/compare`):** Benchmark any two contracts across 5 legal, financial, and operational dimensions with Risk Delta and *Material Only* filtering.
- **Obligations Center & Teammate Ownership (`/obligations`):** Track deliverables, payments, reporting, and notice deadlines; toggle `Done / Reopen`; and assign `owner_email` directly to colleagues.
- **Grounded Contract Copilot & Hybrid Search (`/contracts/[id]`, `/search`):** Multi-session AI chat per contract with page- and section-level citations, plus hybrid `pgvector` semantic + SQL search across your repository.

### 4. Lightweight CLM & Multi-Tenant Governance (`/contracts`, `/organization`)
- **Stage Transitions & Version Control (`v1 → v2`):** Contextual status actions (`Submit for Review → Approve Deal → Mark Executed`) with full `audit_logs` tracking, plus uploading revised/signed document versions under the same agreement record.
- **Team Invitations:** Admins invite colleagues by email (`admin` / `member`); invited teammates auto-join the isolated workspace upon sign-in.

---

## Architecture & Tech Stack

```
contractflo/
├── frontend/          Next.js 15 (Turbopack) · TypeScript · Tailwind CSS · shadcn/ui
├── backend/           FastAPI · Python 3.12 · OpenAI / Gemini · PyMuPDF / Docling
├── supabase/          PostgreSQL + pgvector migrations
├── sample_contracts/  Ready-to-test demo PDF contracts (MSA, NDA, Consulting)
├── scripts/           Developer setup and sample contract generator scripts
├── docs/              Architecture, roadmap, and development guidelines
└── .github/           CI workflows
```

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Recharts |
| **Backend API** | FastAPI, Python 3.12, Uvicorn, Pydantic v2 |
| **Primary AI Engine** | OpenAI (`gpt-4o-mini`) with Google Gemini fallback |
| **Document Parsing** | PyMuPDF (`fitz`) + `python-docx` fast extraction, Docling OCR fallback |
| **Embeddings & Vector Search** | `fastembed` (`BAAI/bge-small-en-v1.5`) + Supabase `pgvector` |
| **Database, Auth & Storage** | Supabase (PostgreSQL, Auth, Private Storage Buckets) |

See [docs/architecture.md](./docs/architecture.md) for system architecture details.

---

## Prerequisites

- **Node.js** 20+ and `npm`
- **Python** 3.12+
- **Supabase Project** (Auth, Storage bucket named `contracts`, PostgreSQL with `pgvector`)
- **OpenAI API Key** (recommended) and/or **Google Gemini API Key**

---

## Quick Start

### 1. Clone the repository

```bash
git clone <repository-url>
cd contractflo
```

### 2. Configure Supabase Database & Storage

1. Create a project on [Supabase](https://supabase.com/).
2. Create a private storage bucket named `contracts`.
3. Apply the SQL migrations inside `supabase/migrations/` (via Supabase SQL Editor or Supabase CLI `supabase db push`).

### 3. Backend Setup (`http://127.0.0.1:8000`)

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements-dev.txt
```

Create `backend/.env` (using `backend/.env.example` as a base):

```env
ENVIRONMENT=development
PROJECT_NAME=ContractFlo API
API_V1_PREFIX=/api/v1
CORS_ORIGINS=["http://localhost:3000"]

SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_ANON_KEY=<your-supabase-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>

AI_PROVIDER=openai
OPENAI_API_KEY=<your-openai-api-key>
OPENAI_MODEL=gpt-4o-mini

# Optional fallback
GEMINI_API_KEY=<your-gemini-api-key>
GEMINI_MODEL=gemini-1.5-flash
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- **Swagger UI:** http://127.0.0.1:8000/docs
- **Health Check:** http://127.0.0.1:8000/api/v1/health

### 4. Frontend Setup (`http://localhost:3000`)

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```

Start the Next.js development server:

```bash
npm run dev
```

Open **http://localhost:3000**.

---

## Sample Contracts for Instant Testing

Ready-made sample PDFs are included in [`sample_contracts/`](./sample_contracts/):
- `Acme_SaaS_Master_Agreement_High_Risk.pdf` — ideal for testing Risk Radar, Safer Redlines, and Playbook alerts
- `Standard_Mutual_NDA_Low_Risk.pdf` — ideal for Deal Comparison against high-risk agreements
- `Apex_Consulting_Services_Agreement.pdf` — ideal for Obligation extraction and Renewal tracking

You can also regenerate them anytime with:

```bash
python scripts/generate_sample_contracts.py
```

---

## Verification & Development Commands

| Check | Command |
| :--- | :--- |
| Frontend TypeScript check | `cd frontend && npx tsc --noEmit` |
| Frontend production build | `cd frontend && npm run build` |
| Frontend lint | `cd frontend && npm run lint` |
| Backend unit tests | `cd backend && python -m pytest -q` |
| Backend lint | `cd backend && ruff check .` |

Guidelines: [docs/development-guidelines.md](./docs/development-guidelines.md)

---

## License

Proprietary — All rights reserved.
