import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ControlTowerShowcase } from '@/components/marketing/control-tower-showcase'
import {
  FileText, Shield, ArrowRight, ShieldCheck,
  Scale, Zap, Brain, ListTodo, MessageSquare, ChevronRight,
  CheckCircle2, GitCompare, Sparkles,
  Briefcase, DollarSign, Users, XCircle, Check
} from 'lucide-react'

const FEATURES = [
  {
    icon: Brain,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10 border-blue-500/20',
    title: 'Post-Signature Control Tower',
    desc: 'Instant Portfolio Health scoring (0–100), dollar value under watch, 90-day Renewal Shield, and one-click Executive Markdown Briefs.',
  },
  {
    icon: Shield,
    color: 'text-red-400',
    bg: 'bg-red-500/10 border-red-500/20',
    title: 'Custom Playbook Risk Radar',
    desc: 'Enforce your own company guardrails during AI risk scoring — catch uncapped liability, missing DPAs, and adverse renewal traps.',
  },
  {
    icon: Sparkles,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/20',
    title: 'One-Click Safer Clause Redlines',
    desc: 'Convert high-severity clause exposures into balanced fallback language and polite counterparty negotiation notes in one click.',
  },
  {
    icon: GitCompare,
    color: 'text-violet-400',
    bg: 'bg-violet-500/10 border-violet-500/20',
    title: 'Side-by-Side Deal Comparison',
    desc: 'Benchmark two MSAs, SaaS contracts, or vendor proposals across liability caps, financial terms, and auto-renewal windows.',
  },
  {
    icon: ListTodo,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/20',
    title: 'Assigned Obligations & Webhooks',
    desc: 'Extract deliverables, payments, and notice deadlines; assign teammate owners; and push alert digests to Slack, Teams, or email.',
  },
  {
    icon: MessageSquare,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10 border-cyan-500/20',
    title: 'Citation-Backed Copilot & Search',
    desc: 'Ask natural-language questions across one agreement or your entire vault with page-level and section-level verbatim citations.',
  },
]

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Ingest Executed Contracts',
    desc: 'Drop signed PDFs or DOCX files into your tenant-isolated vault with fast native extraction and OCR fallback.',
    icon: FileText,
  },
  {
    step: '02',
    title: 'Run 3-Engine AI Intelligence',
    desc: 'Automatically extract contract ACV/currency, renewal windows, custom-playbook risks, and post-signature duties.',
    icon: Zap,
  },
  {
    step: '03',
    title: 'Command Every Renewal & Risk',
    desc: 'Compare deal terms side by side, draft safer redlines, assign owners, and deliver webhook renewal digests.',
    icon: Brain,
  },
]

const STATS = [
  { value: '< 60s', label: 'Signed PDF to Control Tower' },
  { value: '0–100', label: 'Portfolio Health & Risk Score' },
  { value: '100%', label: 'Tenant-Isolated Workspaces' },
  { value: 'Global', label: 'USD, EUR, INR & GBP Ready' },
]

const PERSONAS = [
  {
    icon: Scale,
    role: 'Legal & General Counsel',
    color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    headline: 'Review faster using your own playbook',
    points: [
      'Custom risk guardrails applied automatically on upload',
      'Instant safer clause counter-proposals ready to email',
      'Citation-backed answers with exact page numbers',
    ],
  },
  {
    icon: DollarSign,
    role: 'Finance & Procurement',
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    headline: 'Eliminate surprise auto-renewals',
    points: [
      'Track total ACV/TCV and 90-day renewing spend in one view',
      'Compare competing vendor agreements before signing',
      'Configurable renewal notice windows (30 / 60 / 90 days)',
    ],
  },
  {
    icon: Briefcase,
    role: 'RevOps & Operations',
    color: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
    headline: 'Never miss a post-signature duty',
    points: [
      'Assign teammate owners to payment & compliance obligations',
      'Push overdue & renewal alert digests to Slack or Teams',
      'Invite legal, finance, and ops colleagues into one workspace',
    ],
  },
]

