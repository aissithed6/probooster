import { cookies, headers } from 'next/headers'
import type { NextRequest } from 'next/server'

import { getSupabaseAdmin } from '@/lib/supabase'

/**
 * Vérifie le rôle privilégié depuis public.users, seule source d'autorité.
 */
export async function assertSuperAdmin(request?: NextRequest): Promise<string> {
  const supabase = getSupabaseAdmin()
  const accessToken = await extractAccessToken(request)

  if (!accessToken) {
    throw new Error('Token Supabase manquant, accès refusé.')
  }

  const { data: authData, error } = await supabase.auth.getUser(accessToken)

  if (error || !authData?.user) {
    throw new Error("Utilisateur introuvable ou token invalide.")
  }

  const userId = authData.user.id

  const { data: roleRow, error: roleError } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (roleError || !roleRow?.role) {
    console.error(`Vérification du rôle échouée pour ${userId}:`, roleError)
    throw new Error("Impossible de vérifier le rôle de l'utilisateur.")
  }

  const role = String(roleRow.role).trim().toLowerCase().replace(/-/g, '_')
  if (role !== 'super_admin') {
    throw new Error('Action réservée au super administrateur.')
  }

  return userId
}

/**
 * Détermine le rôle réel de l'appelant ('super_admin' | 'admin' | null).
 */
export async function getCallerRole(request?: NextRequest): Promise<string | null> {
  const supabase = getSupabaseAdmin()
  const accessToken = await extractAccessToken(request)

  if (!accessToken) return null

  const { data: authData, error } = await supabase.auth.getUser(accessToken)
  if (error || !authData?.user) return null

  const userId = authData.user.id

  const { data: roleRow, error: roleError } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .maybeSingle()
  if (roleError || !roleRow?.role) return null
  const role = String(roleRow.role).trim().toLowerCase().replace(/-/g, '_')
  return role
}

export type CallerAccess = {
  userId: string
  role: string
  sections: string[]
  features: string[]
}

const DASHBOARD_SECTIONS = new Set([
  'overview', 'users', 'roles', 'products', 'orders', 'deliveries', 'financial',
  'marketing', 'loyalty', 'shares-engagement', 'messaging', 'reviews', 'notifications',
  'settings', 'automation', 'analytics', 'design', 'messages-conseils',
  'support-videos', 'seller-applications', 'whatsapp'
])

/**
 * Résout les droits du rôle principal, des rôles additionnels et des
 * fonctionnalités accordées directement à l'utilisateur.
 */
export async function getCallerAccess(request?: NextRequest): Promise<CallerAccess> {
  const supabase = getSupabaseAdmin()
  const accessToken = await extractAccessToken(request)
  if (!accessToken) throw new Error('Token Supabase manquant, accès refusé.')

  const { data: authData, error: authError } = await supabase.auth.getUser(accessToken)
  if (authError || !authData?.user) throw new Error('Utilisateur introuvable ou token invalide.')

  const userId = authData.user.id
  const { data: userRow, error: userError } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .maybeSingle()
  if (userError || !userRow?.role) throw new Error("Impossible de vérifier le rôle de l'utilisateur.")

  const role = String(userRow.role).trim().toLowerCase().replace(/-/g, '_')
  if (role === 'super_admin') {
    return { userId, role, sections: ['all_features'], features: ['all_features'] }
  }

  const roleCodes = new Set<string>([role])
  const { data: assignments, error: assignmentError } = await supabase
    .from('user_role_code_assignments')
    .select('role_code')
    .eq('user_id', userId)
    .eq('is_active', true)
  if (assignmentError) throw new Error("Impossible de charger les rôles attribués.")
  for (const assignment of assignments ?? []) {
    if (typeof assignment.role_code === 'string' && assignment.role_code !== 'super_admin') {
      roleCodes.add(assignment.role_code)
    }
  }

  const { data: roleDefinitions, error: definitionsError } = await supabase
    .from('role_definitions')
    .select('sections, features')
    .in('role_code', [...roleCodes])
    .eq('is_active', true)
  if (definitionsError) throw new Error("Impossible de charger les permissions des rôles.")

  const sections = new Set<string>()
  const features = new Set<string>()
  for (const definition of roleDefinitions ?? []) {
    for (const section of definition.sections ?? []) sections.add(section)
    for (const feature of definition.features ?? []) features.add(feature)
  }

  const { data: individualFeatures, error: featuresError } = await supabase
    .from('user_features')
    .select('feature_code, scope')
    .eq('user_id', userId)
    .eq('enabled', true)
  if (featuresError) throw new Error("Impossible de charger les permissions individuelles.")

  const { data: customPermissions, error: permissionsError } = await supabase
    .from('user_custom_permissions')
    .select('permission_code')
    .eq('user_id', userId)
  if (permissionsError) throw new Error("Impossible de charger les permissions personnalisées.")

  for (const item of individualFeatures ?? []) {
    const scope = typeof item.scope === 'string' ? item.scope.trim() : ''
    if (scope && !roleCodes.has(scope)) continue
    const code = typeof item.feature_code === 'string' ? item.feature_code.trim() : ''
    if (!code) continue
    if (DASHBOARD_SECTIONS.has(code)) sections.add(code)
    else features.add(code)
  }
  for (const permission of customPermissions ?? []) {
    if (typeof permission.permission_code === 'string' && permission.permission_code.trim()) {
      features.add(permission.permission_code.trim())
    }
  }

  return { userId, role, sections: [...sections], features: [...features] }
}

