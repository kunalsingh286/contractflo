import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const nextParam = searchParams.get('next') ?? '/dashboard'
  const next = nextParam.startsWith('/') ? nextParam : '/dashboard'

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      // Ensure user has an organization workspace
      const { data: memberships } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', data.user.id)
        .limit(1)

      if (!memberships || memberships.length === 0) {
        const meta = data.user.user_metadata || {}
        const orgName =
          meta.company_name ||
          (meta.full_name ? `${meta.full_name}'s Workspace` : `${(data.user.email || 'My').split('@')[0]}'s Workspace`)
        const orgSlug =
          orgName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') +
          '-' +
          Math.random().toString(36).slice(2, 8)

        await supabase.rpc('create_organization', {
          org_name: orgName,
          org_slug: orgSlug,
        })
      }

      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=Authentication_link_expired_or_invalid`)
}
