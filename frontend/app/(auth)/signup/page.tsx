'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { Building2, CheckCircle2, Eye, EyeOff, FileText, Loader2, MailCheck } from 'lucide-react'

function formatSignupError(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'An account with this email already exists. Try logging in instead.'
  }
  if (lower.includes('password') && lower.includes('6')) {
    return 'Password must be at least 6 characters long.'
  }
  return raw
}

export default function SignupPage() {
  const router = useRouter()
  const { toast } = useToast()

  const [fullName, setFullName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState('')
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const name = fullName.trim()
    const trimmedEmail = email.trim()
    const workspace = companyName.trim() || `${name}'s Workspace`

    if (!name || !trimmedEmail || !password) {
      setError('Please fill in all required fields.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: name,
            company_name: workspace,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      })

      if (signUpError) {
        setError(formatSignupError(signUpError.message))
        setLoading(false)
        return
      }

      // Some Supabase configs return a user with empty identities if already registered
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setError('An account with this email already exists. Try logging in instead.')
        setLoading(false)
        return
      }

      // Case 1: Active session returned immediately (email confirmation disabled)
      if (data.session) {
        const slugBase = workspace
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'workspace'
        const orgSlug = `${slugBase}-${Math.random().toString(36).slice(2, 8)}`
        await supabase.rpc('create_organization', {
          org_name: workspace,
          org_slug: orgSlug,
        })

        toast('success', 'Workspace created!', 'Welcome to ContractFlo.')
        router.push('/dashboard')
        router.refresh()
        return
      }

      // Case 2: Email confirmation required
      setPendingVerificationEmail(trimmedEmail)
      setLoading(false)
    } catch {
      setError('Unable to create account right now. Please try again.')
      setLoading(false)
    }
  }

  async function handleResend() {
    if (!pendingVerificationEmail) return
    setResending(true)
    try {
      const supabase = createClient()
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: pendingVerificationEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      })
      if (resendErr) {
        toast('error', 'Could not resend email', resendErr.message)
      } else {
        toast('success', 'Confirmation email resent', `Check ${pendingVerificationEmail}.`)
      }
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-2 bg-neutral-950 font-sans">
      {/* Left Pane - Branding & Trust */}
      <div className="hidden md:flex flex-col justify-between p-12 bg-neutral-900 relative overflow-hidden border-r border-white/5">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/40 via-neutral-900 to-indigo-900/40 z-0" />
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-500/20 blur-[100px] rounded-full z-0" />

        <Link href="/" className="relative z-10 flex items-center gap-2 w-fit">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">ContractFlo</span>
        </Link>

        <div className="relative z-10 space-y-6 max-w-lg">
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/10">
            <Building2 className="w-6 h-6 text-blue-400" />
          </div>
          <h2 className="text-3xl font-bold text-white leading-tight">
            &quot;We accelerated our legal review cycle by 70% with ContractFlo&apos;s automated intelligence.&quot;
          </h2>
          <p className="text-neutral-400 text-lg">
            Isolated workspaces with end-to-end risk scoring &amp; grounded citations.
          </p>
        </div>
      </div>

      {/* Right Pane */}
      <div className="flex items-center justify-center p-6 relative">
        <Link href="/" className="md:hidden absolute top-6 left-6 flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">ContractFlo</span>
        </Link>

        {pendingVerificationEmail ? (
          <div className="w-full max-w-md space-y-6 relative z-10 bg-neutral-900 border border-neutral-800 rounded-2xl p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
              <MailCheck className="w-7 h-7 text-emerald-400" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-white">Check your inbox</h1>
              <p className="text-sm text-neutral-400 leading-relaxed">
                We sent a verification link to{' '}
                <span className="text-neutral-200 font-medium">{pendingVerificationEmail}</span>. Click the link in your email to activate your workspace and enter your dashboard.
              </p>
            </div>
            <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-xs text-neutral-400 flex items-center gap-2 text-left">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Your workspace will be provisioned automatically when you verify.</span>
            </div>
            <div className="space-y-3 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={resending}
                onClick={handleResend}
                className="w-full h-11 border-neutral-700 text-neutral-200 hover:bg-neutral-800 bg-transparent"
              >
                {resending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Resending...
                  </>
                ) : (
                  'Resend verification email'
                )}
              </Button>
              <Button asChild className="w-full h-11 bg-blue-600 hover:bg-blue-500 text-white">
                <Link href="/login">Go to Login</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md space-y-8 relative z-10">
            <div className="space-y-2 text-center md:text-left">
              <h1 className="text-3xl font-bold text-white tracking-tight">Create an account</h1>
              <p className="text-neutral-400">Set up your ContractFlo workspace in seconds.</p>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-neutral-300">Full Name</Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Kunal Singh"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={loading}
                    required
                    className="bg-neutral-900/60 border-neutral-800 text-white placeholder:text-neutral-600 h-11 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company" className="text-neutral-300">
                    Workspace / Company <span className="text-neutral-500 font-normal">(optional)</span>
                  </Label>
                  <Input
                    id="company"
                    name="company"
                    type="text"
                    autoComplete="organization"
                    placeholder="Acme Legal"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    disabled={loading}
                    className="bg-neutral-900/60 border-neutral-800 text-white placeholder:text-neutral-600 h-11 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-neutral-300">Work Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    required
                    className="bg-neutral-900/60 border-neutral-800 text-white placeholder:text-neutral-600 h-11 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-neutral-300">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      required
                      className="bg-neutral-900/60 border-neutral-800 text-white placeholder:text-neutral-600 h-11 pr-11 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-blue-600 hover:bg-blue-500 text-white text-base font-medium shadow-[0_0_15px_rgba(37,99,235,0.35)] transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating account...
                  </>
                ) : (
                  'Create Account'
                )}
              </Button>
            </form>

            <p className="text-center text-neutral-400 text-sm">
              Already have an account?{' '}
              <Link href="/login" className="text-blue-500 hover:text-blue-400 font-medium">
                Log in
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
