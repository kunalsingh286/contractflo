'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { addDays, format, isBefore, startOfDay } from 'date-fns'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  ArrowRight,
  CalendarX2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ListTodo,
  RotateCcw,
  Search,
  UserPlus,
} from 'lucide-react'

export interface DashboardObligation {
  id: string
  contract_id: string
  type: string
  title: string
  description?: string | null
  responsible_party?: string | null
  owner_email?: string | null
  status: string
  due_date: string | null
  due_date_type: string
  due_date_expression: string | null
  recurrence?: string | null
  source_clause?: string | null
  evidence?: string | null
  contracts?: { title?: string } | null
}

type FilterTab = 'open' | 'urgent' | 'completed'

export function ObligationTrackerCard({
  obligations,
  onToggleStatus,
  onAssignOwner,
}: {
  obligations: DashboardObligation[]
  onToggleStatus: (id: string, nextStatus: 'completed' | 'open') => Promise<void>
  onAssignOwner?: (id: string, ownerEmail: string | null) => Promise<void>
}) {
  const [filter, setFilter] = useState<FilterTab>('open')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [editingOwnerId, setEditingOwnerId] = useState<string | null>(null)
  const [ownerDraft, setOwnerDraft] = useState('')

  const classified = useMemo(() => {
    const today = startOfDay(new Date())
    const nextMonth = addDays(today, 30)
    return obligations.map((ob) => {
      let isOverdue = false
      let isDueSoon = false
      if (ob.status === 'open' && ob.due_date && ob.due_date_type === 'exact') {
        const due = startOfDay(new Date(ob.due_date))
        if (isBefore(due, today)) isOverdue = true
        else if (isBefore(due, nextMonth)) isDueSoon = true
      }
      return { ...ob, isOverdue, isDueSoon }
    })
  }, [obligations])

  const counts = useMemo(
    () => ({
      open: classified.filter((o) => o.status === 'open').length,
      urgent: classified.filter((o) => o.status === 'open' && (o.isOverdue || o.isDueSoon)).length,
      completed: classified.filter((o) => o.status === 'completed').length,
    }),
    [classified]
  )

  const availableTypes = useMemo(() => {
    const types = Array.from(new Set(classified.map((o) => o.type).filter(Boolean)))
    return ['all', ...types]
  }, [classified])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return classified.filter((o) => {
      if (filter === 'completed' && o.status !== 'completed') return false
      if (filter === 'urgent' && !(o.status === 'open' && (o.isOverdue || o.isDueSoon))) return false
      if (filter === 'open' && o.status !== 'open') return false
      if (typeFilter !== 'all' && o.type !== typeFilter) return false
      if (q) {
        const haystack = `${o.title} ${o.contracts?.title || ''} ${o.responsible_party || ''} ${o.description || ''}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [classified, filter, typeFilter, query])

  async function handleToggle(id: string, nextStatus: 'completed' | 'open') {
    setBusyId(id)
    try {
      await onToggleStatus(id, nextStatus)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Card className="bg-neutral-900 border-neutral-800 rounded-xl shadow-sm">
      <CardHeader className="space-y-4 border-b border-neutral-800 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="text-base font-semibold text-white flex items-center gap-2">
              <ListTodo className="w-4 h-4 text-blue-400" />
              Post-Signature Obligation Tracker
            </CardTitle>
            <CardDescription className="text-xs text-neutral-400 mt-1">
              Click any obligation to inspect its source clause &amp; verbatim evidence quote.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-neutral-950 border border-neutral-800 p-0.5 text-xs">
              {(
                [
                  { key: 'open', label: `Open (${counts.open})` },
                  { key: 'urgent', label: `Due / Overdue (${counts.urgent})` },
                  { key: 'completed', label: `Done (${counts.completed})` },
                ] as { key: FilterTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    filter === tab.key
                      ? 'bg-blue-600/20 text-blue-300 font-medium'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <Button variant="ghost" size="sm" asChild className="text-xs text-neutral-400 hover:text-white h-8">
              <Link href="/obligations">
                View all <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Sub-toolbar: Type filters + quick search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {availableTypes.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded-md text-[11px] capitalize border transition-colors ${
                  typeFilter === t
                    ? 'bg-neutral-800 text-white border-neutral-700 font-medium'
                    : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:text-neutral-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="relative sm:w-56">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter obligations..."
              className="pl-8 h-8 text-xs bg-neutral-950 border-neutral-800 text-neutral-200 placeholder:text-neutral-600"
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            {query || typeFilter !== 'all'
              ? 'No obligations match the current filter.'
              : filter === 'urgent'
                ? 'No overdue or upcoming dated obligations in the next 30 days.'
                : filter === 'completed'
                  ? 'No completed obligations yet.'
                  : 'No open obligations remaining.'}
          </div>
        ) : (
          <div className="divide-y divide-neutral-800">
            {filtered.slice(0, 6).map((ob) => {
              const isExpanded = expandedId === ob.id
              return (
                <div key={ob.id} className="hover:bg-neutral-800/30 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className="text-[11px] capitalize bg-neutral-950 border-neutral-700 text-neutral-300 shrink-0"
                        >
                          {ob.type}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : ob.id)}
                          className="font-medium text-sm text-neutral-200 hover:text-white text-left flex items-center gap-1.5"
                        >
                          <span className="truncate">{ob.title}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-neutral-500 mt-1 truncate">
                        <Link href={`/contracts/${ob.contract_id}`} className="hover:text-blue-400">
                          {ob.contracts?.title || 'Contract'}
                        </Link>
                        {ob.owner_email
                          ? ` · Assigned: ${ob.owner_email}`
                          : ob.responsible_party
                            ? ` · Party: ${ob.responsible_party}`
                            : ''}
                        {' · '}
                        {ob.due_date_type === 'exact' && ob.due_date
                          ? `Due ${format(new Date(ob.due_date), 'MMM d, yyyy')}`
                          : ob.due_date_expression ||
                            (ob.due_date_type === 'recurring'
                              ? `Recurring${ob.recurrence ? ` (${ob.recurrence})` : ''}`
                              : 'No fixed deadline')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {ob.status === 'completed' ? (
                        <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-xs flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Done
                        </Badge>
                      ) : ob.isOverdue ? (
                        <Badge className="bg-red-500/10 text-red-400 border-red-500/20 text-xs flex items-center gap-1">
                          <CalendarX2 className="w-3 h-3" /> Overdue
                        </Badge>
                      ) : ob.isDueSoon ? (
                        <Badge className="bg-orange-500/10 text-orange-400 border-orange-500/20 text-xs flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Due Soon
                        </Badge>
                      ) : (
                        <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/20 text-xs flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Open
                        </Badge>
                      )}

                      {ob.status === 'open' ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={busyId === ob.id}
                          onClick={() => handleToggle(ob.id, 'completed')}
                          className="text-xs text-neutral-400 hover:text-emerald-400 hover:bg-emerald-500/10 h-7 px-2.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          {busyId === ob.id ? 'Saving...' : 'Mark done'}
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={busyId === ob.id}
                          onClick={() => handleToggle(ob.id, 'open')}
                          className="text-xs text-neutral-400 hover:text-amber-400 hover:bg-amber-500/10 h-7 px-2.5"
                        >
                          <RotateCcw className="w-3 h-3 mr-1" />
                          {busyId === ob.id ? 'Saving...' : 'Reopen'}
                        </Button>
                      )}
                      {onAssignOwner && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (editingOwnerId === ob.id) {
                              setEditingOwnerId(null)
                            } else {
                              setEditingOwnerId(ob.id)
                              setOwnerDraft(ob.owner_email || '')
                            }
                          }}
                          className="text-xs text-neutral-500 hover:text-blue-400 h-7 px-2"
                          title="Assign owner email"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {editingOwnerId === ob.id && onAssignOwner && (
                    <form
                      className="px-5 pb-3 flex items-center gap-2"
                      onSubmit={async (e) => {
                        e.preventDefault()
                        setBusyId(ob.id)
                        try {
                          await onAssignOwner(ob.id, ownerDraft.trim() || null)
                          setEditingOwnerId(null)
                        } finally {
                          setBusyId(null)
                        }
                      }}
                    >
                      <Input
                        type="email"
                        value={ownerDraft}
                        onChange={(e) => setOwnerDraft(e.target.value)}
                        placeholder="owner@company.com"
                        className="h-7 text-xs max-w-xs bg-neutral-950 border-neutral-700 text-neutral-200"
                      />
                      <Button type="submit" size="sm" disabled={busyId === ob.id} className="h-7 text-xs bg-blue-600 hover:bg-blue-500">
                        Assign
                      </Button>
                    </form>
                  )}

                  {isExpanded && (
                    <div className="px-5 pb-4 pt-1 space-y-2 text-xs bg-neutral-950/60 border-t border-neutral-800/60">
                      {ob.description && <p className="text-neutral-300 leading-relaxed">{ob.description}</p>}
                      {ob.evidence && (
                        <div className="bg-neutral-900 px-3 py-2 rounded border-l-2 border-l-blue-500 text-neutral-400 italic">
                          {ob.source_clause && (
                            <span className="not-italic text-neutral-500 font-medium block mb-0.5">
                              {ob.source_clause}
                            </span>
                          )}
                          &quot;{ob.evidence}&quot;
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
