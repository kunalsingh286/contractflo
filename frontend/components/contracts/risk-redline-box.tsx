'use client'

import { useState } from 'react'
import { fetchAPI } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { Check, Copy, Loader2, Sparkles } from 'lucide-react'

interface RedlineProps {
  contractId: string
  category: string
  severity: string
  title: string
  explanation: string
  evidence: string
  recommendation: string
}

interface RedlineResponse {
  proposed_clause: string
  rationale: string
  negotiation_note: string
}

export function RiskRedlineBox({
  contractId,
  category,
  severity,
  title,
  explanation,
  evidence,
  recommendation,
}: RedlineProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [redline, setRedline] = useState<RedlineResponse | null>(null)

  async function handleGenerate() {
    setLoading(true)
    try {
      const data = await fetchAPI(`/contracts/${contractId}/redline`, {
        method: 'POST',
        body: JSON.stringify({
          category,
          severity,
          title,
          explanation,
          evidence,
          recommendation,
        }),
      })
      setRedline(data)
    } catch (err) {
      toast('error', 'Failed to generate redline', (err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCopy() {
    if (!redline?.proposed_clause) return
    await navigator.clipboard.writeText(redline.proposed_clause)
    setCopied(true)
    toast('success', 'Clause copied to clipboard')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="pt-2 border-t border-neutral-800/70">
      {!redline ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={handleGenerate}
          className="h-7 text-xs border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20 hover:text-blue-200"
        >
          {loading ? (
            <>
              <Loader2 className="w-3 h-3 mr-1.5 animate-spin" /> Drafting safer clause...
            </>
          ) : (
            <>
              <Sparkles className="w-3 h-3 mr-1.5" /> Generate Safer Redline
            </>
          )}
        </Button>
      ) : (
        <div className="bg-neutral-900/90 border border-emerald-500/25 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" /> Proposed Safer Clause
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-6 px-2 text-[11px] text-neutral-300 hover:text-white hover:bg-neutral-800"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 mr-1 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 mr-1" /> Copy Clause
                </>
              )}
            </Button>
          </div>
          <p className="text-xs text-neutral-200 leading-relaxed bg-neutral-950 p-2.5 rounded border border-neutral-800 font-mono">
            {redline.proposed_clause}
          </p>
          {redline.rationale && (
            <p className="text-xs text-neutral-400">
              <span className="font-medium text-neutral-300">Why it protects you:</span> {redline.rationale}
            </p>
          )}
          {redline.negotiation_note && (
            <p className="text-xs text-blue-300/90 italic">
              <span className="font-medium not-italic text-blue-400">Email note:</span> &quot;{redline.negotiation_note}&quot;
            </p>
          )}
        </div>
      )}
    </div>
  )
}