const PRICING_TIERS = [
  {
    name: 'Starter',
    price: '$0',
    period: 'forever',
    desc: 'Explore the Control Tower with sample or live contracts.',
    cta: 'Start Free',
    highlight: false,
    features: [
      'Up to 10 contracts in isolated vault',
      'AI Metadata, Risk Scoring & Obligations',
      'Citation-backed Contract Copilot',
      'Hybrid Semantic Portfolio Search',
    ],
  },
  {
    name: 'Growth Control Tower',
    price: '$149',
    period: '/ workspace / mo',
    desc: 'For scaling Finance, Legal Ops, and Procurement teams.',
    cta: 'Start Free Trial',
    highlight: true,
    features: [
      'Unlimited contracts & team invitations',
      'Custom Company AI Risk Playbooks',
      'One-Click Safer Clause Redlines & Deal Compare',
      'Financial Value Tracking & Slack/Webhook Digests',
    ],
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: 'annual',
    desc: 'Dedicated deployment and governance controls.',
    cta: 'Request Access',
    highlight: false,
    features: [
      'Everything in Growth Control Tower',
      'Multi-workspace governance & role controls',
      'GDPR & DPDP compliance support + audit exports',
      'Priority onboarding & dedicated support',
    ],
  },
]

const FAQS = [
  {
    q: 'How is ContractFlo different from a generic AI PDF chat tool?',
    a: 'Generic chat tools answer one question at a time and forget everything. ContractFlo runs a structured post-signature Control Tower: scoring portfolio health 0–100, extracting contract value and auto-renewals, checking deals against your custom playbook, assigning obligations to owners, and sending renewal alert digests.',
  },
  {
    q: 'Are our contracts used to train AI models?',
    a: 'Never. Each organization is isolated at the database, storage, and vector-index layer. Your executed agreements and custom playbooks are never shared across tenants or used to train foundation models.',
  },
  {
    q: 'What document formats and global currencies are supported?',
    a: 'Upload digital or scanned PDFs and Microsoft Word (.docx) files up to 25 MB, with automatic OCR fallback when needed. ContractFlo supports multi-currency financial extraction including USD, EUR, GBP, INR, and more.',
  },
  {
    q: 'How fast can our team get started?',
    a: 'Create a workspace in under a minute, paste your risk playbook rules, invite Finance or Legal teammates by email, and drop your existing PDFs in — no 6-month CLM implementation required.',
  },
]

