import { NextResponse } from 'next/server'

import { getSupabaseAdmin } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type DirectoryVendor = {
  id: string
  name: string
  slug: string
  avatar: string
  role: string
  category: string
  description: string
  specialties: string[]
  products: number
  sales: number
  rating: number
  reviews: number
  isVerified: boolean
  deliveryTime: string
  deliveryHours: number | null
  createdAt: string
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return value as Record<string, unknown>
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((v) => String(v ?? '').trim()).filter(Boolean)
}

function resolveIsProfilePublic(preferences: unknown): boolean {
  const prefs = asObject(preferences)
  const privacy = asObject(prefs.privacy)
  const raw = privacy.profilePublic
  if (typeof raw === 'boolean') return raw
  if (raw === 1 || raw === '1' || raw === 'true') return true
  if (raw === 0 || raw === '0' || raw === 'false') return false
  return true
}

function toSlug(value: string): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Extrait une durée en heures depuis un libellé libre ("24h", "2 jours", "45 min").
 */
function parseDeliveryHours(label: string): number | null {
  const s = String(label ?? '').trim().toLowerCase()
  if (!s) return null
  const match = s.match(/(\d+(?:[.,]\d+)?)/)
  if (!match) return null
  const n = Number(match[1].replace(',', '.'))
  if (!Number.isFinite(n) || n <= 0) return null
  if (s.includes('min')) return n / 60
  if (s.includes('jour') || s.includes('day')) return n * 24
  if (s.includes('sem')) return n * 24 * 7
  return n
}

function readSales(stats: unknown): number {
  const row = Array.isArray(stats) ? stats[0] : stats
  const n = Number((row as any)?.total_sales ?? 0)
  return Number.isFinite(n) && n > 0 ? n : 0
}

function readReview(stats: unknown): { rating: number; reviews: number } {
  const row = Array.isArray(stats) ? stats[0] : stats
  const reviews = Number((row as any)?.review_count ?? 0)
  const rating = Number((row as any)?.average_rating ?? 0)
  return {
    reviews: Number.isFinite(reviews) && reviews > 0 ? reviews : 0,
    rating: Number.isFinite(rating) && rating > 0 ? rating : 0
  }
}

async function fetchProductRows(supabase: ReturnType<typeof getSupabaseAdmin>) {
  const pageSize = 1000
  const rows: any[] = []

  const pull = async (columns: string) => {
    const collected: any[] = []
    for (let from = 0; from < 20000; from += pageSize) {
      const { data, error } = await supabase
        .from('user_products')
        .select(columns)
        .neq('product_status', 'archived')
        .range(from, from + pageSize - 1)
      if (error) return { error, rows: collected }
      const batch = data ?? []
      collected.push(...batch)
      if (batch.length < pageSize) break
    }
    return { error: null, rows: collected }
  }

  const rich = await pull(
    'id, vendor_id, product_category_assignments(category_id), product_statistics(total_sales, average_rating, review_count)'
  )
  if (!rich.error) return rich.rows

  const plain = await pull('id, vendor_id')
  return plain.rows
}

