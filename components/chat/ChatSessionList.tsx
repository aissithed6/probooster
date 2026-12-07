'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useChatContext } from '@/lib/chat-context-supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MessageCircle, Search, Plus, LifeBuoy, Loader2, ChevronRight } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { ChatService } from '@/lib/services/chat-service'
import { useSupportStatus } from '@/lib/hooks/use-support-status'
import { formatNextOpening } from '@/lib/utils/support-hours'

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

interface ChatSessionListProps {
  onSelectSession?: () => void
}

const ALL_CATEGORIES = 'all'

export const ChatSessionList: React.FC<ChatSessionListProps> = ({ onSelectSession }) => {
  const { user } = useAuth()
  const {
    chatSessions,
    activeChatSession,
    openChatSession,
    createChatSession,
    searchQuery,
    setSearchQuery
  } = useChatContext()

  const { toast } = useToast()
  const { config: supportConfig, status: supportStatus } = useSupportStatus()

  const canStartNewChat = user?.role === 'client'
  const canContactSupport = user?.role === 'client' || user?.role === 'vendor'

  const [isVendorPickerOpen, setIsVendorPickerOpen] = useState(false)
  const [vendorSearch, setVendorSearch] = useState('')
  const [vendors, setVendors] = useState<VendorItem[]>([])
  const [isLoadingVendors, setIsLoadingVendors] = useState(false)
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(ALL_CATEGORIES)
  const [isLoadingCategories, setIsLoadingCategories] = useState(false)
  const [isStartingSupport, setIsStartingSupport] = useState(false)

  const nextOpeningLabel = useMemo(
    () => formatNextOpening(supportStatus.nextOpenAt, supportConfig.timezone),
    [supportStatus.nextOpenAt, supportConfig.timezone]
  )

  /**
   * Charge les catégories de produits actives pour le filtre du sélecteur de vendeurs.
   */
  const loadCategories = async () => {
    setIsLoadingCategories(true)
    try {
      const res = await fetch('/api/catalog/categories', { method: 'GET', cache: 'no-store' })
      const json = await res.json().catch(() => null)
      const items = (json?.data?.items ?? []) as Array<{ id?: string; name?: string }>
      setCategories(
        items
          .map((c) => ({ id: String(c?.id ?? '').trim(), name: String(c?.name ?? '').trim() }))
          .filter((c) => c.id && c.name)
      )
    } catch (error) {
      console.error('Erreur loadCategories:', error)
      setCategories([])
    } finally {
      setIsLoadingCategories(false)
    }
  }

  /**
   * Charge la liste des vendeurs réels (UUID) depuis la DB via la route serveur.
   * Un filtre par catégorie de produit est appliqué si fourni.
   * `search` sert aussi de recherche produit (paramètre `product`) dès 2 caractères.
   */
  const loadVendors = async (search: string, categoryId: string) => {
    setIsLoadingVendors(true)
    try {
      const url = new URL('/api/catalog/vendors', window.location.origin)
      const q = search.trim()
      if (q.length > 0) {
        url.searchParams.set('search', q)
      }
      if (q.length >= 2) {
        url.searchParams.set('product', q)
      }
      if (categoryId && categoryId !== ALL_CATEGORIES) {
        url.searchParams.set('categoryId', categoryId)
      }

      const res = await fetch(url.toString(), { method: 'GET' })
      const json = await res.json().catch(() => null)
      const items = (json?.data?.items ?? []) as VendorItem[]
      setVendors(Array.isArray(items) ? items : [])
    } catch (error) {
      console.error('Erreur loadVendors:', error)
      setVendors([])
      toast({
        title: 'Erreur',
        description: "Impossible de charger la liste des vendeurs.",
        variant: 'destructive'
      })
    } finally {
      setIsLoadingVendors(false)
    }
  }

  /**
   * Ouvre le sélecteur de vendeurs réels pour démarrer une nouvelle conversation.
   * Règle métier: seul le client peut démarrer une nouvelle conversation.
   */
  const handleNewChat = async () => {
    if (!canStartNewChat) return
    setIsVendorPickerOpen(true)
  }

  /**
   * Démarre une conversation réelle avec un vendeur (UUID).
   */
  const handleSelectVendor = async (vendor: VendorItem) => {
    const sellerId = String(vendor?.id ?? '').trim()
    const sellerName = String(vendor?.name ?? vendor?.email ?? 'Vendeur').trim()

    const sessionId = await createChatSession(sellerId, sellerName)
    if (sessionId) {
      openChatSession(sessionId)
      onSelectSession?.()
      setIsVendorPickerOpen(false)
    }
  }

  /**
   * Ouvre la conversation avec le service Assistance.
   * Disponible pour les clients et les vendeurs ; le message peut être laissé
   * même hors des horaires d'ouverture (réponse au retour des conseillers).
   */
  const handleContactSupport = async () => {
    if (!canContactSupport || isStartingSupport) return
    setIsStartingSupport(true)
    try {
      const admin = await ChatService.getSystemAdmin(user?.id)
      if (!admin?.id) {
        toast({
          title: 'Assistance indisponible',
          description: "Le service assistance n'est pas joignable pour le moment. Réessayez plus tard.",
          variant: 'destructive'
        })
        return
      }

      const sessionId = await createChatSession(admin.id, 'Support Probooster')
      if (sessionId) {
        openChatSession(sessionId)
        onSelectSession?.()
      }
    } catch (error) {
      console.error('Erreur handleContactSupport:', error)
      toast({
        title: 'Erreur',
        description: "Impossible d'ouvrir la conversation avec l'assistance.",
        variant: 'destructive'
      })
    } finally {
      setIsStartingSupport(false)
    }
  }

  useEffect(() => {
    if (!isVendorPickerOpen) return
    void loadCategories()
    void loadVendors('', ALL_CATEGORIES)
  }, [isVendorPickerOpen])

  useEffect(() => {
    if (!isVendorPickerOpen) return
    const t = setTimeout(() => {
      void loadVendors(vendorSearch, selectedCategoryId)
    }, 250)
    return () => clearTimeout(t)
  }, [vendorSearch, selectedCategoryId, isVendorPickerOpen])

  const filteredSessions = chatSessions.filter(session =>
    session.sellerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    session.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="flex h-full min-h-0 w-full flex-col border-r-0 border-gray-200 bg-white md:w-80 md:border-r">
      {/* En-tête */}
      <div className="shrink-0 border-b border-gray-200 p-3 sm:p-4">
        <div className="mb-3 flex items-center justify-between sm:mb-4">
          <h2 className="text-base font-semibold text-gray-900 sm:text-lg">Conversations</h2>
          {canStartNewChat && (
            <Button
              size="icon"
              onClick={handleNewChat}
              aria-label="Commencer une nouvelle conversation"
              className="h-10 w-10 rounded-xl bg-[#ff6600] text-white hover:bg-[#e55a00]"
            >
              <Plus className="w-4 h-4" />
            </Button>
          )}
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Rechercher des conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Accès rapide au service Assistance */}
        {canContactSupport && (
          <div className="mt-3 overflow-hidden rounded-xl border border-orange-100 bg-orange-50/60">
            <button
              type="button"
              onClick={() => void handleContactSupport()}
              disabled={isStartingSupport}
              className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-orange-100/70 disabled:opacity-70"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff6600] text-white">
                {isStartingSupport ? <Loader2 className="h-5 w-5 animate-spin" /> : <LifeBuoy className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-gray-900">Contacter l&apos;assistance</div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className={`inline-block h-2 w-2 rounded-full ${supportStatus.online ? 'bg-green-500' : 'bg-gray-400'}`} />
                  <span className={supportStatus.online ? 'text-green-700' : 'text-gray-500'}>
                    {supportStatus.disabled
                      ? 'Service momentanément indisponible'
                      : supportStatus.online
                        ? 'En ligne maintenant'
                        : nextOpeningLabel
                          ? `Hors ligne · de retour ${nextOpeningLabel}`
                          : 'Hors ligne'}
                  </span>
                </div>
              </div>
              {!isStartingSupport && <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />}
            </button>
            {!supportStatus.online && !supportStatus.disabled && (
              <p className="border-t border-orange-100 px-3 py-2 text-[11px] leading-snug text-gray-600">
                {supportStatus.message}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Liste des conversations */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="p-2">
          {filteredSessions.length === 0 ? (
            <div className="text-center py-8">
              <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">
                {searchQuery ? 'Aucune conversation trouvée' : 'Aucune conversation'}
              </p>
              {!searchQuery && canStartNewChat && (
                <Button variant="outline" size="sm" onClick={handleNewChat} className="mt-3">
                  Commencer une conversation
                </Button>
              )}
            </div>
          ) : (
            filteredSessions.map((session) => (
              <button
                type="button"
                key={session.id}
                onClick={() => {
                  openChatSession(session.id)
                  onSelectSession?.()
                }}
                aria-current={activeChatSession?.id === session.id ? 'true' : undefined}
                className={`w-full rounded-xl p-3 text-left transition-colors ${
                  activeChatSession?.id === session.id
                    ? 'border border-orange-200 bg-orange-50'
                    : 'border border-transparent hover:bg-gray-50'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={session.sellerAvatar} />
                    <AvatarFallback className="bg-orange-100 text-orange-600">
                      {session.sellerName.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-gray-900 truncate">
                        {session.sellerName}
                      </h4>
                      {session.unreadCount > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {session.unreadCount}
                        </Badge>
                      )}
                    </div>
                    
                    <p className="text-sm text-gray-500 mt-1 break-words line-clamp-2">
                      {session.lastMessage || 'Aucun message'}
                    </p>
                    
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-400">
                        {session.lastMessageTime ? new Date(session.lastMessageTime).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short'
                        }) : ''}
                      </span>
                      
                      {session.isActive && (
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {canStartNewChat && (
        <Dialog open={isVendorPickerOpen} onOpenChange={setIsVendorPickerOpen}>
          <DialogContent className="z-[10001] w-[calc(100vw_-_2rem)] max-w-md">
            <DialogHeader>
              <DialogTitle>Choisir un vendeur</DialogTitle>
              <DialogDescription>
                Recherchez un produit (ex. iPhone, robe) ou un vendeur. Les vendeurs qui proposent le produit apparaissent en premier.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-600">Catégorie de produit</label>
                <Select
                  value={selectedCategoryId}
                  onValueChange={(value) => setSelectedCategoryId(value)}
                  disabled={isLoadingCategories}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={isLoadingCategories ? 'Chargement des catégories...' : 'Toutes les catégories'} />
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
              </div>

              <Input
                placeholder="Produit, vendeur ou email..."
                value={vendorSearch}
                onChange={(e) => setVendorSearch(e.target.value)}
              />

              <div className="border rounded-md">
                <div className="h-64 overflow-y-auto">
                  <div className="p-2">
                    {isLoadingVendors ? (
                      <div className="text-sm text-gray-500 p-2">Chargement...</div>
                    ) : vendors.length === 0 ? (
                      <div className="text-sm text-gray-500 p-2">
                        Aucun vendeur trouvé{selectedCategoryId !== ALL_CATEGORIES ? ' pour cette catégorie' : ''}
                      </div>
                    ) : (
                      vendors.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => void handleSelectVendor(v)}
                          className="w-full text-left p-2 rounded hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <div className="min-w-0">
                              <div className="font-medium text-gray-900 truncate">
                                {v.name || v.email || 'Vendeur'}
                              </div>
                              {v.email && (
                                <div className="text-xs text-gray-500 truncate">{v.email}</div>
                              )}
                              {v.matchedProducts && v.matchedProducts.length > 0 && (
                                <div className="text-xs text-orange-700 truncate">
                                  Produits : {v.matchedProducts.join(' · ')}
                                </div>
                              )}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
