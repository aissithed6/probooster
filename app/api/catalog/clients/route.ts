import { NextResponse } from 'next/server'

import { getSupabaseAdmin } from '@/lib/supabase'

interface ClientRecord {
  id: string
  name: string | null
  email: string | null
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * GET /api/catalog/clients
 * Retourne la liste des clients (accès serveur).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')?.trim() ?? ''

    const supabase = getSupabaseAdmin()
    let query = supabase
      .from('users')
      .select('id, email, role')
      .eq('role', 'client')
      .order('created_at', { ascending: false })

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    const clientIds = (data ?? [])
      .map((u: any) => String(u?.id ?? '').trim())
      .filter((id: string) => UUID_REGEX.test(id))

    // Le nom n'existe pas sur `users` (seulement id/email/role) :
    // il est stocké dans `user_profiles.first_name` + `last_name`.
    const { data: profiles } = clientIds.length
      ? await supabase
          .from('user_profiles')
          .select('user_id, first_name, last_name')
          .in('user_id', clientIds)
      : ({ data: [] } as any)

    const profileByUserId = new Map<string, any>()
    for (const profile of profiles ?? []) {
      const uid = String((profile as any)?.user_id ?? '').trim()
      if (uid) profileByUserId.set(uid, profile)
    }

    const normalizedSearch = search.toLowerCase()

    const items: ClientRecord[] = (data ?? [])
      .map((u: any) => {
        const id = String(u?.id ?? '').trim()
        if (!UUID_REGEX.test(id)) return null
        const profile = profileByUserId.get(id)
        const first = String(profile?.first_name ?? '').trim()
        const last = String(profile?.last_name ?? '').trim()
        const name = [first, last].filter(Boolean).join(' ').trim()
        const email = String(u?.email ?? '').trim()
        return { id, name: name || null, email: email || null }
      })
      .filter((item): item is ClientRecord => item !== null)
      .filter((item) => {
        if (normalizedSearch.length === 0) return true
        return (
          (item.name ?? '').toLowerCase().includes(normalizedSearch) ||
          (item.email ?? '').toLowerCase().includes(normalizedSearch)
        )
      })

    return NextResponse.json({ data: { items } }, { status: 200 })
  } catch (error) {
    console.error('❌ GET /api/catalog/clients failed', error)
    const message = error instanceof Error ? error.message : 'Erreur inconnue.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
