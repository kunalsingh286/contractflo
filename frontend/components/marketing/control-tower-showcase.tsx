'use client'

import { useState } from 'react'
import {
  AlertTriangle,
  Bell,
  Check,
  GitCompare,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

type ShowcaseTab = 'tower' | 'redline' | 'compare'

export function ControlTowerShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('tower')

  return (
    <div className="w-full rounded-2xl bg-neutral-950 border border-neutral-800/90 overflow-hidden shadow-[0_24px_80px_-20px_rgba(37,99,235,0.28)] text-left">
      {/* Window Chrome + Interactive Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-neutral-800 bg-neutral-900/70">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
          </div>
          <span className="ml-2 text-[11px] text-neutral-500 font-mono">
            app.contractflo.io/{activeTab === 'tower' ? 'dashboard' : activeTab === 'redline' ? 'contracts/msa-2026' : 'compare'}
          </span>
        </div>

        <div className="inline-flex items-center rounded-lg bg-neutral-950 border border-neutral-800 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setActiveTab('tower')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
              activeTab === 'tower' ? 'bg-blue-600/20 text-blue-300 font-medium' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <LayoutDashboard className="w-3 h-3" /> Control Tower
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('redline')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
              activeTab === 'redline' ? 'bg-emerald-600/20 text-emerald-300 font-medium' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Sparkles className="w-3 h-3" /> Safer Redlines
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
              activeTab === 'compare' ? 'bg-violet-600/20 text-violet-300 font-medium' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <GitCompare className="w-3 h-3" /> Deal Compare
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'tower' && (
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Portfolio Health', value: '86/100', sub: 'Healthy posture', color: 'text-emerald-400' },
              { label: 'Value Under Watch', value: '$1.84M', sub: '28 executed deals', color: 'text-white' },
              { label: '90-Day Renewals', value: '4', sub: '$340K auto-renewing', color: 'text-amber-400' },
              { label: 'Assigned Duties', value: '14', sub: '2 due in 7 days', color: 'text-blue-400' },
            ].map((k) => (
              <div key={k.label} className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-3">
                <p className="text-[10px] text-neutral-500 uppercase tracking-wider mb-1">{k.label}</p>
                <p className={`text-xl font-bold tracking-tight ${k.color}`}>{k.value}</p>
                <p className="text-[10px] text-neutral-400 mt-0.5">{k.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-neutral-800 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="w-3 h-3 text-orange-400" /> Priority Risk Watchlist
                </span>
                <span className="text-[10px] text-blue-400">Playbook Active</span>
              </div>
              {[
                { name: 'Acme Cloud MSA', issue: 'Uncapped Indemnification · $240K', score: 84, badge: 'High · 84', cls: 'text-orange-400 bg-orange-500/10 border-orange-500/20' },
                { name: 'Nordic Data Processor DPA', issue: 'Unilateral IP & Audit Clause · $110K', score: 91, badge: 'Critical · 91', cls: 'text-red-400 bg-red-500/10 border-red-500/20' },
              ].map((row) => (
                <div key={row.name} className="flex items-center justify-between px-3.5 py-2.5 border-b border-neutral-800/60 last:border-0">
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-medium text-neutral-200 truncate">{row.name}</p>
                    <p className="text-[10px] text-neutral-500 truncate mt-0.5">{row.issue}</p>
                  </div>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${row.cls}`}>
                    {row.badge}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-neutral-800 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Bell className="w-3 h-3 text-amber-400" /> Renewal &amp; Duty Shield
                </span>
                <span className="text-[10px] text-emerald-400">Slack Digest Ready</span>
              </div>
              {[
                { name: 'Enterprise CRM Renewal', meta: 'Auto-Renew · $180K · Owner: finance@', due: '18d left', dueCls: 'text-orange-400' },
                { name: 'Quarterly SOC 2 Evidence', meta: 'Compliance Duty · Legal Ops', due: 'Overdue 2d', dueCls: 'text-red-400' },
              ].map((row) => (
                <div key={row.name} className="flex items-center justify-between px-3.5 py-2.5 border-b border-neutral-800/60 last:border-0">
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-medium text-neutral-200 truncate">{row.name}</p>
                    <p className="text-[10px] text-neutral-500 truncate mt-0.5">{row.meta}</p>
                  </div>
                  <span className={`text-[11px] font-semibold shrink-0 ${row.dueCls}`}>{row.due}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'redline' && (
        <div className="p-5 space-y-3.5">
          <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-red-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Flagged Clause · Section 9.2 (Playbook Violation)
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/15 text-red-300 border border-red-500/25">
                High Risk · Liability
              </span>
            </div>
            <p className="text-xs text-neutral-300 italic">
              &quot;Customer shall indemnify and hold Vendor harmless without monetary limitation for any indirect, incidental, or consequential claims.&quot;
            </p>
          </div>

          <div className="bg-emerald-500/5 border border-emerald-500/25 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> AI Safer Replacement Clause
              </span>
              <span className="text-[10px] text-emerald-300 flex items-center gap-1">
                <Check className="w-3 h-3" /> Ready to copy
              </span>
            </div>
            <p className="text-xs text-neutral-200 leading-relaxed">
              &quot;Neither party shall be liable for indirect or consequential damages, and each party&apos;s aggregate indemnification and contract liability shall be mutually capped at fees paid in the preceding twelve (12) months.&quot;
            </p>
            <p className="text-[11px] text-neutral-400 pt-1 border-t border-emerald-500/15">
              <strong className="text-neutral-300">Negotiation Note:</strong> Aligned with company playbook — caps exposure at 12 months ACV while maintaining mutual IP/confidentiality protection.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'compare' && (
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between bg-emerald-500/5 border border-emerald-500/20 rounded-xl px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-medium text-neutral-200">
                Deal A is <strong className="text-emerald-400">28 points lower risk</strong> with balanced liability &amp; Net 30 terms
              </span>
            </div>
            <span className="text-[10px] text-neutral-400 hidden sm:inline">5 Dimensions Analyzed</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            {[
              {
                dim: 'Liability Cap',
                a: 'Mutual 12-month fee cap',
                b: 'Uncapped Customer indemnity',
                badge: 'Major Delta',
                cls: 'text-red-400 bg-red-500/10 border-red-500/20',
              },
              {
                dim: 'Renewal Window',
                a: '30-day opt-out notice',
                b: '90-day auto-lock renewal',
                badge: 'Moderate Delta',
                cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
              },
              {
                dim: 'Payment & SLA',
                a: 'Net 30 · 99.9% uptime SLA',
                b: 'Net 15 · No SLA credits',
                badge: 'Favorable A',
                cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
              },
            ].map((item) => (
              <div key={item.dim} className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-white">{item.dim}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded border ${item.cls}`}>{item.badge}</span>
                </div>
                <div className="space-y-1 text-[11px]">
                  <p className="text-emerald-300/90 truncate">A: {item.a}</p>
                  <p className="text-neutral-400 truncate">B: {item.b}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
