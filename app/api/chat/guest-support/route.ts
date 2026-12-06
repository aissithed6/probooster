import { NextResponse } from 'next/server'

import { getSupabaseAdmin } from '@/lib/supabase'

interface GuestSupportPayload {
  guestId?: string
  name?: string
  email?: string
  message?: string
  topic?: string
}

const MAX_MESSAGE_LENGTH = 4000

/**
 * Normalise une chaîne (trim + limite de taille).
 */
function asText(value: unknown, max = 200): string {
  return String(value ?? '').trim().slice(0, max)
}

/**
 * POST /api/chat/guest-support
 * Permet à un visiteur non connecté de laisser un message à l'assistance.
 *
 * Le message est enregistré comme ticket de support (`support_tickets`) que
 * l'équipe administrative retrouve dans sa boîte de support habituelle.
 * Fonctionne en ligne comme hors ligne : le visiteur revient quand il veut,
 * un conseiller répondra dès son retour.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as GuestSupportPayload | null

    const message = asText(body?.message, MAX_MESSAGE_LENGTH)
    if (message.length === 0) {
      return NextResponse.json({ error: 'Le message ne peut pas être vide.' }, { status: 400 })
    }

    const guestId = asText(body?.guestId, 64).replace(/[^a-zA-Z0-9_-]/g, '')
    const name = asText(body?.name, 120) || 'Visiteur'
    const email = asText(body?.email, 200) || `visiteur+${guestId || 'anonyme'}@probooster.guest`
    const topic = asText(body?.topic, 160)

    const supabase = getSupabaseAdmin()

    const { data, error } = await supabase
      .from('support_tickets')
      .insert({
        user_id: null,
        name,
        email,
        subject: topic || 'Demande via chat visiteur',
        message,
        department: 'chat_support',
        status: 'open',
        priority: 'medium',
        metadata: {
          source: 'guest_chat',
          guestId: guestId || null,
          topic: topic || null
        }
      })
      .select('id, created_at')
      .single()

    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? 'Envoi du message échoué.' }, { status: 500 })
    }

    return NextResponse.json({ data: { id: data.id, createdAt: data.created_at } }, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur inconnue.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
