'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { fetchAPI } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  ArrowLeftRight,
  ArrowUpRight,
  Download,
  GitCompare,
  Loader2,
  Scale,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react'
import { useToast } from '@/components/ui/toast'

export interface ComparableContract {
  id: string
  title: string
  contract_type: string | null
  status: string
  counterparty?: string | null
}

interface ContractSnapshot {
  id: string
  title: string
  contract_type: string | null
  status: string
  counterparty: string | null
  effective_date: string | null
  expiration_date: string | null
  renewal_date: string | null
  payment_terms: string | null
  risk_score: number | null
  risk_level: string | null
  missing_clauses_count: number
  obligations_count: number
}

interface DimensionComparison {
  dimension: string
  contract_a_position: string
  contract_b_position: string
  difference_level: 'major' | 'moderate' | 'minor' | 'aligned' | string
  more_favorable: 'contract_a' | 'contract_b' | 'neutral' | string
  analysis: string
}

interface ComparisonResult {
  contract_a: ContractSnapshot
  contract_b: ContractSnapshot
  ai_comparison: {
    executive_summary: string
    safer_contract: 'contract_a' | 'contract_b' | 'equal' | string
    recommendation: string
    dimension_comparisons: DimensionComparison[]
    key_differences: string[]
  }
}

const DIFF_BADGE: Record<string, string> = {
  major: 'bg-red-500/10 text-red-400 border-red-500/20',
  moderate: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  minor: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  aligned: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
}

function riskBadgeStyle(level: string | null) {
  const normalized = (level || '').toLowerCase()
  if (normalized === 'critical') return 'bg-red-500/10 text-red-400 border-red-500/20'
  if (normalized === 'high') return 'bg-orange-500/10 text-orange-400 border-orange-500/20'
  if (normalized === 'medium') return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
  if (normalized === 'low') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  return 'bg-neutral-800 text-neutral-400 border-neutral-700'
}