/**
 * Autorise le super-admin, ou un admin possédant explicitement la section et
 * la fonctionnalité demandées. Les autres rôles échouent par défaut.
 */
export async function assertDashboardPermission(
  request: NextRequest,
  section: string,
  feature?: string
): Promise<string> {
  const access = await getCallerAccess(request)
  if (access.role === 'super_admin') return access.userId
  if (access.role !== 'admin') throw new Error('Accès réservé aux comptes autorisés.')
  if (!access.sections.includes('all_features') && !access.sections.includes(section)) {
    throw new Error('Accès refusé à cette section.')
  }
  if (feature && !access.features.includes('all_features') && !access.features.includes(feature)) {
    throw new Error('Permission insuffisante pour cette action.')
  }
  return access.userId
}

export async function assertOpsOrDashboardPermission(
  request: NextRequest,
  section: string,
  feature: string
): Promise<string> {
  const callerRole = await getCallerRole(request)
  if (callerRole === 'admin') {
    return assertDashboardPermission(request, section, feature)
  }
  return assertOpsOrSuperAdmin(request)
}

/**
 * Vérifie si l'utilisateur cible est un super administrateur (table users).
 */
export async function isSuperAdminTarget(userId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin()
  const { data } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .maybeSingle()
  return data?.role === 'super_admin'
}

export async function isPrivilegedTarget(userId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin()
  const { data } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .maybeSingle()
  return data?.role === 'admin' || data?.role === 'super_admin'
}

/**
 * Vérifie que l'utilisateur courant est super administrateur OU membre du service commandes & livraisons.
 * Retourne l'identifiant utilisateur si la vérification réussit.
 */
export async function assertOpsOrSuperAdmin(request?: NextRequest): Promise<string> {
  const supabase = getSupabaseAdmin()
  const accessToken = await extractAccessToken(request)

  if (!accessToken) {
    throw new Error('Token Supabase manquant, accès refusé.')
  }

  const { data: authData, error } = await supabase.auth.getUser(accessToken)

  if (error || !authData?.user) {
    throw new Error("Utilisateur introuvable ou token invalide.")
  }

  const userId = authData.user.id
  const { data: roleRow, error: roleError } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (roleError || !roleRow?.role) {
    console.error(`Vérification du rôle échouée pour ${userId}:`, roleError)
    throw new Error("Impossible de vérifier le rôle de l'utilisateur.")
  }

  const role = String(roleRow.role).trim().toLowerCase().replace(/-/g, '_')
  if (role !== 'super_admin' && role !== 'ops') {
    throw new Error('Accès réservé au super administrateur ou au service commandes & livraisons.')
  }

  return userId
}