/**
 * GET /api/public/vendors/directory
 * Annuaire public : une seule réponse pour les cartes vendeurs ET les stats du haut,
 * calculées sur les mêmes lignes (plus de chiffres fictifs).
 */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin()

    const [{ data: users, error: usersError }, productRows, categoriesRes, snapshotRes] = await Promise.all([
      supabase
        .from('users')
        .select('id, email, role, created_at')
        .or('role.eq.vendor,role.eq.super_admin,role.eq.admin,role.eq.superadmin')
        .order('created_at', { ascending: false })
        .limit(200),
      fetchProductRows(supabase),
      supabase.from('product_categories').select('id, name').eq('is_active', true),
      supabase.from('vendor_rating_snapshot').select('vendor_id, average_rating, review_count')
    ])

    if (usersError) {
      return NextResponse.json({ data: { vendors: [] }, error: usersError.message }, { status: 200 })
    }

    const categoryNameById = new Map<string, string>()
    for (const row of categoriesRes.data ?? []) {
      const id = String((row as any)?.id ?? '').trim()
      const name = String((row as any)?.name ?? '').trim()
      if (id && name) categoryNameById.set(id, name)
    }

    const snapshotByVendor = new Map<string, { rating: number; reviews: number }>()
    if (!snapshotRes.error) {
      for (const row of snapshotRes.data ?? []) {
        const id = String((row as any)?.vendor_id ?? '').trim()
        if (!UUID_REGEX.test(id)) continue
        const reviews = Number((row as any)?.review_count ?? 0)
        const rating = Number((row as any)?.average_rating ?? 0)
        snapshotByVendor.set(id, {
          reviews: Number.isFinite(reviews) && reviews > 0 ? reviews : 0,
          rating: Number.isFinite(rating) && rating > 0 ? rating : 0
        })
      }
    }

    const ids = (users ?? [])
      .map((u: any) => String(u?.id ?? '').trim())
      .filter((id: string) => UUID_REGEX.test(id))

    let profiles: any[] = []
    if (ids.length > 0) {
      const withVerification = await supabase
        .from('user_profiles')
        .select('user_id, first_name, last_name, avatar_url, short_code, preferences, bio, verification, email_confirmed_at')
        .in('user_id', ids)
      if (withVerification.error) {
        const basic = await supabase
          .from('user_profiles')
          .select('user_id, first_name, last_name, avatar_url, short_code, preferences, bio')
          .in('user_id', ids)
        profiles = basic.data ?? []
      } else {
        profiles = withVerification.data ?? []
      }
    }

    const profileByUser = new Map<string, any>()
    for (const profile of profiles) {
      const uid = String(profile?.user_id ?? '').trim()
      if (uid) profileByUser.set(uid, profile)
    }

    type Agg = {
      products: number
      sales: number
      reviewSum: number
      reviewCount: number
      categories: Map<string, number>
    }
    const aggByVendor = new Map<string, Agg>()
    const ensureAgg = (vendorId: string) => {
      let agg = aggByVendor.get(vendorId)
      if (!agg) {
        agg = { products: 0, sales: 0, reviewSum: 0, reviewCount: 0, categories: new Map() }
        aggByVendor.set(vendorId, agg)
      }
      return agg
    }

    for (const row of productRows) {
      const vendorId = String(row?.vendor_id ?? '').trim()
      if (!UUID_REGEX.test(vendorId)) continue
      const agg = ensureAgg(vendorId)
      agg.products += 1
      agg.sales += readSales(row?.product_statistics)
      const review = readReview(row?.product_statistics)
      if (review.reviews > 0) {
        agg.reviewSum += review.rating * review.reviews
        agg.reviewCount += review.reviews
      }
      const assignments = Array.isArray(row?.product_category_assignments) ? row.product_category_assignments : []
      for (const assignment of assignments) {
        const categoryId = String(assignment?.category_id ?? '').trim()
        const categoryName = categoryNameById.get(categoryId)
        if (!categoryName) continue
        agg.categories.set(categoryName, (agg.categories.get(categoryName) ?? 0) + 1)
      }
    }

    const vendors: DirectoryVendor[] = (users ?? [])
      .map((user: any) => {
        const id = String(user?.id ?? '').trim()
        if (!UUID_REGEX.test(id)) return null
        const profile = profileByUser.get(id)
        const isPublic = resolveIsProfilePublic(profile?.preferences)
        const first = String(profile?.first_name ?? '').trim()
        const last = String(profile?.last_name ?? '').trim()
        const shortCode = String(profile?.short_code ?? '').trim()
        const email = String(user?.email ?? '').trim()
        const name = isPublic
          ? (first || last)
            ? [first, last].filter(Boolean).join(' ')
            : shortCode || (email ? email.split('@')[0] : 'Boutique')
          : 'Utilisateur'

        const prefs = asObject(profile?.preferences)
        const vendorPublic = asObject(prefs.vendor_public)
        const profileSpecialties = isPublic ? asStringArray(vendorPublic.specialties) : []
        const deliveryTime = isPublic ? String(vendorPublic.delivery_time ?? '').trim() : ''
        const bio = isPublic ? String(profile?.bio ?? '').trim() : ''
        const agg = aggByVendor.get(id)
        const topCategories = agg
          ? Array.from(agg.categories.entries())
              .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'))
              .map(([categoryName]) => categoryName)
          : []
        const specialties = profileSpecialties.length > 0 ? profileSpecialties : topCategories.slice(0, 3)
        const category = specialties[0] || topCategories[0] || 'Boutique'

        const snapshot = snapshotByVendor.get(id)
        const reviews = snapshot ? snapshot.reviews : agg?.reviewCount ?? 0
        const rating = snapshot
          ? snapshot.rating
          : agg && agg.reviewCount > 0
            ? Number((agg.reviewSum / agg.reviewCount).toFixed(2))
            : 0

        const verification = asObject(profile?.verification)
        const isVerified = Boolean(verification.isVerified) || verification.status === 'approved' || Boolean(profile?.email_confirmed_at)

        return {
          id,
          name,
          slug: toSlug(name) || shortCode || id,
          avatar: isPublic ? String(profile?.avatar_url ?? '').trim() || '/placeholder-user.jpg' : '',
          role: String(user?.role ?? '').trim(),
          category,
          description: bio,
          specialties,
          products: agg?.products ?? 0,
          sales: agg?.sales ?? 0,
          rating,
          reviews,
          isVerified,
          deliveryTime,
          deliveryHours: parseDeliveryHours(deliveryTime),
          createdAt: typeof user?.created_at === 'string' ? String(user.created_at) : ''
        } satisfies DirectoryVendor
      })
      .filter(Boolean) as DirectoryVendor[]

    vendors.sort((a, b) => {
      if (b.sales !== a.sales) return b.sales - a.sales
      if (b.products !== a.products) return b.products - a.products
      if (b.reviews !== a.reviews) return b.reviews - a.reviews
      return a.name.localeCompare(b.name, 'fr')
    })

    return NextResponse.json(
      { data: { vendors } },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur inconnue.'
    return NextResponse.json({ data: { vendors: [] }, error: message }, { status: 200 })
  }
}
