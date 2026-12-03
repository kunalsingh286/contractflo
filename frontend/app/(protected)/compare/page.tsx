'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { fetchAPI } from '@/lib/api'
import { ContractComparison, type ComparableContract } from '@/components/dashboard/contract-comparison'
import { Button } from '@/components/ui/button'
import { ArrowLeft, GitCompare, Loader2, Upload } from 'lucide-react'

export default function ComparePage() {
  const [contracts, setContracts] = useState<ComparableContract[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAPI('/contracts')
      .then((res) => setContracts(Array.isArray(res) ? res : []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 bg-neutral-950 min-h-screen text-neutral-50">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-neutral-500 mb-2">
            <Link href="/dashboard" className="hover:text-neutral-300 flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Control Tower
            </Link>
            <span>/</span>
            <span className="text-neutral-300">Compare Deals</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <GitCompare className="w-6 h-6 text-violet-400" />
            Deal &amp; Contract Comparison
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Benchmark risk scores, payment terms, financial values, and legal clauses across any two contracts.
          </p>
        </div>

        <Button asChild size="sm" className="bg-blue-600 hover:bg-blue-500 text-white h-9">
          <Link href="/contracts/upload">
            <Upload className="w-4 h-4 mr-1.5" /> Upload Contract
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-7 h-7 animate-spin text-neutral-500" />
        </div>
      ) : (
        <ContractComparison contracts={contracts} />
      )}
    </div>
  )
}
