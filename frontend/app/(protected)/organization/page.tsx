'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { fetchAPI } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/components/ui/toast'
import {
  Bell,
  Building2,
  Loader2,
  MailPlus,
  Plus,
  Save,
  Send,
  ShieldAlert,
  Trash2,
  User,
  Users,
} from 'lucide-react'

interface MeResponse {
  user: {
    id: string
    email: string | null
    full_name: string | null
  }
  organization: {
    id: string
    name: string
    slug: string
    role: string
    playbook_rules?: string | null
    alert_email?: string | null
    alert_webhook_url?: string | null
    renewal_alert_days?: number | null
  }
}

interface TeamMember {
  id: string
  user_id: string
  role: string
  email: string | null
  full_name: string | null
  created_at: string
}

interface TeamInvite {
  id: string
  email: string
  role: string
  status: string
  created_at: string
}

const PLAYBOOK_PRESETS = [
  'Require mutual liability cap of at least 12 months fees.',
  'Flag automatic renewals with notice periods exceeding 30 days.',
  'Require GDPR / DPDP compliant data processing & breach notification within 48 hours.',
  'Flag unilateral termination rights or payment terms exceeding Net 45.',
]

export default function OrganizationSettingsPage() {
  const { toast } = useToast()
  const [data, setData] = useState<MeResponse | null>(null)
  const [orgName, setOrgName] = useState('')
  const [playbookRules, setPlaybookRules] = useState('')
  const [alertEmail, setAlertEmail] = useState('')
  const [alertWebhookUrl, setAlertWebhookUrl] = useState('')
  const [renewalAlertDays, setRenewalAlertDays] = useState('30')

  const [members, setMembers] = useState<TeamMember[]>([])
  const [invitations, setInvitations] = useState<TeamInvite[]>([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'member' | 'admin'>('member')

  const [loading, setLoading] = useState(true)
  const [savingOrg, setSavingOrg] = useState(false)
  const [savingPlaybook, setSavingPlaybook] = useState(false)
  const [savingAlerts, setSavingAlerts] = useState(false)
  const [sendingTestDigest, setSendingTestDigest] = useState(false)
  const [inviting, setInviting] = useState(false)

  const loadSettings = useCallback(async () => {
    try {
      const [meRes, teamRes] = await Promise.all([
        fetchAPI('/auth/me') as Promise<MeResponse>,
        fetchAPI('/auth/team') as Promise<{ members: TeamMember[]; invitations: TeamInvite[] }>,
      ])
      setData(meRes)
      setOrgName(meRes.organization?.name || '')
      setPlaybookRules(meRes.organization?.playbook_rules || '')
      setAlertEmail(meRes.organization?.alert_email || meRes.user?.email || '')
      setAlertWebhookUrl(meRes.organization?.alert_webhook_url || '')
      setRenewalAlertDays(String(meRes.organization?.renewal_alert_days || 30))
      setMembers(teamRes?.members || [])
      setInvitations(teamRes?.invitations || [])
    } catch (err) {
      toast('error', 'Failed to load workspace settings', (err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  async function handleSaveOrg(e: React.FormEvent) {
    e.preventDefault()
    if (!orgName.trim()) {
      toast('error', 'Workspace name required')
      return
    }
    setSavingOrg(true)
    try {
      const updated = await fetchAPI('/auth/organization', {
        method: 'PATCH',
        body: JSON.stringify({ name: orgName.trim() }),
      })
      setData((prev) => (prev ? { ...prev, organization: { ...prev.organization, name: updated.name } } : prev))
      toast('success', 'Workspace updated', 'Your workspace name has been saved.')
    } catch (err) {
      toast('error', 'Could not update workspace', (err as Error).message)
    } finally {
      setSavingOrg(false)
    }
  }

  async function handleSavePlaybook(e: React.FormEvent) {
    e.preventDefault()
    setSavingPlaybook(true)
    try {
      await fetchAPI('/auth/organization', {
        method: 'PATCH',
        body: JSON.stringify({ playbook_rules: playbookRules }),
      })
      toast('success', 'AI Risk Playbook saved', 'New contract analyses will check against these rules.')
    } catch (err) {
      toast('error', 'Could not save playbook', (err as Error).message)
    } finally {
      setSavingPlaybook(false)
    }
  }

  async function handleSaveAlerts(e: React.FormEvent) {
    e.preventDefault()
    setSavingAlerts(true)
    try {
      const daysNum = Math.max(1, Math.min(365, parseInt(renewalAlertDays || '30', 10) || 30))
      await fetchAPI('/auth/organization', {
        method: 'PATCH',
        body: JSON.stringify({
          alert_email: alertEmail.trim(),
          alert_webhook_url: alertWebhookUrl.trim(),
          renewal_alert_days: daysNum,
        }),
      })
      toast('success', 'Proactive alert settings saved')
    } catch (err) {
      toast('error', 'Could not save alert settings', (err as Error).message)
    } finally {
      setSavingAlerts(false)
    }
  }

  async function handleTestDigest() {
    setSendingTestDigest(true)
    try {
      const res = await fetchAPI('/api/v1/analytics/alerts/dispatch', { method: 'POST' })
      if (res.delivered_via === 'webhook') {
        toast('success', 'Test digest delivered', `${res.total_alerts} alerts sent to your webhook.`)
      } else {
        toast('info', 'Digest logged', `${res.total_alerts} active alerts compiled. Add a webhook URL for live delivery.`)
      }
    } catch (err) {
      toast('error', 'Webhook delivery failed', (err as Error).message)
    } finally {
      setSendingTestDigest(false)
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    setInviting(true)
    try {
      const created = await fetchAPI('/auth/team/invite', {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      })
      setInvitations((prev) => [created, ...prev])
      setInviteEmail('')
      toast('success', 'Invitation recorded', `${created.email} will auto-join this workspace on sign-in.`)
    } catch (err) {
      toast('error', 'Failed to create invite', (err as Error).message)
    } finally {
      setInviting(false)
    }
  }

  async function handleRevokeInvite(inviteId: string) {
    try {
      await fetchAPI(`/auth/team/invite/${inviteId}`, { method: 'DELETE' })
      setInvitations((prev) => prev.filter((inv) => inv.id !== inviteId))
      toast('info', 'Invitation revoked')
    } catch (err) {
      toast('error', 'Could not revoke invitation', (err as Error).message)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-7 h-7 animate-spin text-neutral-500" />
      </div>
    )
  }

  const isAdmin = data?.organization?.role === 'admin'

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6 bg-neutral-950 min-h-screen text-neutral-50">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-neutral-800 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Workspace Settings</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Manage team access, custom AI risk playbooks, and proactive renewal alerts
          </p>
        </div>
        <Button asChild variant="outline" className="border-neutral-800 bg-neutral-900 text-neutral-200 hover:bg-neutral-800">
          <Link href="/organization/create">
            <Plus className="w-4 h-4 mr-2" /> New Workspace
          </Link>
        </Button>
      </div>

      {/* Top Grid: Profile & Organization */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-neutral-900 border-neutral-800 rounded-xl">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-neutral-200 flex items-center gap-2">
              <User className="w-4 h-4 text-blue-400" />
              Account Profile
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500">
              Your authenticated ContractFlo identity
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <span className="text-xs text-neutral-500 block">Full Name</span>
              <span className="text-neutral-200 font-medium">
                {data?.user?.full_name || data?.user?.email?.split('@')[0] || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-neutral-500 block">Email Address</span>
              <span className="text-neutral-200 font-medium">{data?.user?.email || '—'}</span>
            </div>
            <div>
              <span className="text-xs text-neutral-500 block mb-1">Role in Workspace</span>
              <Badge variant="outline" className="capitalize bg-blue-500/10 text-blue-400 border-blue-500/20 text-xs">
                {data?.organization?.role || 'member'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-neutral-900 border-neutral-800 rounded-xl">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-neutral-200 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-400" />
              Organization Workspace
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500">
              Contracts, risks, playbooks, and vectors are tenant-isolated here
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveOrg} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="orgName" className="text-xs text-neutral-400">Workspace Name</Label>
                <Input
                  id="orgName"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  disabled={!isAdmin || savingOrg}
                  className="bg-neutral-950 border-neutral-800 text-white"
                />
              </div>
              <div className="space-y-1">
                <span className="text-xs text-neutral-500 block">Workspace Slug</span>
                <code className="text-xs text-neutral-400 bg-neutral-950 px-2.5 py-1.5 rounded border border-neutral-800 block">
                  {data?.organization?.slug || '—'}
                </code>
              </div>
              {isAdmin && (
                <Button type="submit" disabled={savingOrg} className="bg-blue-600 hover:bg-blue-500 text-white h-9 text-sm">
                  {savingOrg ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-2" />}
                  Save Name
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Team & Invites */}
      <Card className="bg-neutral-900 border-neutral-800 rounded-xl">
        <CardHeader className="border-b border-neutral-800 pb-4">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-violet-400" />
            Team Members &amp; Invitations
          </CardTitle>
          <CardDescription className="text-xs text-neutral-400">
            Invite legal, finance, or procurement teammates. Invited users join automatically when they sign up or log in.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-5 space-y-5">
          {isAdmin && (
            <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-2.5">
              <Input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@company.com"
                className="flex-1 bg-neutral-950 border-neutral-800 text-sm text-white"
              />
              <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as 'member' | 'admin')}>
                <SelectTrigger className="sm:w-32 bg-neutral-950 border-neutral-800 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" disabled={inviting} className="bg-violet-600 hover:bg-violet-500 text-white">
                {inviting ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <MailPlus className="w-4 h-4 mr-1.5" />}
                Invite Teammate
              </Button>
            </form>
          )}

          <div className="divide-y divide-neutral-800 border border-neutral-800 rounded-lg overflow-hidden bg-neutral-950">
            {members.map((m) => (
              <div key={m.id} className="px-4 py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-neutral-200">{m.full_name || m.email || m.user_id}</p>
                  {m.email && <p className="text-xs text-neutral-500">{m.email}</p>}
                </div>
                <Badge variant="outline" className="capitalize text-xs border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  Active · {m.role}
                </Badge>
              </div>
            ))}
            {invitations.map((inv) => (
              <div key={inv.id} className="px-4 py-3 flex items-center justify-between text-sm bg-neutral-900/40">
                <div>
                  <p className="font-medium text-neutral-300">{inv.email}</p>
                  <p className="text-xs text-amber-400/90">Pending invitation · {inv.role}</p>
                </div>
                {isAdmin && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRevokeInvite(inv.id)}
                    className="text-xs text-neutral-500 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bottom Grid: Custom AI Playbook + Alert Delivery */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-neutral-900 border-neutral-800 rounded-xl">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-orange-400" />
              Custom AI Risk Playbook
            </CardTitle>
            <CardDescription className="text-xs text-neutral-400">
              Company guardrails injected directly into AI Risk Analysis for every uploaded or re-analyzed contract.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSavePlaybook} className="space-y-4">
              <textarea
                rows={5}
                value={playbookRules}
                onChange={(e) => setPlaybookRules(e.target.value)}
                disabled={!isAdmin || savingPlaybook}
                placeholder="e.g., Flag unlimited liability, require mutual indemnification, disallow net-60+ payment terms..."
                className="w-full rounded-lg bg-neutral-950 border border-neutral-800 p-3 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              {isAdmin && (
                <div className="space-y-2">
                  <span className="text-[11px] text-neutral-500 block">Quick-insert company rules:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {PLAYBOOK_PRESETS.map((rule) => (
                      <button
                        key={rule}
                        type="button"
                        onClick={() =>
                          setPlaybookRules((prev) => (prev.trim() ? `${prev.trim()}\n- ${rule}` : `- ${rule}`))
                        }
                        className="text-[11px] px-2.5 py-1 rounded-md bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700 text-left"
                      >
                        + {rule.slice(0, 42)}...
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {isAdmin && (
                <Button type="submit" disabled={savingPlaybook} className="bg-orange-600 hover:bg-orange-500 text-white h-9 text-sm">
                  {savingPlaybook ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-2" />}
                  Save Playbook Rules
                </Button>
              )}
            </form>
          </CardContent>
        </Card>

        <Card className="bg-neutral-900 border-neutral-800 rounded-xl">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400" />
              Proactive Renewal &amp; Alert Delivery
            </CardTitle>
            <CardDescription className="text-xs text-neutral-400">
              Configure lead notice windows and push renewal or overdue obligation digests to Slack, Teams, or Zapier webhooks.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveAlerts} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="alertEmail" className="text-xs text-neutral-400">Primary Owner Email</Label>
                  <Input
                    id="alertEmail"
                    type="email"
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    disabled={!isAdmin || savingAlerts}
                    className="bg-neutral-950 border-neutral-800 text-sm text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="alertDays" className="text-xs text-neutral-400">Renewal Lead Window (days)</Label>
                  <Input
                    id="alertDays"
                    type="number"
                    min={1}
                    max={365}
                    value={renewalAlertDays}
                    onChange={(e) => setRenewalAlertDays(e.target.value)}
                    disabled={!isAdmin || savingAlerts}
                    className="bg-neutral-950 border-neutral-800 text-sm text-white"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="webhookUrl" className="text-xs text-neutral-400">Slack / Webhook URL (optional)</Label>
                <Input
                  id="webhookUrl"
                  type="url"
                  placeholder="https://hooks.slack.com/services/..."
                  value={alertWebhookUrl}
                  onChange={(e) => setAlertWebhookUrl(e.target.value)}
                  disabled={!isAdmin || savingAlerts}
                  className="bg-neutral-950 border-neutral-800 text-sm text-white"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {isAdmin && (
                  <Button type="submit" disabled={savingAlerts} className="bg-blue-600 hover:bg-blue-500 text-white h-9 text-sm">
                    {savingAlerts ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-2" />}
                    Save Alert Config
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestDigest}
                  disabled={sendingTestDigest}
                  className="border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 h-9 text-sm"
                >
                  {sendingTestDigest ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Send className="w-3.5 h-3.5 mr-2" />}
                  Send Digest Now
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
