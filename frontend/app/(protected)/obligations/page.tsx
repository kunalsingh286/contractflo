'use client'

import { useEffect, useMemo, useState } from 'react'
import { fetchAPI } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { CheckCircle2, Clock, CalendarDays, FileText, CalendarX2, Loader2, ArrowRight, RotateCcw, Search, UserPlus } from 'lucide-react'
import { format, isBefore, addDays, startOfDay } from 'date-fns'
import Link from 'next/link'
import { useToast } from '@/components/ui/toast'

export default function ObligationCenterPage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [obligations, setObligations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [editingOwnerId, setEditingOwnerId] = useState<string | null>(null)
  const [ownerDraft, setOwnerDraft] = useState('')
  const { toast } = useToast()

  useEffect(() => {
    fetchAPI('/contracts/all/obligations').then(setObligations).catch(console.error).finally(() => setLoading(false))
  }, [])

  const classified = useMemo(() => {
    const today = startOfDay(new Date())
    const nextWeek = addDays(today, 7)
    return obligations.map(ob => {
      let derivedStatus = ob.status
      let isDueSoon = false
      if (ob.status === 'open' && ob.due_date && ob.due_date_type === 'exact') {
        const due = startOfDay(new Date(ob.due_date))
        if (isBefore(due, today)) derivedStatus = 'overdue'
        else if (isBefore(due, nextWeek)) isDueSoon = true
      }
      return { ...ob, derivedStatus, isDueSoon }
    })
  }, [obligations])

  const metrics = [
    { label: 'Total', key: 'all', value: classified.length, color: 'text-white' },
    { label: 'Open', key: 'open', value: classified.filter(o => o.derivedStatus === 'open').length, color: 'text-yellow-500', icon: <CalendarDays className="w-4 h-4 text-yellow-500" /> },
    { label: 'Due Soon', key: 'due_soon', value: classified.filter(o => o.isDueSoon).length, color: 'text-orange-500', icon: <Clock className="w-4 h-4 text-orange-500" /> },
    { label: 'Overdue', key: 'overdue', value: classified.filter(o => o.derivedStatus === 'overdue').length, color: 'text-red-500', icon: <CalendarX2 className="w-4 h-4 text-red-500" /> },
    { label: 'Completed', key: 'completed', value: classified.filter(o => o.derivedStatus === 'completed').length, color: 'text-emerald-500', icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" /> },
  ]

  const availableTypes = useMemo(() => {
    return ['all', ...Array.from(new Set(classified.map(o => o.type).filter(Boolean)))]
  }, [classified])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return classified.filter(ob => {
      if (statusFilter === 'open' && ob.derivedStatus !== 'open') return false
      if (statusFilter === 'due_soon' && !ob.isDueSoon) return false
      if (statusFilter === 'overdue' && ob.derivedStatus !== 'overdue') return false
      if (statusFilter === 'completed' && ob.derivedStatus !== 'completed') return false
      if (typeFilter !== 'all' && ob.type !== typeFilter) return false
      if (q) {
        const text = `${ob.title} ${ob.contracts?.title || ''} ${ob.responsible_party || ''} ${ob.owner_email || ''} ${ob.description || ''}`.toLowerCase()
        if (!text.includes(q)) return false
      }
      return true
    })
  }, [classified, statusFilter, typeFilter, query])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const StatusBadge = ({ ob }: { ob: any }) => {
    if (ob.derivedStatus === 'completed') return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-xs">Done</Badge>
    if (ob.derivedStatus === 'overdue') return <Badge className="bg-red-500/10 text-red-500 border-red-500/20 text-xs flex items-center gap-1"><CalendarX2 className="w-3 h-3" /> Overdue</Badge>
    if (ob.isDueSoon) return <Badge className="bg-orange-500/10 text-orange-500 border-orange-500/20 text-xs flex items-center gap-1"><Clock className="w-3 h-3" /> Due Soon</Badge>
    if (ob.due_date_type === 'recurring') return <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-xs">Recurring</Badge>
    return <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20 text-xs">Open</Badge>
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const formatDue = (ob: any) => {
    if (ob.due_date_type === 'exact' && ob.due_date) return format(new Date(ob.due_date), 'MMM d, yyyy')
    if (ob.due_date_type === 'recurring') return ob.due_date_expression || 'Recurring'
    return ob.due_date_expression || '—'
  }

  async function toggleStatus(id: string, nextStatus: 'completed' | 'open') {
    try {
      await fetchAPI(`/contracts/obligations/${id}`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) })
      setObligations(prev => prev.map(o => o.id === id ? { ...o, status: nextStatus } : o))
      toast('success', nextStatus === 'completed' ? 'Obligation marked complete' : 'Obligation reopened')
    } catch {
      toast('error', 'Failed to update obligation')
    }
  }

  async function assignOwner(id: string) {
    try {
      const nextOwner = ownerDraft.trim() || ''
      await fetchAPI(`/contracts/obligations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ owner_email: nextOwner }),
      })
      setObligations(prev => prev.map(o => o.id === id ? { ...o, owner_email: nextOwner || null } : o))
      setEditingOwnerId(null)
      toast('success', nextOwner ? `Assigned to ${nextOwner}` : 'Owner cleared')
    } catch {
      toast('error', 'Failed to assign owner')
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 bg-neutral-950 min-h-screen text-neutral-50">
      <div className="border-b border-neutral-800 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-white">Obligations</h1>
        <p className="text-sm text-neutral-500 mt-1">Track deliverables, payments, and notices across all contracts</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {metrics.map(m => (
          <button
            type="button"
            key={m.label}
            onClick={() => setStatusFilter(m.key)}
            className={`text-left bg-neutral-900 border rounded-xl p-4 transition-colors ${
              statusFilter === m.key ? 'border-blue-500/40' : 'border-neutral-800 hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{m.label}</p>
              {m.icon}
            </div>
            <p className={`text-3xl font-bold tracking-tight ${m.color}`}>{m.value}</p>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {availableTypes.map(t => (
              <button
                type="button"
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded-md text-xs capitalize border transition-colors ${
                  typeFilter === t
                    ? 'bg-blue-600/20 text-blue-300 border-blue-500/30 font-medium'
                    : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:text-neutral-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search obligation or owner..."
              className="pl-8 h-8 text-xs bg-neutral-950 border-neutral-800 text-neutral-200 placeholder:text-neutral-600"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-neutral-500" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <FileText className="w-10 h-10 text-neutral-700 mx-auto mb-3" />
            <p className="text-sm text-neutral-500">
              {classified.length === 0 ? 'No obligations found.' : 'No obligations match the current filter.'}
            </p>
            <p className="text-xs text-neutral-600 mt-1">
              {classified.length === 0 ? 'Analyze a contract to extract obligations automatically.' : 'Try selecting a different tab or clearing the search box.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-800">
            {filtered.map(ob => (
              <div key={ob.id} className="flex items-center gap-4 px-5 py-4 hover:bg-neutral-800/40 transition-colors group">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="secondary" className="bg-neutral-800 text-neutral-400 text-xs capitalize shrink-0">{ob.type}</Badge>
                    <p className="text-sm font-medium text-neutral-200 truncate">{ob.title}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 flex-wrap">
                    <Link href={`/contracts/${ob.contract_id}`} className="hover:text-blue-400 transition-colors">
                      {ob.contracts?.title || 'Unknown Contract'} <ArrowRight className="w-3 h-3 inline" />
                    </Link>
                    {ob.owner_email && <span className="text-blue-400">· Assigned: {ob.owner_email}</span>}
                    {ob.responsible_party && !ob.owner_email && <span>· Party: {ob.responsible_party}</span>}
                  </div>
                  {editingOwnerId === ob.id && (
                    <form
                      className="mt-2 flex items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault()
                        assignOwner(ob.id)
                      }}
                    >
                      <Input
                        type="email"
                        value={ownerDraft}
                        onChange={(e) => setOwnerDraft(e.target.value)}
                        placeholder="teammate@company.com"
                        className="h-7 text-xs max-w-xs bg-neutral-950 border-neutral-700"
                      />
                      <button type="submit" className="text-xs px-2.5 py-1 rounded bg-blue-600 text-white hover:bg-blue-500">
                        Save
                      </button>
                      <button type="button" onClick={() => setEditingOwnerId(null)} className="text-xs text-neutral-500 hover:text-neutral-300">
                        Cancel
                      </button>
                    </form>
                  )}
                </div>
                <div className="shrink-0 text-right min-w-[110px]">
                  <p className={`text-xs font-medium ${ob.derivedStatus === 'overdue' ? 'text-red-400' : ob.isDueSoon ? 'text-orange-400' : 'text-neutral-400'}`}>
                    {formatDue(ob)}
                  </p>
                </div>
                <div className="shrink-0">
                  <StatusBadge ob={ob} />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (editingOwnerId === ob.id) setEditingOwnerId(null)
                    else {
                      setEditingOwnerId(ob.id)
                      setOwnerDraft(ob.owner_email || '')
                    }
                  }}
                  title="Assign teammate"
                  className="shrink-0 text-neutral-500 hover:text-blue-400 transition-colors p-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                </button>
                {ob.derivedStatus !== 'completed' && ob.derivedStatus !== 'cancelled' ? (
                  <button
                    onClick={() => toggleStatus(ob.id, 'completed')}
                    className="shrink-0 text-xs text-neutral-500 hover:text-emerald-400 transition-colors whitespace-nowrap"
                  >
                    Mark done
                  </button>
                ) : ob.derivedStatus === 'completed' ? (
                  <button
                    onClick={() => toggleStatus(ob.id, 'open')}
                    className="shrink-0 text-xs text-neutral-500 hover:text-amber-400 transition-colors whitespace-nowrap flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reopen
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
