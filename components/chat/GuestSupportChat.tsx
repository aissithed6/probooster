'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LifeBuoy, Store, Send, LogIn, Lock, Loader2, CheckCircle2, ShieldAlert } from 'lucide-react'
import { useSupportStatus } from '@/lib/hooks/use-support-status'
import { formatNextOpening } from '@/lib/utils/support-hours'

const ALL_CATEGORIES = 'all'
const GUEST_ID_KEY = 'pb_guest_chat_id'
const GUEST_MESSAGES_KEY = 'pb_guest_chat_messages'
const GUEST_PROFILE_KEY = 'pb_guest_profile'

interface VendorItem {
  id: string
  name: string | null
  email: string | null
  matchedProducts?: string[]
}

interface CategoryItem {
  id: string
  name: string
}

interface GuestMessage {
  id: string
  role: 'guest' | 'system'
  content: string
  createdAt: string
}

function getGuestId(): string {
  if (typeof window === 'undefined') return ''
  try {
    const existing = window.localStorage.getItem(GUEST_ID_KEY)
    if (existing && existing.trim().length > 0) return existing
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`
    window.localStorage.setItem(GUEST_ID_KEY, generated)
    return generated
  } catch {
    return `guest-${Date.now()}`
  }
}

/**
 * Interface de chat pour les visiteurs non connectés.
 * - Discuter avec le service Assistance (message transmis à l'équipe).
 * - Parcourir les vendeurs par catégorie de produit (la discussion requiert la connexion).
 * - Rappel récurrent de se connecter pour débloquer toutes les fonctionnalités.
 */
export const GuestSupportChat: React.FC = () => {
  const { config: supportConfig, status: supportStatus } = useSupportStatus()

  const [guestId, setGuestId] = useState('')
  const [messages, setMessages] = useState<GuestMessage[]>([])
  const [draft, setDraft] = useState('')
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(ALL_CATEGORIES)
  const [productQuery, setProductQuery] = useState('')
  const [vendors, setVendors] = useState<VendorItem[]>([])
  const [isLoadingVendors, setIsLoadingVendors] = useState(false)
  const [selectedVendor, setSelectedVendor] = useState<VendorItem | null>(null)

  const scrollRef = useRef<HTMLDivElement>(null)

  const nextOpeningLabel = useMemo(
    () => formatNextOpening(supportStatus.nextOpenAt, supportConfig.timezone),
    [supportStatus.nextOpenAt, supportConfig.timezone]
  )

  // Initialisation: identifiant visiteur + historique local
  useEffect(() => {
    setGuestId(getGuestId())
    try {
      const rawMessages = window.localStorage.getItem(GUEST_MESSAGES_KEY)
      if (rawMessages) {
        const parsed = JSON.parse(rawMessages)
        if (Array.isArray(parsed)) setMessages(parsed as GuestMessage[])
      }
      const rawProfile = window.localStorage.getItem(GUEST_PROFILE_KEY)
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile)
        if (parsed?.name) setGuestName(String(parsed.name))
        if (parsed?.email) setGuestEmail(String(parsed.email))
      }
    } catch {
      // ignore
    }
  }, [])

  // Persistance de l'historique local
  useEffect(() => {
    if (!guestId) return
    try {
      window.localStorage.setItem(GUEST_MESSAGES_KEY, JSON.stringify(messages.slice(-50)))
    } catch {
      // ignore
    }
  }, [messages, guestId])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  // Chargement des catégories (une fois)
  useEffect(() => {
    ;(async () => {
      try {
        const res = await fetch('/api/catalog/categories', { method: 'GET', cache: 'no-store' })
        const json = await res.json().catch(() => null)
        const items = (json?.data?.items ?? []) as Array<{ id?: string; name?: string }>
        setCategories(
          items
            .map((c) => ({ id: String(c?.id ?? '').trim(), name: String(c?.name ?? '').trim() }))
            .filter((c) => c.id && c.name)
        )
      } catch {
        setCategories([])
      }
    })()
  }, [])

  // Chargement des vendeurs selon la catégorie (onglet vendeurs)
  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      setIsLoadingVendors(true)
      ;(async () => {
        try {
          const url = new URL('/api/catalog/vendors', window.location.origin)
          if (selectedCategoryId !== ALL_CATEGORIES) {
            url.searchParams.set('categoryId', selectedCategoryId)
          }
          const q = productQuery.trim()
          if (q.length >= 2) {
            url.searchParams.set('product', q)
            url.searchParams.set('search', q)
          }
          const res = await fetch(url.toString(), { method: 'GET' })
          const json = await res.json().catch(() => null)
          const items = (json?.data?.items ?? []) as VendorItem[]
          if (!cancelled) setVendors(Array.isArray(items) ? items : [])
        } catch {
          if (!cancelled) setVendors([])
        } finally {
          if (!cancelled) setIsLoadingVendors(false)
        }
      })()
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [selectedCategoryId, productQuery])

  const persistProfile = (name: string, email: string) => {
    try {
      window.localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify({ name, email }))
    } catch {
      // ignore
    }
  }

  const handleSend = async () => {
    const content = draft.trim()
    if (!content || isSending) return

    setIsSending(true)
    setSendError(null)

    // Message optimiste
    const optimistic: GuestMessage = {
      id: `local-${Date.now()}`,
      role: 'guest',
      content,
      createdAt: new Date().toISOString()
    }
    setMessages((prev) => [...prev, optimistic])
    setDraft('')
    persistProfile(guestName.trim(), guestEmail.trim())

    try {
      const res = await fetch('/api/chat/guest-support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestId,
          name: guestName.trim(),
          email: guestEmail.trim(),
          message: content,
          topic: 'Assistance (visiteur)'
        })
      })

      const json = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error((json as any)?.error ?? 'Envoi échoué')
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `system-${Date.now()}`,
          role: 'system',
          content: supportStatus.online
            ? 'Votre message a été transmis à un conseiller. Restez connecté (créez un compte) pour suivre la réponse en temps réel.'
            : 'Votre message a bien été enregistré. Nos conseillers vous répondront dès leur retour.',
          createdAt: new Date().toISOString()
        }
      ])
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'Envoi échoué')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-gray-50">
      {/* Rappel de connexion récurrent */}
      <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
          <p className="flex-1 text-xs text-amber-800">
            Vous êtes en <strong>mode visiteur</strong>. Connectez-vous pour discuter avec les vendeurs, suivre vos commandes
            et retrouver vos conversations.
          </p>
          <Link
            href="/auth/login"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#ff6600] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#e55a00]"
          >
            <LogIn className="h-3.5 w-3.5" />
            Se connecter
          </Link>
        </div>
      </div>

      <Tabs defaultValue="support" className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 border-b border-gray-200 bg-white px-4 pt-3">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="support" className="gap-2">
              <LifeBuoy className="h-4 w-4" />
              Assistance
            </TabsTrigger>
            <TabsTrigger value="vendors" className="gap-2">
              <Store className="h-4 w-4" />
              Vendeurs
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Onglet Assistance */}
        <TabsContent value="support" className="flex min-h-0 flex-1 flex-col data-[state=active]:flex">
          <div className="flex items-center gap-2 border-b border-gray-200 bg-white px-4 py-2 text-xs">
            <span className={`inline-block h-2 w-2 rounded-full ${supportStatus.online ? 'bg-green-500' : 'bg-gray-400'}`} />
            <span className={supportStatus.online ? 'text-green-700' : 'text-gray-500'}>
              {supportStatus.disabled
                ? 'Service momentanément indisponible'
                : supportStatus.online
                  ? 'Assistance en ligne'
                  : nextOpeningLabel
                    ? `Hors ligne · de retour ${nextOpeningLabel}`
                    : 'Hors ligne'}
            </span>
          </div>

          <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
              {supportStatus.online
                ? supportStatus.message
                : `${supportStatus.message} Vous pouvez tout de même laisser votre message ci-dessous.`}
            </div>

            {messages.map((m) => (
              <div key={m.id} className={m.role === 'guest' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={
                    m.role === 'guest'
                      ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-[#ff6600] px-3.5 py-2 text-sm text-white'
                      : 'max-w-[85%] rounded-2xl rounded-bl-sm border border-gray-200 bg-white px-3.5 py-2 text-sm text-gray-700'
                  }
                >
                  {m.content}
                </div>
              </div>
            ))}
          </div>

          {/* Champs optionnels de contact */}
          <div className="grid grid-cols-2 gap-2 border-t border-gray-200 bg-white px-4 pt-2">
            <Input
              placeholder="Votre nom (optionnel)"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="h-9 text-sm"
            />
            <Input
              type="email"
              placeholder="Votre email (optionnel)"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              className="h-9 text-sm"
            />
          </div>

          {sendError && (
            <p className="border-t border-red-100 bg-red-50 px-4 py-1.5 text-xs text-red-600">{sendError}</p>
          )}

          <div className="flex items-end gap-2 border-t border-gray-200 bg-white p-3">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void handleSend()
                }
              }}
              placeholder="Écrivez votre message à l'assistance..."
              rows={2}
              className="min-h-[44px] resize-none"
            />
            <Button
              onClick={() => void handleSend()}
              disabled={isSending || draft.trim().length === 0}
              className="h-11 shrink-0 bg-[#ff6600] text-white hover:bg-[#e55a00]"
              aria-label="Envoyer le message"
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
          <p className="border-t border-gray-100 bg-white px-4 py-1.5 text-center text-[11px] text-gray-400">
            Astuce : connectez-vous pour une réponse en temps réel et un historique conservé.
          </p>
        </TabsContent>

        {/* Onglet Vendeurs */}
        <TabsContent value="vendors" className="flex min-h-0 flex-1 flex-col data-[state=active]:flex">
          <div className="shrink-0 space-y-2 border-b border-gray-200 bg-white px-4 py-3">
            <label className="text-xs font-medium text-gray-600">Filtrer par catégorie de produit</label>
            <Select value={selectedCategoryId} onValueChange={(value) => setSelectedCategoryId(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Toutes les catégories" />
              </SelectTrigger>
              <SelectContent className="z-[10002] max-h-72">
                <SelectItem value={ALL_CATEGORIES}>Toutes les catégories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Rechercher un produit (ex. téléphone, robe)..."
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              className="h-9 text-sm"
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {isLoadingVendors ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Chargement des vendeurs...
              </div>
            ) : vendors.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Aucun vendeur trouvé{selectedCategoryId !== ALL_CATEGORIES ? ' pour cette catégorie' : ''}.
              </p>
            ) : (
              <div className="space-y-2">
                {vendors.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVendor(v)}
                    className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 text-left transition-colors hover:border-orange-200 hover:bg-orange-50"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-sm font-semibold text-orange-600">
                      {(v.name || v.email || 'V').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-gray-900">{v.name || v.email || 'Vendeur'}</div>
                      {v.matchedProducts && v.matchedProducts.length > 0 ? (
                        <div className="truncate text-xs text-orange-700">Produits : {v.matchedProducts.join(' · ')}</div>
                      ) : (
                        v.email && <div className="truncate text-xs text-gray-500">{v.email}</div>
                      )}
                    </div>
                    <Lock className="h-4 w-4 shrink-0 text-gray-300" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedVendor && (
            <div className="shrink-0 border-t border-orange-200 bg-orange-50 p-4">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    Connectez-vous pour discuter avec {selectedVendor.name || selectedVendor.email || 'ce vendeur'}
                  </p>
                  <p className="mt-1 text-xs text-gray-600">
                    La messagerie avec les vendeurs est réservée aux membres. Créez un compte gratuit pour envoyer des messages,
                    partager des produits et suivre vos échanges.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Link
                      href="/auth/login"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#ff6600] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e55a00]"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      Se connecter
                    </Link>
                    <Button variant="outline" size="sm" onClick={() => setSelectedVendor(null)}>
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                      Compris
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