const TRUST_ITEMS = [
  { icon: ShieldCheck, label: 'Bank-Grade Encryption', desc: 'AES-256 at rest, TLS 1.3 in transit' },
  { icon: Scale, label: 'Strict Multi-Tenant Isolation', desc: 'Organization-scoped storage, databases, playbooks, and vectors' },
  { icon: Users, label: 'Role-Based Team Governance', desc: 'Admin controls for playbooks, team invites, and audit trails' },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 overflow-x-hidden">
      {/* Sticky Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-neutral-950/85 backdrop-blur-xl border-b border-neutral-800/70">
        <div className="max-w-7xl mx-auto px-6 h-15 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center shadow-sm shadow-blue-500/30">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-white">ContractFlo</span>
          </Link>

          <div className="hidden md:flex items-center gap-7 text-sm text-neutral-400">
            <Link href="#features" className="hover:text-white transition-colors">Control Tower</Link>
            <Link href="#solutions" className="hover:text-white transition-colors">Solutions</Link>
            <Link href="#pricing" className="hover:text-white transition-colors">Pricing</Link>
            <Link href="#security" className="hover:text-white transition-colors">Security</Link>
            <Link href="#faq" className="hover:text-white transition-colors">FAQ</Link>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/login">
              <Button variant="ghost" className="text-neutral-300 hover:text-white text-sm h-8 px-3">
                Log In
              </Button>
            </Link>
            <Link href="/signup">
              <Button className="bg-blue-600 hover:bg-blue-500 text-white text-sm h-8 px-4 font-medium shadow-sm shadow-blue-600/25">
                Start Free <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero + Interactive Control Tower Showcase */}
      <section className="pt-32 pb-20 px-6 relative">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#171717_1px,transparent_1px),linear-gradient(to_bottom,#171717_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_65%_at_50%_0%,#000_55%,transparent_100%)]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[720px] h-[340px] bg-blue-600/12 blur-[120px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto relative">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium mb-6">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              Global AI-Native Contract Intelligence &amp; Post-Signature Control Tower
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.08] text-white mb-6">
              Turn signed contracts into{' '}
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-cyan-300 to-violet-400">
                revenue &amp; risk command
              </span>
            </h1>

            <p className="text-base sm:text-lg text-neutral-400 leading-relaxed max-w-2xl mx-auto mb-8">
              ContractFlo extracts financial value, auto-renewal traps, and custom-playbook risks from PDFs and DOCX agreements — then drafts safer redlines and alerts owners before deadlines lock you in.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/signup">
                <Button size="lg" className="h-11 px-6 text-sm bg-white text-black hover:bg-neutral-200 font-semibold w-full sm:w-auto">
                  Launch Control Tower Free <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="h-11 px-6 text-sm border-neutral-700 hover:bg-neutral-900 hover:border-neutral-600 text-neutral-200 w-full sm:w-auto bg-neutral-950/60">
                  Sign In to Workspace
                </Button>
              </Link>
            </div>
            <p className="text-xs text-neutral-500 mt-4">
              No credit card required · Ready in 60 seconds · GDPR &amp; DPDP ready
            </p>
          </div>

          <div className="max-w-5xl mx-auto relative">
            <div className="text-center mb-3">
              <span className="text-[11px] uppercase tracking-widest text-neutral-500 font-medium">
                Interactive Preview — Click Tabs to Explore Real Workflows
              </span>
            </div>
            <div className="relative rounded-2xl p-px bg-gradient-to-b from-neutral-700/80 via-neutral-800 to-neutral-900">
              <ControlTowerShowcase />
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="py-12 border-y border-neutral-800/70 bg-neutral-900/25">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {STATS.map(s => (
              <div key={s.label} className="text-center">
                <p className="text-3xl font-extrabold text-white tracking-tight mb-1">{s.value}</p>
                <p className="text-xs sm:text-sm text-neutral-400">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Old Way vs Control Tower */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">Why Teams Switch</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
              Spreadsheets &amp; shared drives leak money after signature
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-7 space-y-4">
              <div className="flex items-center gap-2 text-red-400 text-xs font-semibold uppercase tracking-wider">
                <XCircle className="w-4 h-4" /> Without a Control Tower
              </div>
              <ul className="space-y-3 text-sm text-neutral-400">
                {[
                  'Auto-renewals lock in silently inside buried PDF clauses',
                  'No visibility into total $ ACV exposed to uncapped liability',
                  'Hours wasted Ctrl+F searching across Drive folders',
                  'Obligations live in forgotten spreadsheets with no owner',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="text-red-500/70 mt-0.5">—</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-gradient-to-b from-blue-950/30 to-neutral-900 border border-blue-500/30 rounded-2xl p-7 space-y-4">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" /> With ContractFlo Control Tower
              </div>
              <ul className="space-y-3 text-sm text-neutral-200">
                {[
                  'Proactive 30/60/90-day Renewal Shield + Slack/webhook digests',
                  'Live Portfolio Health (0–100) + $ ACV tracked across high-risk deals',
                  'Hybrid semantic + clause search with exact page citations',
                  'Assigned duty owners, custom AI playbooks & 1-click safer redlines',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Role-Based Solutions */}
      <section id="solutions" className="py-20 px-6 bg-neutral-900/20 border-y border-neutral-800/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">Built For Every Stakeholder</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
              One workspace for Legal, Finance &amp; Operations
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PERSONAS.map((p) => (
              <div key={p.role} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 space-y-4 hover:border-neutral-700 transition-colors">
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg border text-xs font-medium ${p.color}`}>
                  <p.icon className="w-3.5 h-3.5" />
                  {p.role}
                </div>
                <h3 className="text-lg font-bold text-white">{p.headline}</h3>
                <ul className="space-y-2.5 text-sm text-neutral-400">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">Control Tower Suite</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white mb-4">
              Enterprise depth without the 6-month rollout
            </h2>
            <p className="text-neutral-400 max-w-xl mx-auto text-sm">
              Every module is engineered to transform dense commercial contracts into structured, auditable decisions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(f => (
              <div
                key={f.title}
                className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 hover:border-neutral-700 transition-all hover:bg-neutral-900/80 group"
              >
                <div className={`w-10 h-10 rounded-lg ${f.bg} border flex items-center justify-center mb-4`}>
                  <f.icon className={`w-5 h-5 ${f.color}`} />
                </div>
                <h3 className="font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-neutral-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-6 bg-neutral-900/20 border-t border-neutral-800/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">How It Works</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
              From static PDFs to Control Tower in 3 steps
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            <div className="hidden md:block absolute top-8 left-[calc(16.67%+1rem)] right-[calc(16.67%+1rem)] h-px bg-gradient-to-r from-neutral-800 via-blue-500/30 to-neutral-800" />
            {PIPELINE_STEPS.map((s) => (
              <div key={s.step} className="relative bg-neutral-900 border border-neutral-800 rounded-2xl p-6 hover:border-neutral-700 transition-colors">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-blue-600/15 border border-blue-500/20 flex items-center justify-center">
                    <s.icon className="w-4 h-4 text-blue-400" />
                  </div>
                  <span className="text-xs font-mono text-neutral-500">{s.step}</span>
                </div>
                <h3 className="font-bold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-neutral-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6 border-t border-neutral-800/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">Simple Global Pricing</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white mb-3">
              Start free, scale with your contract portfolio
            </h2>
            <p className="text-sm text-neutral-400">
              Catching one unwanted SaaS auto-renewal pays for years of ContractFlo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-2xl p-7 flex flex-col justify-between border ${
                  tier.highlight
                    ? 'bg-gradient-to-b from-blue-950/35 to-neutral-900 border-blue-500/40 shadow-[0_0_40px_-15px_rgba(37,99,235,0.35)]'
                    : 'bg-neutral-900 border-neutral-800'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-white">{tier.name}</h3>
                    {tier.highlight && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold text-white">{tier.price}</span>
                    <span className="text-xs text-neutral-400">{tier.period}</span>
                  </div>
                  <p className="text-xs text-neutral-400 leading-relaxed">{tier.desc}</p>
                  <ul className="space-y-2.5 pt-3 border-t border-neutral-800/80 text-sm text-neutral-300">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="text-xs sm:text-sm">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link href="/signup" className="block mt-7">
                  <Button
                    className={`w-full h-10 text-sm font-medium ${
                      tier.highlight
                        ? 'bg-blue-600 hover:bg-blue-500 text-white'
                        : 'bg-neutral-950 border border-neutral-700 hover:bg-neutral-800 text-white'
                    }`}
                  >
                    {tier.cta} <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="py-20 px-6 bg-neutral-900/20 border-t border-neutral-800/50">
        <div className="max-w-7xl mx-auto">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-10 md:p-14">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
              <div>
                <p className="text-xs font-semibold text-emerald-400 uppercase tracking-widest mb-3">Enterprise Trust &amp; Security</p>
                <h2 className="text-3xl font-bold text-white mb-4 tracking-tight">
                  Tenant-isolated architecture built for confidential agreements
                </h2>
                <p className="text-neutral-400 text-sm leading-relaxed mb-8">
                  Every organization gets strict tenant boundaries across database rows, encrypted document buckets, vector embeddings, and AI risk playbooks — with zero external model training.
                </p>
                <Link href="/signup">
                  <Button className="bg-white text-black hover:bg-neutral-200 font-medium h-9 px-5 text-sm">
                    Create Isolated Workspace <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
              <div className="space-y-4">
                {TRUST_ITEMS.map(t => (
                  <div key={t.label} className="flex items-start gap-4 p-4 bg-neutral-950 border border-neutral-800 rounded-xl">
                    <div className="w-9 h-9 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                      <t.icon className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-white">{t.label}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">{t.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 px-6 border-t border-neutral-800/50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-3">Questions &amp; Answers</p>
            <h2 className="text-3xl font-bold tracking-tight text-white">Frequently asked questions</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS.map((item) => (
              <div key={item.q} className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 space-y-2">
                <h3 className="text-sm font-semibold text-white">{item.q}</h3>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-6 border-t border-neutral-800/50 bg-gradient-to-b from-neutral-950 to-blue-950/20">
        <div className="max-w-3xl mx-auto text-center">
          <div className="mb-6 flex justify-center">
            <div className="w-14 h-14 bg-blue-600/15 border border-blue-500/30 rounded-2xl flex items-center justify-center">
              <Zap className="w-7 h-7 text-blue-400" />
            </div>
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-4">
            Ready to launch your Post-Signature Control Tower?
          </h2>
          <p className="text-neutral-400 mb-8 text-sm">
            Upload your contracts, configure your company risk playbook, and stay ahead of every renewal and obligation.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg" className="h-11 px-6 text-sm bg-white text-black hover:bg-neutral-200 font-semibold">
                Start Free — No Credit Card <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-11 px-6 text-sm border-neutral-700 hover:bg-neutral-900 text-neutral-200 bg-transparent">
                Sign In
              </Button>
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-5 text-xs text-neutral-500">
            {['No setup fees', 'Cancel anytime', 'GDPR & DPDP ready', 'Zero model training'].map(t => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-800/70 py-10 px-6 bg-neutral-950">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
              <FileText className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-sm text-white">ContractFlo</span>
            <span className="text-neutral-500 text-xs ml-2">© 2026 ContractFlo. Global Post-Signature Control Tower.</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-neutral-400">
            <Link href="#features" className="hover:text-white transition-colors">Control Tower</Link>
            <Link href="#solutions" className="hover:text-white transition-colors">Solutions</Link>
            <Link href="#pricing" className="hover:text-white transition-colors">Pricing</Link>
            <Link href="#security" className="hover:text-white transition-colors">Security</Link>
            <Link href="/login" className="hover:text-white transition-colors">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
