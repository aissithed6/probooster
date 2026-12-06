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
      .select('id, name, email, role')
      .eq('role', 'vendor')
      .order('name', { ascending: true })

    if (categoryVendorIds) {
      query = query.in('id', categoryVendorIds)
    }

    if (search.length > 0) {
      query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`)
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    const items: VendorRecord[] = (data ?? []).map((u: any) => ({ id: u.id, name: u.name ?? null, email: u.email ?? null }))
    return NextResponse.json({ data: { items } }, { status: 200 })
  } catch (error) {
    console.error('❌ GET /api/catalog/vendors failed', error)
    const message = error instanceof Error ? error.message : 'Erreur inconnue.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
