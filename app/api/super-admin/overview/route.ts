import { NextRequest, NextResponse } from 'next/server'

import { fetchOverviewStats } from '@/app/api/super-admin/_helpers/dashboard'
import { assertDashboardPermission, getCallerAccess } from '@/app/api/super-admin/_helpers/auth'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: NextRequest) {
  try {
    const access = await getCallerAccess(request)
    const userId = await assertDashboardPermission(request, 'overview')

    const url = new URL(request.url)
    const debugEnabled = url.searchParams.get('debug') === '1'

    const data = { ...(await fetchOverviewStats(userId, { debug: debugEnabled })) } as Record<string, any>
    if (access.role !== 'super_admin' && !access.features.includes('all_features')) {
      const canViewFinancial =
        (access.sections.includes('financial') || access.sections.includes('all_features')) &&
        access.features.includes('view_financial')
      const canViewLoyalty =
        (access.sections.includes('loyalty') || access.sections.includes('all_features')) &&
        access.features.includes('view_loyalty')
      if (!canViewFinancial) {
        data.totalRevenue = 0
        data.revenueGross = 0
        data.revenueRefunds = 0
        data.revenueNet = 0
      }
      if (!canViewLoyalty) data.totalPoints = 0
    }
    const payload = debugEnabled ? { data } : { data: { ...data, _debug: undefined } }
    const res = NextResponse.json(payload)
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    res.headers.set('Pragma', 'no-cache')
    res.headers.set('Expires', '0')
    return res
  } catch (error) {
    console.error('GET /api/super-admin/overview failed:', error)
    const message = error instanceof Error ? error.message : 'Erreur lors de la récupération des statistiques.'
    const status = message.toLowerCase().includes('accès') || message.toLowerCase().includes('permission') ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
