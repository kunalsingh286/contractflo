'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { formatDistanceToNow } from 'date-fns'
import { fetchAPI } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { ObligationTrackerCard, type DashboardObligation } from '@/components/dashboard/obligation-tracker-card'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  Check,
  Copy,
  Download,
  FileText,
  GitCompare,
  ListTodo,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

interface ActivityEvent {
  id: string
  action: string
  resource_type?: string | null
  resource_id?: string | null
  metadata?: {
    title?: string
    risk_score?: number
    risk_level?: string
    from_status?: string
    to_status?: string
    version_number?: number
  } | null
  created_at: string
}

interface RenewalItem {
  contract_id: string
  title: string
  contract_type: string
  counterparty: string
  renewal_date: string
  days_remaining: number
  risk_level: string
  contract_value?: number | null
  currency?: string | null
  auto_renew?: boolean
}

interface AlertItem {
  id: string
  severity: string
  category: string
  title: string
  subtitle: string
  contract_id?: string | null
  due_date?: string | null
  owner_email?: string | null
}

interface AlertDigest {
  renewal_alert_days: number
  alert_email?: string | null
  webhook_configured: boolean
  total_alerts: number
  alerts: AlertItem[]
  digest_markdown: string
}

interface AnalyticsDashboardSchema {
  total_contracts: number
  analyzed_contracts: number
  active_contracts_count?: number
  in_review_count?: number
  average_risk_score: number | null
  portfolio_health_score: number
  expired_contracts: number
  total_portfolio_value: number
  primary_currency: string
  renewing_value_90d: number
  high_risk_value: number
  expired_contracts_list: RenewalItem[]
  contracts_by_type: { contract_type: string; count: number }[]
  risk_distribution: { high: number; medium: number; low: number; critical: number }
  lifecycle_distribution: { status: string; count: number; total_value?: number }[]
  upcoming_renewals: RenewalItem[]
  open_obligations: { total: number; overdue: number; due_soon: number }
  high_risk_contracts: {
    contract_id: string
    title: string
    contract_type: string
    counterparty: string
    risk_score: number
    risk_level: string
    high_risk_count?: number
    missing_clauses_count?: number
    top_risk_title?: string | null
    contract_value?: number | null
    currency?: string | null
  }[]
  recent_activity: ActivityEvent[]
}

const RISK_COLORS = {
  critical: '#dc2626',
  high: '#ea580c',
  medium: '#ca8a04',
  low: '#16a34a',
  muted: '#262626',
}

const LIFECYCLE_BAR_COLORS: Record<string, string> = {
  Executed: 'bg-emerald-500',
  Approved: 'bg-blue-500',
  Review: 'bg-amber-500',
  Draft: 'bg-neutral-500',
  Expired: 'bg-red-500',
}

function formatMoney(amount: number | null | undefined, currency = 'USD') {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return null
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 0,
      notation: amount >= 1_000_000 ? 'compact' : 'standard',
    }).format(amount)
  } catch {
    return `${currency || 'USD'} ${Math.round(amount).toLocaleString()}`
  }
}

