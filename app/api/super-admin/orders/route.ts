import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { assertDashboardPermission, assertOpsOrDashboardPermission, getCallerRole } from '@/app/api/super-admin/_helpers/auth'
import { OrderRepository } from '@/lib/repositories/order-repository'

export async function GET(request: NextRequest) {
  try {
    await assertOpsOrDashboardPermission(request, 'orders', 'view_orders')

    const url = new URL(request.url)
    const filters = {
      status: url.searchParams.get('status') ?? undefined,
      paymentStatus: url.searchParams.get('paymentStatus') ?? undefined,
      vendorId: url.searchParams.get('vendorId') ?? undefined,
      customerId: url.searchParams.get('customerId') ?? undefined,
      search: url.searchParams.get('search') ?? undefined,
      from: url.searchParams.get('from') ?? undefined,
      to: url.searchParams.get('to') ?? undefined
    }

    const pagination = {
      limit: Number(url.searchParams.get('limit') ?? '50'),
      offset: Number(url.searchParams.get('offset') ?? '0')
    }

    const data = await OrderRepository.listOrders({ filters, pagination })
    return NextResponse.json({ data }, { status: 200 })
  } catch (error) {
    console.error('❌ GET /api/super-admin/orders failed', error)
    const message = error instanceof Error ? error.message : 'Erreur inconnue.'
    const status = message.includes('Accès') ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await assertOpsOrDashboardPermission(request, 'orders', 'edit_orders')
    const actorRole = await getCallerRole(request)
    const payload = await request.json()
    const requestedPaymentStatus =
      typeof payload?.paymentStatus === 'string' ? payload.paymentStatus.trim().toLowerCase() : 'pending'
    if (requestedPaymentStatus !== 'pending' && actorRole !== 'super_admin') {
      if (actorRole !== 'admin') {
        return NextResponse.json(
          { error: 'Seul un administrateur autorisé peut créer une commande avec un paiement confirmé.' },
          { status: 403 }
        )
      }
      await assertDashboardPermission(request, 'financial', 'manage_payouts')
    }
    const order = await OrderRepository.createOrder(payload, { actorId: userId, actorRole: actorRole ?? 'unknown' })
    return NextResponse.json({ data: order }, { status: 201 })
  } catch (error) {
    console.error('❌ POST /api/super-admin/orders failed', error)
    const message = error instanceof Error ? error.message : 'Erreur inconnue.'
    const lower = message.toLowerCase()
    const status = lower.includes('token') ? 401 : lower.includes('accès') || lower.includes('permission') ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
