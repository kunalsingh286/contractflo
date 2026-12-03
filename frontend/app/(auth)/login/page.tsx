'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { Building2, Eye, EyeOff, FileText, Loader2, MailCheck } from 'lucide-react'

function formatLoginError(raw: string | null): string {
  if (!raw) return ''
  const msg = raw.replace(/_/g, ' ')
  if (msg.toLowerCase().includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.'
  }
  if (msg.toLowerCase().includes('email not confirmed')) {
    return 'Your email address is not verified yet. Please check your inbox or resend the verification email below.'
  }
  return msg
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  const initialError = formatLoginError(searchParams.get('error'))
  const nextPath = searchParams.get('next')
  const redirectTarget = nextPath && nextPath.startsWith('/') ? nextPath : '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)
  const [error, setError] = useState(initialError)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setNeedsConfirmation(false)

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('Please enter both your email and password.')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      })

      if (authError) {
        const lower = authError.message.toLowerCase()
        if (lower.includes('email not confirmed')) {
          setNeedsConfirmation(true)
        }
        setError(formatLoginError(authError.message))
        setLoading(false)
        return
      }

      toast('success', 'Welcome back!', 'Signed in to your workspace.')
      router.push(redirectTarget)
      router.refresh()
    } catch {
      setError('Unable to sign in right now. Please try again.')
      setLoading(false)
    }
  }

  async function handleResendConfirmation() {
    if (!email.trim()) return
    setResending(true)
    try {
      const supabase = createClient()
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      })
      if (resendErr) {
        toast('error', 'Could not resend email', resendErr.message)
      } else {
        toast('success', 'Verification email sent', `Check ${email.trim()} for the confirmation link.`)
      }
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="w-full max-w-md space-y-8 relative z-10">
      <div className="space-y-2 text-center md:text-left">
        <h1 className="text-3xl font-bold text-white tracking-tight">Welcome back</h1>
        <p className="text-neutral-400">Log in to your ContractFlo workspace.</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm space-y-3">
          <p>{error}</p>
          {needsConfirmation && email.trim() && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={resending}
              onClick={handleResendConfirmation}
              className="border-red-500/30 text-red-300 hover:bg-red-500/20 bg-transparent h-8 text-xs"
            >
              {resending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <MailCheck className="w-3.5 h-3.5 mr-1.5" /> Resend verification email
                </>
              )}
            </Button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-neutral-300">Email</Label>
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
              className="bg-neutral-900/60 border-neutral-800 text-white placeholder:text-neutral-600 h-12 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="text-neutral-300">Password</Label>
              <Link href="/forgot-password" className="text-sm font-medium text-blue-500 hover:text-blue-400">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
                className="bg-neutral-900/60 border-neutral-800 text-white placeholder:text-neutral-600 h-12 pr-11 focus:ring-blue-500 focus:border-blue-500"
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
              <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Signing in...
            </>
          ) : (
            'Log In'
          )}
        </Button>
      </form>

      <p className="text-center text-neutral-400 text-sm">
        Don&apos;t have an account?{' '}
        <Link href="/signup" className="text-blue-500 hover:text-blue-400 font-medium">
          Sign up
        </Link>
      </p>
    </div>
  )
}

export default function LoginPage() {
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
            &quot;ContractFlo turns static PDFs into live risk alerts, obligations, and grounded answers in seconds.&quot;
          </h2>
          <p className="text-neutral-400 text-lg">
            Global AI-Native Post-Signature Control Tower
          </p>
        </div>
      </div>

      {/* Right Pane - Form */}
      <div className="flex items-center justify-center p-6 relative">
        <Link href="/" className="md:hidden absolute top-6 left-6 flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">ContractFlo</span>
        </Link>

        <Suspense fallback={<div className="text-neutral-500 text-sm">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  )
}