export function ContractComparison({ contracts }: { contracts: ComparableContract[] }) {
  const { toast } = useToast()
  const [contractAId, setContractAId] = useState<string>('')
  const [contractBId, setContractBId] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [majorOnly, setMajorOnly] = useState(false)
  const [result, setResult] = useState<ComparisonResult | null>(null)

  useEffect(() => {
    if (contracts.length >= 2) {
      setContractAId((prev) => prev || contracts[0].id)
      setContractBId((prev) => prev || contracts[1].id)
    } else if (contracts.length === 1) {
      setContractAId((prev) => prev || contracts[0].id)
    }
  }, [contracts])

  function handleSwap() {
    setContractAId(contractBId)
    setContractBId(contractAId)
    if (result) {
      setResult(null)
    }
  }

  async function handleCompare() {
    if (!contractAId || !contractBId) {
      toast('error', 'Select two contracts', 'Choose both Contract A and Contract B to compare.')
      return
    }
    if (contractAId === contractBId) {
      toast('error', 'Choose different contracts', 'Contract A and Contract B must be two different contracts.')
      return
    }

    setLoading(true)
    try {
      const data = await fetchAPI('/contracts/compare', {
        method: 'POST',
        body: JSON.stringify({
          contract_a_id: contractAId,
          contract_b_id: contractBId,
        }),
      })
      setResult(data)
    } catch (err) {
      toast('error', 'Comparison failed', (err as Error).message || 'Could not compare contracts.')
    } finally {
      setLoading(false)
    }
  }

  function handleExportComparison() {
    if (!result) return
    const { contract_a: a, contract_b: b, ai_comparison: ai } = result
    const lines = [
      `# ContractFlo Side-by-Side Comparison Brief`,
      `Generated: ${new Date().toISOString()}`,
      ``,
      `## Contracts Compared`,
      `- **Contract A:** ${a.title} (${a.contract_type || 'N/A'}) — Risk Score: ${a.risk_score ?? 'N/A'}/100 (${a.risk_level || 'N/A'})`,
      `- **Contract B:** ${b.title} (${b.contract_type || 'N/A'}) — Risk Score: ${b.risk_score ?? 'N/A'}/100 (${b.risk_level || 'N/A'})`,
      ``,
      `## Executive Verdict`,
      ai.executive_summary,
      ``,
      `**Recommendation:** ${ai.recommendation}`,
      ``,
      `## Clause & Term Comparison`,
      ...ai.dimension_comparisons.flatMap((d) => [
        `### ${d.dimension} (${d.difference_level} difference | favors: ${d.more_favorable})`,
        `- **Contract A:** ${d.contract_a_position}`,
        `- **Contract B:** ${d.contract_b_position}`,
        `- **Impact:** ${d.analysis}`,
        ``,
      ]),
      `## Key Takeaways`,
      ...(ai.key_differences || []).map((k) => `- ${k}`),
    ]

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `contract-comparison-${a.title.slice(0, 20)}-vs-${b.title.slice(0, 20)}.md`
    link.click()
    URL.revokeObjectURL(url)
    toast('success', 'Comparison brief exported')
  }

  const saferLabel = (safer: string, a: ContractSnapshot, b: ContractSnapshot) => {
    if (safer === 'contract_a') return `${a.title} (Lower Risk / More Favorable)`
    if (safer === 'contract_b') return `${b.title} (Lower Risk / More Favorable)`
    return 'Comparable Exposure (Equal)'
  }

  const riskDelta =
    result &&
    result.contract_a.risk_score !== null &&
    result.contract_b.risk_score !== null
      ? Math.abs(result.contract_a.risk_score - result.contract_b.risk_score)
      : null

  const visibleDimensions = (result?.ai_comparison.dimension_comparisons || []).filter((d) =>
    majorOnly ? d.difference_level === 'major' || d.difference_level === 'moderate' : true
  )

  return (
    <Card className="bg-neutral-900 border-neutral-800 rounded-xl shadow-sm">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-neutral-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-blue-400" />
            <CardTitle className="text-base font-semibold text-white">Two-Contract Comparison Studio</CardTitle>
            <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-[11px]">
              <Sparkles className="w-3 h-3 mr-1" /> AI Side-by-Side
            </Badge>
          </div>
          <CardDescription className="text-xs text-neutral-400">
            Benchmark any two agreements across liability, payment terms, renewals, IP, and obligations.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {result && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportComparison}
              className="border-neutral-700 bg-neutral-950 text-neutral-300 hover:text-white h-9"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export Brief
            </Button>
          )}
          {contracts.length >= 2 && (
            <Button
              onClick={handleCompare}
              disabled={loading || !contractAId || !contractBId || contractAId === contractBId}
              className="bg-blue-600 hover:bg-blue-500 text-white font-medium h-9 px-4"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Comparing...
                </>
              ) : (
                <>
                  <Scale className="w-4 h-4 mr-2" /> Compare Contracts
                </>
              )}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {contracts.length < 2 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center space-y-3 border border-dashed border-neutral-800 rounded-xl bg-neutral-950/60">
            <GitCompare className="w-8 h-8 text-neutral-600" />
            <div>
              <p className="text-sm font-medium text-neutral-300">Upload at least 2 contracts to compare</p>
              <p className="text-xs text-neutral-500 mt-1">
                You currently have {contracts.length} contract{contracts.length === 1 ? '' : 's'} in this workspace.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="border-neutral-700 text-neutral-200 hover:bg-neutral-800 bg-transparent">
              <Link href="/contracts/upload">
                <Upload className="w-3.5 h-3.5 mr-2" /> Upload Contract
              </Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Selector Controls */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Contract A</label>
                <Select value={contractAId} onValueChange={(v) => { setContractAId(v); setResult(null) }}>
                  <SelectTrigger className="bg-neutral-950 border-neutral-800 text-neutral-100 h-10">
                    <SelectValue placeholder="Select first contract" />
                  </SelectTrigger>
                  <SelectContent>
                    {contracts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title} ({c.contract_type || 'Contract'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleSwap}
                title="Swap contracts"
                className="border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-white hover:bg-neutral-800 h-10 w-10 mx-auto"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </Button>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Contract B</label>
                <Select value={contractBId} onValueChange={(v) => { setContractBId(v); setResult(null) }}>
                  <SelectTrigger className="bg-neutral-950 border-neutral-800 text-neutral-100 h-10">
                    <SelectValue placeholder="Select second contract" />
                  </SelectTrigger>
                  <SelectContent>
                    {contracts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title} ({c.contract_type || 'Contract'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {contractAId && contractBId && contractAId === contractBId && (
              <p className="text-xs text-amber-400">
                Please select two different contracts to run a side-by-side comparison.
              </p>
            )}

            {/* Comparison Output */}
            {result && (
              <div className="space-y-6 pt-2">
                {/* Verdict Banner */}
                <div className="bg-neutral-950 border border-blue-500/20 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Executive Comparison Verdict
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {riskDelta !== null && riskDelta > 0 && (
                        <Badge variant="outline" className="bg-blue-500/10 text-blue-300 border-blue-500/20 text-xs">
                          {riskDelta} pt risk score delta
                        </Badge>
                      )}
                      <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-xs">
                        {saferLabel(result.ai_comparison.safer_contract, result.contract_a, result.contract_b)}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm text-neutral-300 leading-relaxed">
                    {result.ai_comparison.executive_summary}
                  </p>
                  {result.ai_comparison.recommendation && (
                    <p className="text-xs text-blue-300 bg-blue-500/10 border border-blue-500/20 rounded-lg px-3 py-2">
                      <span className="font-semibold">Recommendation:</span> {result.ai_comparison.recommendation}
                    </p>
                  )}
                </div>

                {/* Snapshot Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {[
                    { label: 'Contract A', snap: result.contract_a },
                    { label: 'Contract B', snap: result.contract_b },
                  ].map(({ label, snap }) => (
                    <div key={snap.id} className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                            {label}
                          </span>
                          <Link
                            href={`/contracts/${snap.id}`}
                            className="text-sm font-semibold text-white hover:text-blue-400 flex items-center gap-1 mt-0.5"
                          >
                            {snap.title}
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                        <Badge variant="outline" className={`text-xs shrink-0 ${riskBadgeStyle(snap.risk_level)}`}>
                          {snap.risk_score !== null && snap.risk_score !== undefined
                            ? `${snap.risk_score}/100 · ${snap.risk_level || 'Assessed'}`
                            : 'Not Assessed'}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-neutral-800/80">
                        <div>
                          <span className="text-neutral-500 block">Type</span>
                          <span className="text-neutral-200 font-medium">{snap.contract_type || '—'}</span>
                        </div>
                        <div>
                          <span className="text-neutral-500 block">Counterparty</span>
                          <span className="text-neutral-200 font-medium">{snap.counterparty || '—'}</span>
                        </div>
                        <div>
                          <span className="text-neutral-500 block">Status</span>
                          <span className="text-neutral-200 font-medium">{snap.status || '—'}</span>
                        </div>
                        <div>
                          <span className="text-neutral-500 block">Obligations / Missing</span>
                          <span className="text-neutral-200 font-medium">
                            {snap.obligations_count} obligations · {snap.missing_clauses_count} missing
                          </span>
                        </div>
                        <div>
                          <span className="text-neutral-500 block">Effective / Expiration</span>
                          <span className="text-neutral-200 font-medium">
                            {snap.effective_date || '—'} → {snap.expiration_date || '—'}
                          </span>
                        </div>
                        <div>
                          <span className="text-neutral-500 block">Payment Terms</span>
                          <span className="text-neutral-200 font-medium line-clamp-2">
                            {snap.payment_terms || 'Not specified'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Clause-by-Clause Dimension Matrix */}
                {result.ai_comparison.dimension_comparisons?.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                        Clause &amp; Term Breakdown ({visibleDimensions.length})
                      </h3>
                      <div className="inline-flex rounded-lg bg-neutral-950 border border-neutral-800 p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setMajorOnly(false)}
                          className={`px-2.5 py-1 rounded ${!majorOnly ? 'bg-neutral-800 text-white' : 'text-neutral-400'}`}
                        >
                          All ({result.ai_comparison.dimension_comparisons.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setMajorOnly(true)}
                          className={`px-2.5 py-1 rounded ${majorOnly ? 'bg-neutral-800 text-white' : 'text-neutral-400'}`}
                        >
                          Material Only
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {visibleDimensions.map((dim, idx) => (
                        <div key={idx} className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-white">{dim.dimension}</span>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="outline"
                                className={`text-[11px] capitalize ${DIFF_BADGE[dim.difference_level] || DIFF_BADGE.moderate}`}
                              >
                                {dim.difference_level} difference
                              </Badge>
                              {dim.more_favorable !== 'neutral' && (
                                <Badge variant="outline" className="text-[11px] bg-blue-500/10 text-blue-400 border-blue-500/20">
                                  Favors {dim.more_favorable === 'contract_a' ? 'Contract A' : 'Contract B'}
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div className="bg-neutral-900/70 border border-neutral-800/80 rounded-lg p-3">
                              <span className="text-neutral-500 font-semibold block mb-1">
                                Contract A · {result.contract_a.title}
                              </span>
                              <p className="text-neutral-300 leading-relaxed">{dim.contract_a_position}</p>
                            </div>
                            <div className="bg-neutral-900/70 border border-neutral-800/80 rounded-lg p-3">
                              <span className="text-neutral-500 font-semibold block mb-1">
                                Contract B · {result.contract_b.title}
                              </span>
                              <p className="text-neutral-300 leading-relaxed">{dim.contract_b_position}</p>
                            </div>
                          </div>

                          {dim.analysis && (
                            <p className="text-xs text-neutral-400 italic">{dim.analysis}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Key Differences */}
                {result.ai_comparison.key_differences?.length > 0 && (
                  <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                      Key Takeaways
                    </h3>
                    <ul className="space-y-1.5 text-sm text-neutral-300 list-disc list-inside">
                      {result.ai_comparison.key_differences.map((diff, i) => (
                        <li key={i}>{diff}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