function formatActionLabel(action: string) {
  return action
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export default function DashboardPage() {
  const router = useRouter()
  const { toast } = useToast()

  const [data, setData] = useState<AnalyticsDashboardSchema | null>(null)
  const [obligations, setObligations] = useState<DashboardObligation[]>([])
  const [alerts, setAlerts] = useState<AlertDigest | null>(null)
  const [showAlerts, setShowAlerts] = useState(false)
  const [dispatchingAlerts, setDispatchingAlerts] = useState(false)
  const [copiedDigest, setCopiedDigest] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')
  const [renewalTab, setRenewalTab] = useState<'upcoming' | 'expired'>('upcoming')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboard = async () => {
    setLoading(true)
    setError(null)
    try {
      const [overviewRes, obligationsRes, alertsRes] = await Promise.allSettled([
        fetchAPI('/api/v1/analytics/overview'),
        fetchAPI('/contracts/all/obligations'),
        fetchAPI('/api/v1/analytics/alerts'),
      ])
      if (overviewRes.status === 'rejected') {
        throw overviewRes.reason
      }
      const overview: AnalyticsDashboardSchema = overviewRes.value
      setData(overview)
      if (overview.upcoming_renewals.length === 0 && (overview.expired_contracts_list?.length || 0) > 0) {
        setRenewalTab('expired')
      }
      if (obligationsRes.status === 'fulfilled' && Array.isArray(obligationsRes.value)) {
        setObligations(obligationsRes.value)
      }
      if (alertsRes.status === 'fulfilled' && alertsRes.value) {
        setAlerts(alertsRes.value)
      }
    } catch (err: unknown) {
      const e = err as Error
      setError(e.message || 'Failed to load Control Tower')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  async function toggleObligationStatus(id: string, nextStatus: 'completed' | 'open') {
    try {
      await fetchAPI(`/contracts/obligations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      })
      setObligations((prev) => prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o)))
      setData((prev) =>
        prev
          ? {
            ...prev,
            open_obligations: {
              ...prev.open_obligations,
              total: Math.max(0, prev.open_obligations.total + (nextStatus === 'open' ? 1 : -1)),
            },
          }
          : prev
      )
      toast('success', nextStatus === 'completed' ? 'Obligation marked complete' : 'Obligation reopened')
    } catch {
      toast('error', 'Failed to update obligation')
    }
  }

  async function assignObligationOwner(id: string, ownerEmail: string | null) {
    try {
      await fetchAPI(`/contracts/obligations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ owner_email: ownerEmail || '' }),
      })
      setObligations((prev) => prev.map((o) => (o.id === id ? { ...o, owner_email: ownerEmail } : o)))
      toast('success', ownerEmail ? `Assigned to ${ownerEmail}` : 'Owner cleared')
    } catch {
      toast('error', 'Failed to assign owner')
    }
  }

  async function handleDispatchAlerts() {
    setDispatchingAlerts(true)
    try {
      const res = await fetchAPI('/api/v1/analytics/alerts/dispatch', { method: 'POST' })
      if (res.delivered_via === 'webhook') {
        toast('success', 'Alert digest delivered', `${res.total_alerts} alerts pushed to your webhook.`)
      } else {
        toast('info', 'Digest logged', 'Configure a Slack/Teams webhook in Settings for external delivery.')
      }
    } catch (err) {
      toast('error', 'Alert delivery failed', (err as Error).message)
    } finally {
      setDispatchingAlerts(false)
    }
  }

  async function handleCopyDigest() {
    if (!alerts?.digest_markdown) return
    await navigator.clipboard.writeText(alerts.digest_markdown)
    setCopiedDigest(true)
    toast('success', 'Alert digest copied to clipboard')
    setTimeout(() => setCopiedDigest(false), 2000)
  }

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!quickQuery.trim()) return
    router.push(`/search?q=${encodeURIComponent(quickQuery.trim())}`)
  }

  function handleExportExecutiveBrief() {
    if (!data) return
    const lines = [
      `# ContractFlo Control Tower — Executive Portfolio Brief`,
      `Generated: ${new Date().toISOString()}`,
      ``,
      `## Portfolio Snapshot`,
      `- **Portfolio Health Score:** ${data.portfolio_health_score}/100`,
      `- **Contracts Under Watch:** ${data.total_contracts} (${data.analyzed_contracts} AI-analyzed)`,
      `- **Portfolio Value Tracked:** ${formatMoney(data.total_portfolio_value, data.primary_currency) || 'Not quantified'}`,
      `- **90-Day Renewal Value:** ${formatMoney(data.renewing_value_90d, data.primary_currency) || 'N/A'}`,
      `- **High / Critical Risk Contracts:** ${data.risk_distribution.high + data.risk_distribution.critical} (${formatMoney(data.high_risk_value, data.primary_currency) || 'N/A'} exposed)`,
      `- **Open Obligations:** ${data.open_obligations.total} (${data.open_obligations.overdue} overdue, ${data.open_obligations.due_soon} due in 30d)`,
      ``,
      `## Priority Risk Watchlist`,
      ...(data.high_risk_contracts.length
        ? data.high_risk_contracts.map(
          (c) =>
            `- **${c.title}** (${c.risk_level} · ${c.risk_score}/100)${c.top_risk_title ? ` — Top issue: ${c.top_risk_title}` : ''}`
        )
        : ['- None']),
      ``,
      `## Renewals & Expirations`,
      ...(data.upcoming_renewals.length
        ? data.upcoming_renewals.map((r) => `- **${r.title}** — ${r.days_remaining} days left (${r.renewal_date})`)
        : ['- No upcoming renewals within 90 days']),
    ]

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `contractflo-executive-brief-${new Date().toISOString().slice(0, 10)}.md`
    a.click()
    URL.revokeObjectURL(url)
    toast('success', 'Executive brief downloaded')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-neutral-500" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Failed to load Control Tower</h3>
            <p className="text-sm mt-1">{error}</p>
          </div>
          <Button
            onClick={loadDashboard}
            variant="outline"
            className="border-red-500/20 hover:bg-red-500/20 bg-transparent"
          >
            <RefreshCw className="w-4 h-4 mr-2" /> Retry
          </Button>
        </div>
      </div>
    )
  }

  if (!data) return null

  if (data.total_contracts === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[75vh] p-8">
        <div className="max-w-md w-full text-center space-y-6 bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
          <div className="w-16 h-16 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8 text-blue-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white mb-2">
              Activate Your Control Tower
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Your contract vault is empty. Upload your first NDA, MSA, or vendor agreement to automatically score risk, quantify exposure, track renewals, and unlock citation-backed AI Q&amp;A.
            </p>
          </div>
          <Button size="lg" className="w-full bg-blue-600 hover:bg-blue-500 text-white h-11 rounded-lg font-medium" asChild>
            <Link href="/contracts/upload">
              <Plus className="w-5 h-5 mr-2" /> Upload First Contract
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const riskData = [
    { name: 'Critical', value: data.risk_distribution.critical, color: RISK_COLORS.critical },
    { name: 'High', value: data.risk_distribution.high, color: RISK_COLORS.high },
    { name: 'Medium', value: data.risk_distribution.medium, color: RISK_COLORS.medium },
    { name: 'Low', value: data.risk_distribution.low, color: RISK_COLORS.low },
  ].filter((d) => d.value > 0)

  if (riskData.length === 0) {
    riskData.push({ name: 'Unassessed', value: 1, color: RISK_COLORS.muted })
  }

  const typeData = [...data.contracts_by_type].sort((a, b) => b.count - a.count)
  const lifecycleData = [...data.lifecycle_distribution]

  const healthScore = data.portfolio_health_score
  const healthColor =
    healthScore >= 75 ? 'text-emerald-400' : healthScore >= 50 ? 'text-amber-400' : 'text-red-400'
  const healthBarColor =
    healthScore >= 75 ? 'bg-emerald-500' : healthScore >= 50 ? 'bg-amber-500' : 'bg-red-500'
  const healthLabel =
    healthScore >= 75 ? 'Healthy Posture' : healthScore >= 50 ? 'Moderate Exposure' : 'Elevated Exposure'

  const urgentRenewals = data.upcoming_renewals.filter((r) => r.days_remaining <= 30).length
  const expiredItems = data.expired_contracts_list || []
  const portfolioValueFmt = formatMoney(data.total_portfolio_value, data.primary_currency)
  const renewingValueFmt = formatMoney(data.renewing_value_90d, data.primary_currency)
  const highRiskValueFmt = formatMoney(data.high_risk_value, data.primary_currency)

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto font-sans text-neutral-50 bg-neutral-950 min-h-screen">
      {/* Control Tower Command Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-neutral-800 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">Control Tower</h1>
            <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-[11px]">
              <Sparkles className="w-3 h-3 mr-1" /> Post-Signature Intelligence
            </Badge>
          </div>
          <p className="text-sm text-neutral-400 mt-1">
            30-second portfolio triage across health score, financial exposure, renewals, and obligations.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <form onSubmit={handleQuickSearch} className="relative sm:w-64">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder='Ask AI: "unlimited liability"...'
              className="pl-9 h-9 bg-neutral-900 border-neutral-800 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
          </form>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAlerts((v) => !v)}
              className={`h-9 border-neutral-800 ${showAlerts
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                : 'bg-neutral-900 text-neutral-300 hover:text-white hover:bg-neutral-800'
                }`}
            >
              <Bell className="w-3.5 h-3.5 mr-1.5" />
              Alerts
              {(alerts?.total_alerts || 0) > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-500/20 text-red-400">
                  {alerts?.total_alerts}
                </span>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportExecutiveBrief}
              className="border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white hover:bg-neutral-800 h-9"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> Brief
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={loadDashboard}
              className="border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white hover:bg-neutral-800 h-9"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            <Button size="sm" asChild className="bg-blue-600 hover:bg-blue-500 text-white font-medium h-9">
              <Link href="/contracts/upload">
                <Plus className="w-4 h-4 mr-1.5" /> Upload
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Expandable Proactive Alert Center */}
      {showAlerts && alerts && (
        <Card className="bg-neutral-900 border-amber-500/30 rounded-xl shadow-sm">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-4">
            <div>
              <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-400" />
                Proactive Alert Digest ({alerts.renewal_alert_days}-Day Shield &amp; Overdue Duties)
              </CardTitle>
              <CardDescription className="text-xs text-neutral-400 mt-1">
                {alerts.webhook_configured
                  ? 'Webhook configured in Workspace Settings — dispatch alerts directly to Slack/Teams.'
                  : 'Copy digest or configure an incoming webhook in Settings → Proactive Alerts.'}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={handleCopyDigest} className="h-8 text-xs border-neutral-700 bg-neutral-950">
                {copiedDigest ? <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                Copy Digest
              </Button>
              <Button
                size="sm"
                onClick={handleDispatchAlerts}
                disabled={dispatchingAlerts}
                className="h-8 text-xs bg-amber-600 hover:bg-amber-500 text-white"
              >
                {dispatchingAlerts ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Send className="w-3.5 h-3.5 mr-1" />}
                Send Digest
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowAlerts(false)} className="h-8 px-2 text-neutral-500">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {alerts.alerts.length === 0 ? (
              <div className="p-6 text-center text-sm text-neutral-400">
                No urgent renewals, expirations, or overdue obligations within your {alerts.renewal_alert_days}-day window.
              </div>
            ) : (
              <div className="divide-y divide-neutral-800 max-h-72 overflow-y-auto">
                {alerts.alerts.map((al) => (
                  <div key={al.id} className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-neutral-800/40">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[10px] uppercase ${al.severity === 'critical'
                            ? 'bg-red-500/10 text-red-400 border-red-500/25'
                            : al.severity === 'high'
                              ? 'bg-orange-500/10 text-orange-400 border-orange-500/25'
                              : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25'
                            }`}
                        >
                          {al.severity}
                        </Badge>
                        <span className="text-sm font-medium text-neutral-200 truncate">{al.title}</span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5 truncate">
                        {al.subtitle}
                        {al.owner_email ? ` · Owner: ${al.owner_email}` : ''}
                      </p>
                    </div>
                    {al.contract_id && (
                      <Link href={`/contracts/${al.contract_id}`} className="text-xs text-blue-400 hover:text-blue-300 shrink-0">
                        Inspect →
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 5-Card Interactive Pulse Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="bg-neutral-900 border-neutral-800 rounded-xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
              Portfolio Health
            </CardTitle>
            <ShieldCheck className={`w-4 h-4 ${healthColor}`} />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline gap-1.5">
              <span className={`text-3xl font-bold tracking-tight ${healthColor}`}>{healthScore}</span>
              <span className="text-xs text-neutral-500">/ 100</span>
            </div>
            <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
              <div className={`h-full ${healthBarColor} rounded-full`} style={{ width: `${healthScore}%` }} />
            </div>
            <p className="text-[11px] text-neutral-400">
              {healthLabel} · {data.expired_contracts} expired
            </p>
          </CardContent>
        </Card>

        <Link href="/contracts" className="block group">
          <Card className="bg-neutral-900 border-neutral-800 group-hover:border-neutral-700 rounded-xl h-full transition-colors">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                Vault &amp; Value
              </CardTitle>
              <FileText className="w-4 h-4 text-neutral-400 group-hover:text-white transition-colors" />
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-3xl font-bold tracking-tight text-white">{data.total_contracts}</div>
              <p className="text-xs text-neutral-400">
                {data.total_portfolio_value > 0 && portfolioValueFmt
                  ? `${portfolioValueFmt} · ${data.active_contracts_count ?? 0} active`
                  : `${data.active_contracts_count ?? data.analyzed_contracts} active · ${data.in_review_count ?? 0} in review`}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/risks" className="block group">
          <Card className="bg-neutral-900 border-neutral-800 group-hover:border-neutral-700 rounded-xl h-full transition-colors">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                High / Critical Risk
              </CardTitle>
              <AlertTriangle className="w-4 h-4 text-orange-400" />
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-3xl font-bold tracking-tight text-white">
                {data.risk_distribution.high + data.risk_distribution.critical}
              </div>
              <p className="text-xs text-neutral-400">
                {data.high_risk_value > 0 && highRiskValueFmt
                  ? `${highRiskValueFmt} exposed`
                  : data.average_risk_score !== null
                    ? `Avg risk ${data.average_risk_score}/100`
                    : 'Awaiting risk scoring'}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Card className="bg-neutral-900 border-neutral-800 rounded-xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
              90-Day Renewals
            </CardTitle>
            <CalendarClock className="w-4 h-4 text-amber-400" />
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-3xl font-bold tracking-tight text-white">{data.upcoming_renewals.length}</div>
            <p className="text-xs text-neutral-400">
              {data.renewing_value_90d > 0 && renewingValueFmt
                ? `${renewingValueFmt} renewing`
                : urgentRenewals > 0
                  ? `${urgentRenewals} due within 30d`
                  : data.expired_contracts > 0
                    ? `${data.expired_contracts} expired`
                    : 'No urgent expirations'}
            </p>
          </CardContent>
        </Card>

        <Link href="/obligations" className="block group">
          <Card className="bg-neutral-900 border-neutral-800 group-hover:border-neutral-700 rounded-xl h-full transition-colors">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                Open Obligations
              </CardTitle>
              <ListTodo className="w-4 h-4 text-blue-400" />
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-3xl font-bold tracking-tight text-white">{data.open_obligations.total}</div>
              <p className="text-xs text-neutral-400">
                {data.open_obligations.overdue > 0
                  ? `${data.open_obligations.overdue} overdue`
                  : `${data.open_obligations.due_soon} due in 30d`}
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* 3-Column Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="bg-neutral-900 border-neutral-800 rounded-xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-neutral-200">Risk Posture</CardTitle>
            <Link href="/risks" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
              Radar <ArrowRight className="w-3 h-3" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="h-[220px] w-full flex items-center justify-between">
              <div className="w-[52%] h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskData}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={74}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="none"
                    >
                      {riskData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#171717',
                        borderColor: '#262626',
                        color: '#f5f5f5',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#f5f5f5' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-[45%] flex flex-col gap-2.5 justify-center">
                {riskData.map((d) => (
                  <div key={d.name} className="flex items-center gap-2.5 text-xs text-neutral-300">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="flex-1 truncate">{d.name}</span>
                    <span className="font-semibold text-white">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-neutral-900 border-neutral-800 rounded-xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-neutral-200">Portfolio Mix</CardTitle>
            <Link href="/contracts" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
              Vault <ArrowRight className="w-3 h-3" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeData} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="contract_type"
                    type="category"
                    width={96}
                    tick={{ fill: '#a3a3a3', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#262626' }}
                    contentStyle={{
                      backgroundColor: '#171717',
                      borderColor: '#262626',
                      color: '#f5f5f5',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} fill="#3b82f6" barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-neutral-900 border-neutral-800 rounded-xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-sm font-medium text-neutral-200">Lifecycle Pipeline</CardTitle>
              <CardDescription className="text-xs text-neutral-500">
                Click any stage to filter Vault
              </CardDescription>
            </div>
            <Link href="/contracts" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
              Stage Triage <ArrowRight className="w-3 h-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-1.5 pt-1">
            {lifecycleData.map((item) => {
              const pct = Math.round((item.count / Math.max(data.total_contracts, 1)) * 100)
              const barCls = LIFECYCLE_BAR_COLORS[item.status] || 'bg-blue-500'
              const stageVal = (item.total_value || 0) > 0 ? formatMoney(item.total_value, data.primary_currency) : null
              return (
                <Link
                  key={item.status}
                  href={`/contracts?status=${encodeURIComponent(item.status)}`}
                  className="block rounded-lg px-2.5 py-2 -mx-2 hover:bg-neutral-800/60 transition-colors group"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-neutral-200 font-medium group-hover:text-white flex items-center gap-1.5">
                      {item.status}
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-blue-400 transition-opacity" />
                    </span>
                    <span className="text-neutral-400">
                      {stageVal ? <span className="text-neutral-300 font-medium mr-1.5">{stageVal} ·</span> : null}
                      {item.count} <span className="text-neutral-600">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                    <div className={`h-full ${barCls} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </Link>
              )
            })}
          </CardContent>
        </Card>
      </div>

      {/* Action Command Grid: Priority Risks + Renewal Shield */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-neutral-900 border-neutral-800 rounded-xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b border-neutral-800 pb-4">
            <div>
              <CardTitle className="text-sm font-semibold text-white">Priority Risk Watchlist</CardTitle>
              <CardDescription className="text-xs text-neutral-500 mt-1">
                High/critical exposure contracts with top clause issues.
              </CardDescription>
            </div>
            <Link href="/risks" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
              Open Risk Radar <ArrowRight className="w-3 h-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {data.high_risk_contracts.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-500">
                No high-risk contracts flagged.
              </div>
            ) : (
              <div className="divide-y divide-neutral-800">
                {data.high_risk_contracts.slice(0, 5).map((c) => {
                  const valFmt = formatMoney(c.contract_value, c.currency || 'USD')
                  return (
                    <Link
                      href={`/contracts/${c.contract_id}`}
                      key={c.contract_id}
                      className="flex items-center justify-between p-4 hover:bg-neutral-800/50 transition-colors group"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="font-medium text-sm text-neutral-200 group-hover:text-white truncate">
                          {c.title}
                        </p>
                        <p className="text-xs text-neutral-500 mt-1 truncate">
                          {c.contract_type} · {c.counterparty || 'No counterparty'}
                          {valFmt ? ` · ${valFmt}` : ''}
                          {(c.high_risk_count || 0) > 0 ? ` · ${c.high_risk_count} high` : ''}
                        </p>
                        {c.top_risk_title && (
                          <p className="text-[11px] text-orange-400/90 mt-1 truncate">
                            Top issue: {c.top_risk_title}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <Badge
                          variant="outline"
                          className={`text-xs ${c.risk_level === 'Critical'
                            ? 'text-red-400 border-red-500/25 bg-red-500/10'
                            : 'text-orange-400 border-orange-500/25 bg-orange-500/10'
                            }`}
                        >
                          {c.risk_score}/100 · {c.risk_level}
                        </Badge>
                        <ArrowRight className="w-4 h-4 text-neutral-600 group-hover:text-neutral-300" />
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-neutral-900 border-neutral-800 rounded-xl shadow-sm">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-4">
            <div>
              <CardTitle className="text-sm font-semibold text-white">Renewal &amp; Expiration Shield</CardTitle>
              <CardDescription className="text-xs text-neutral-500 mt-1">
                Agreements renewing soon or already expired requiring action.
              </CardDescription>
            </div>
            <div className="inline-flex rounded-lg bg-neutral-950 border border-neutral-800 p-0.5 text-[11px] shrink-0">
              <button
                type="button"
                onClick={() => setRenewalTab('upcoming')}
                className={`px-2.5 py-1 rounded ${renewalTab === 'upcoming' ? 'bg-blue-600/20 text-blue-300 font-medium' : 'text-neutral-400'
                  }`}
              >
                Upcoming ({data.upcoming_renewals.length})
              </button>
              <button
                type="button"
                onClick={() => setRenewalTab('expired')}
                className={`px-2.5 py-1 rounded ${renewalTab === 'expired' ? 'bg-red-500/20 text-red-300 font-medium' : 'text-neutral-400'
                  }`}
              >
                Expired ({expiredItems.length})
              </button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {(renewalTab === 'upcoming' ? data.upcoming_renewals : expiredItems).length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-500">
                {renewalTab === 'upcoming'
                  ? 'No contracts expiring or renewing within 90 days.'
                  : 'No expired contracts detected.'}
              </div>
            ) : (
              <div className="divide-y divide-neutral-800">
                {(renewalTab === 'upcoming' ? data.upcoming_renewals : expiredItems).slice(0, 5).map((c) => {
                  const valFmt = formatMoney(c.contract_value, c.currency || 'USD')
                  return (
                    <Link
                      href={`/contracts/${c.contract_id}`}
                      key={c.contract_id}
                      className="flex items-center justify-between p-4 hover:bg-neutral-800/50 transition-colors group"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm text-neutral-200 group-hover:text-white truncate">
                            {c.title}
                          </p>
                          {c.auto_renew && (
                            <Badge variant="outline" className="text-[10px] border-amber-500/30 bg-amber-500/10 text-amber-300 shrink-0">
                              Auto-Renew
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-neutral-500 mt-1 truncate">
                          {c.contract_type} {c.counterparty ? `· ${c.counterparty}` : ''}
                          {valFmt ? ` · ${valFmt}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <p
                            className={`text-sm font-semibold ${c.days_remaining < 0
                              ? 'text-red-400'
                              : c.days_remaining <= 30
                                ? 'text-orange-400'
                                : 'text-neutral-200'
                              }`}
                          >
                            {c.days_remaining < 0
                              ? `${Math.abs(c.days_remaining)}d overdue`
                              : `${c.days_remaining}d left`}
                          </p>
                          <p className="text-[11px] text-neutral-500">{c.renewal_date}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-neutral-600 group-hover:text-neutral-300" />
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Post-Signature Obligation Tracker */}
      <ObligationTrackerCard
        obligations={obligations}
        onToggleStatus={toggleObligationStatus}
        onAssignOwner={assignObligationOwner}
      />

      {/* Compact Deal Comparison Launcher (Dedicated Workspace at /compare) */}
      <Card className="bg-neutral-900 border-neutral-800 rounded-xl shadow-sm">
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center shrink-0">
              <GitCompare className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Deal &amp; Contract Comparison Studio</h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Benchmark risk scores, liability caps, and payment terms side by side across any two contracts.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 shrink-0">
            <Link href="/compare">
              Compare Deals <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Control Tower Activity Pulse */}
      {data.recent_activity?.length > 0 && (
        <Card className="bg-neutral-900 border-neutral-800 rounded-xl shadow-sm">
          <CardHeader className="border-b border-neutral-800 pb-3">
            <CardTitle className="text-sm font-medium text-neutral-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              Recent Workspace Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-neutral-800 p-0">
            {data.recent_activity.map((ev) => {
              const content = (
                <div className="flex items-center justify-between px-5 py-3 text-xs hover:bg-neutral-800/30 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                    <span className="font-medium text-neutral-200">{formatActionLabel(ev.action)}</span>
                    {ev.metadata?.title && (
                      <span className="text-neutral-400 truncate">· {ev.metadata.title}</span>
                    )}
                    {typeof ev.metadata?.risk_score === 'number' && (
                      <Badge variant="outline" className="text-[10px] border-neutral-700 text-neutral-300">
                        Risk {ev.metadata.risk_score}/100
                      </Badge>
                    )}
                    {ev.metadata?.from_status && ev.metadata?.to_status && (
                      <Badge variant="outline" className="text-[10px] border-blue-500/30 text-blue-300">
                        {ev.metadata.from_status} → {ev.metadata.to_status}
                      </Badge>
                    )}
                    {typeof ev.metadata?.version_number === 'number' && (
                      <Badge variant="outline" className="text-[10px] border-violet-500/30 text-violet-300">
                        v{ev.metadata.version_number}
                      </Badge>
                    )}
                  </div>
                  <span className="text-neutral-500 shrink-0 ml-4">
                    {formatDistanceToNow(new Date(ev.created_at), { addSuffix: true })}
                  </span>
                </div>
              )
              return ev.resource_id && ev.action !== 'CONTRACT_DELETED' ? (
                <Link key={ev.id} href={`/contracts/${ev.resource_id}`} className="block">
                  {content}
                </Link>
              ) : (
                <div key={ev.id}>{content}</div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
