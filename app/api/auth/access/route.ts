import { NextRequest, NextResponse } from 'next/server'
import { getCallerAccess } from '@/app/api/super-admin/_helpers/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const access = await getCallerAccess(request)
    return NextResponse.json({
      role: access.role,
      sections: access.sections,
      features: access.features
    }, {
      headers: { 'Cache-Control': 'no-store' }
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Accès refusé.'
    return NextResponse.json({ error: message }, { status: 403 })
  }
}
