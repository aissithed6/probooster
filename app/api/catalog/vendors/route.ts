import { NextResponse } from 'next/server'

import { getSupabaseAdmin } from '@/lib/supabase'

interface VendorRecord {
  id: string
  name: string | null
  email: string | null
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * Résout la liste des vendeurs (`users.id`) qui proposent au moins un produit
 * rattaché à une catégorie donnée.
 *
 * Deux modèles de données coexistent dans la base :
 * - Modèle récent : `user_products` + `product_category_assignments`
 * - Modèle historique : `products.category_id`
 * On interroge les deux puis on fusionne les identifiants pour être robuste.
 */
async function resolveVendorIdsByCategory(categoryId: string): Promise<string[]> {
  const supabase = getSupabaseAdmin()
  const vendorIds = new Set<string>()

  // Modèle récent : association produit -> catégorie
  try {
    const { data: assignments } = await supabase
      .from('product_category_assignments')
      .select('product_id')
      .eq('category_id', categoryId)

    const productIds = (assignments ?? [])
      .map((row: any) => String(row?.product_id ?? '').trim())
      .filter((id: string) => UUID_REGEX.test(id))

    if (productIds.length > 0) {
      const { data: products } = await supabase
        .from('user_products')
        .select('vendor_id')
        .in('id', productIds)

      for (const row of products ?? []) {
        const vendorId = String((row as any)?.vendor_id ?? '').trim()
        if (UUID_REGEX.test(vendorId)) vendorIds.add(vendorId)
      }
    }
  } catch (error) {
    console.warn('⚠️ resolveVendorIdsByCategory (user_products) failed', error)
  }

  // Modèle historique : products.category_id
  try {
    const { data: legacyProducts } = await supabase
      .from('products')
      .select('vendor_id')
      .eq('category_id', categoryId)

    for (const row of legacyProducts ?? []) {
      const vendorId = String((row as any)?.vendor_id ?? '').trim()
      if (UUID_REGEX.test(vendorId)) vendorIds.add(vendorId)
    }
  } catch (error) {
    console.warn('⚠️ resolveVendorIdsByCategory (products) failed', error)
  }

  return Array.from(vendorIds)
}

/**
 * Retourne la liste des vendeurs (accès public via route serveur).
 * Filtres optionnels : `search` (nom/email) et `categoryId` (catégorie de produit).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')?.trim() ?? ''
    const categoryId = searchParams.get('categoryId')?.trim() ?? ''

    const supabase = getSupabaseAdmin()

    // Vendors restriction when a category filter is provided.
    let categoryVendorIds: string[] | null = null
    if (categoryId && UUID_REGEX.test(categoryId)) {
      categoryVendorIds = await resolveVendorIdsByCategory(categoryId)
      if (categoryVendorIds.length === 0) {
        return NextResponse.json({ data: { items: [] } }, { status: 200 })
      }
    }

    let query = supabase
      .from('users')
      .select('id, email, role')
      .eq('role', 'vendor')
      .order('created_at', { ascending: false })

    if (categoryVendorIds) {
      query = query.in('id', categoryVendorIds)
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    const vendorIds = (data ?? [])
      .map((u: any) => String(u?.id ?? '').trim())
      .filter((id: string) => UUID_REGEX.test(id))

    // Le nom n'existe pas sur `users` (seulement id/email/role) :
    // il est stocké dans `user_profiles.first_name` + `last_name`.
    const { data: profiles } = vendorIds.length
      ? await supabase
          .from('user_profiles')
          .select('user_id, first_name, last_name')
          .in('user_id', vendorIds)
      : ({ data: [] } as any)

    const profileByUserId = new Map<string, any>()
    for (const profile of profiles ?? []) {
      const uid = String((profile as any)?.user_id ?? '').trim()
      if (uid) profileByUserId.set(uid, profile)
    }

    const normalizedSearch = search.toLowerCase()

    const items: VendorRecord[] = (data ?? [])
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
      .filter((item): item is VendorRecord => item !== null)
      .filter((item) => {
        if (normalizedSearch.length === 0) return true
        return (
          (item.name ?? '').toLowerCase().includes(normalizedSearch) ||
          (item.email ?? '').toLowerCase().includes(normalizedSearch)
        )
      })

    return NextResponse.json({ data: { items } }, { status: 200 })
  } catch (error) {
    console.error('❌ GET /api/catalog/vendors failed', error)
    const message = error instanceof Error ? error.message : 'Erreur inconnue.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