async function extractAccessToken(request?: NextRequest): Promise<string | undefined> {
  const requestHeaders = request?.headers
  const requestBearerHeader = requestHeaders?.get('authorization') ?? undefined
  const bearerHeader = requestBearerHeader ?? (await headers()).get('authorization') ?? undefined
  if (bearerHeader?.startsWith('Bearer ')) {
    const token = bearerHeader.slice(7).trim()
    if (token.length > 0) {
      return token
    }
  }

  /**
   * Extrait un cookie depuis l'en-tête brut "cookie" (fallback si request.cookies ne remonte pas les cookies).
   */
  const getCookieFromHeader = (cookieHeader: string, name: string): string | undefined => {
    const pattern = `(?:^|; )${name.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}=`
    const match = cookieHeader.match(new RegExp(pattern))
    if (!match) return undefined
    const start = match.index! + match[0].length
    const end = cookieHeader.indexOf(';', start)
    const raw = cookieHeader.slice(start, end === -1 ? cookieHeader.length : end)
    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  }

  // Certaines configurations Next.js ne reflètent pas toujours le header cookie dans request.headers.
  // On tente donc d'abord request.headers, puis next/headers().
  const cookieHeaderRaw = requestHeaders?.get('cookie') ?? (await headers()).get('cookie') ?? ''
  if (cookieHeaderRaw) {
    const legacyToken = getCookieFromHeader(cookieHeaderRaw, 'sb-access-token')
    if (legacyToken) return legacyToken

    const legacyAuth = getCookieFromHeader(cookieHeaderRaw, 'supabase-auth-token')
    const parsedLegacyAuth = parseSupabaseAuthCookie(legacyAuth)
    if (parsedLegacyAuth) return parsedLegacyAuth

    const cookiePairs = cookieHeaderRaw.split(';').map((x) => x.trim()).filter(Boolean)
    for (const pair of cookiePairs) {
      const eqIndex = pair.indexOf('=')
      if (eqIndex <= 0) continue
      const name = pair.slice(0, eqIndex)
      const value = pair.slice(eqIndex + 1)
      if (!name || !value) continue

      if (name.startsWith('sb-') && name.endsWith('-access-token')) {
        try {
          return decodeURIComponent(value)
        } catch {
          return value
        }
      }

      if (name.startsWith('sb-') && name.endsWith('-auth-token')) {
        const decoded = (() => {
          try {
            return decodeURIComponent(value)
          } catch {
            return value
          }
        })()
        const parsed = parseSupabaseAuthCookie(decoded)
        if (parsed) return parsed
      }
    }
  }

  const requestCookieStore = request ? request.cookies : undefined
  const tokenFromRequestCookies = requestCookieStore?.get('sb-access-token')?.value
  if (tokenFromRequestCookies) {
    return tokenFromRequestCookies
  }

  const supabaseAuthCookieFromRequest = requestCookieStore?.get('supabase-auth-token')?.value
  const parsedFromRequest = parseSupabaseAuthCookie(supabaseAuthCookieFromRequest)
  if (parsedFromRequest) {
    return parsedFromRequest
  }

  // Supporte les cookies Supabase modernes (ex: sb-<project_ref>-auth-token / sb-<project_ref>-access-token)
  if (requestCookieStore) {
    try {
      const allCookies = typeof (requestCookieStore as any).getAll === 'function' ? (requestCookieStore as any).getAll() : []
      for (const cookie of allCookies as Array<{ name: string; value: string }>) {
        const name = cookie?.name ?? ''
        const value = cookie?.value
        if (!name || typeof value !== 'string' || value.length === 0) continue

        if (name.startsWith('sb-') && name.endsWith('-access-token')) {
          return value
        }

        if (name.startsWith('sb-') && name.endsWith('-auth-token')) {
          const parsed = parseSupabaseAuthCookie(value)
          if (parsed) return parsed
        }
      }
    } catch {
      // ignore cookie enumeration errors
    }
  }

  // Fallback robuste: lecture via next/headers (fiable dans le contexte des route handlers).
  const serverCookiesStore = await cookies()
  const serverToken = serverCookiesStore.get('sb-access-token')?.value
  if (serverToken) {
    return serverToken
  }

  const supabaseAuthCookie = serverCookiesStore.get('supabase-auth-token')?.value

  const parsedServer = parseSupabaseAuthCookie(supabaseAuthCookie)
  if (parsedServer) return parsedServer

  // Fallback server: scanne aussi les cookies Supabase modernes
  try {
    const allServerCookies = (serverCookiesStore as any).getAll?.() ?? []
    for (const cookie of allServerCookies as Array<{ name: string; value: string }>) {
      const name = cookie?.name ?? ''
      const value = cookie?.value
      if (!name || typeof value !== 'string' || value.length === 0) continue

      if (name.startsWith('sb-') && name.endsWith('-access-token')) {
        return value
      }

      if (name.startsWith('sb-') && name.endsWith('-auth-token')) {
        const parsed = parseSupabaseAuthCookie(value)
        if (parsed) return parsed
      }
    }
  } catch {
    // ignore
  }

  return undefined
}

function parseSupabaseAuthCookie(rawValue?: string): string | undefined {
  if (!rawValue) {
    return undefined
  }

  // Si c'est déjà un JWT brut (xxx.yyy.zzz), on le retourne tel quel.
  if (/^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/.test(rawValue.trim())) {
    return rawValue.trim()
  }

  const attempts = [rawValue]

  try {
    const decoded = decodeURIComponent(rawValue)
    if (decoded !== rawValue) {
      attempts.push(decoded)
    }
  } catch {
    // ignore decode errors
  }

  // Supporte les valeurs Supabase préfixées par "base64-".
  // Le contenu base64 est généralement un JSON contenant access_token.
  const base64Candidates = [...attempts]
  for (const candidate of base64Candidates) {
    const trimmed = candidate.trim()
    if (trimmed.startsWith('base64-')) {
      const base64 = trimmed.slice('base64-'.length)
      try {
        const decoded = Buffer.from(base64, 'base64').toString('utf8')
        if (decoded && !attempts.includes(decoded)) {
          attempts.push(decoded)
        }
      } catch {
        // ignore base64 errors
      }
    }
  }

  for (const candidate of attempts) {
    try {
      const parsed = JSON.parse(candidate)

      // Ancien format possible: [access_token, refresh_token, ...]
      if (Array.isArray(parsed) && typeof parsed[0] === 'string' && parsed[0].length > 0) {
        return parsed[0]
      }

      const token: unknown =
        parsed?.currentSession?.access_token ??
        parsed?.currentAccessToken ??
        parsed?.access_token ??
        parsed?.session?.access_token
      if (typeof token === 'string' && token.length > 0) {
        return token
      }
    } catch {
      // ignore JSON parse errors
    }
  }

  return undefined
}
