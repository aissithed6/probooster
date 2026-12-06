'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, MessageCircle, X, Loader2, ShoppingBag } from 'lucide-react'
import { useChatContext } from '@/lib/chat-context-supabase'

interface SearchWithChatProps {
  placeholder?: string
  className?: string
  onSearch?: (query: string) => void
}

interface SearchResult {
  id: string
  type: 'seller' | 'product'
  name: string
  email?: string | null
  price?: string | null
  sellerName?: string | null
}

function formatPrice(value: unknown): string | null {
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount <= 0) return null
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(amount)} F CFA`
}

export const SearchWithChat: React.FC<SearchWithChatProps> = ({
  placeholder = 'Rechercher des produits, vendeurs...',
  className = '',
  onSearch
}) => {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const { createChatSession, openChatSession } = useChatContext()

  // Recherche réelle (vendeurs + produits) avec un léger debounce.
  useEffect(() => {
    const term = query.trim()
    if (term.length < 2) {
      setSearchResults([])
      setShowSuggestions(false)
      setIsLoading(false)
      return
    }

    let cancelled = false
    setIsLoading(true)

    const timer = window.setTimeout(async () => {
      try {
        const [vendorsRes, productsRes] = await Promise.all([
          fetch(`/api/catalog/vendors?search=${encodeURIComponent(term)}`, { method: 'GET' }),
          fetch(`/api/public/products/list?limit=5&search=${encodeURIComponent(term)}`, { method: 'GET' })
        ])

        const vendorsJson = await vendorsRes.json().catch(() => null)
        const productsJson = await productsRes.json().catch(() => null)

        const vendors = Array.isArray(vendorsJson?.data?.items) ? vendorsJson.data.items : []
        const products = Array.isArray(productsJson?.data?.items) ? productsJson.data.items : []

        const vendorResults: SearchResult[] = vendors.slice(0, 5).map((v: any) => ({
          id: String(v?.id ?? ''),
          type: 'seller',
          name: String(v?.name ?? v?.email ?? 'Vendeur'),
          email: v?.email ?? null
        }))

        const productResults: SearchResult[] = products.slice(0, 5).map((p: any) => ({
          id: String(p?.id ?? ''),
          type: 'product',
          name: String(p?.name ?? 'Produit'),
          price: formatPrice(p?.salePrice ?? p?.price),
          sellerName: p?.sellerName ?? null
        }))

        if (!cancelled) {
          setSearchResults([...vendorResults, ...productResults])
          setShowSuggestions(true)
        }
      } catch {
        if (!cancelled) {
          setSearchResults([])
          setShowSuggestions(true)
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }, 250)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query])

  const goToProductSearch = () => {
    const term = query.trim()
    if (term.length === 0) return
    router.push(`/products?search=${encodeURIComponent(term)}`)
    setShowSuggestions(false)
  }

  const handleSearch = () => {
    if (onSearch) onSearch(query)
    goToProductSearch()
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch()
  }

  const handleStartChat = async (sellerId: string, sellerName: string) => {
    const sessionId = await createChatSession(sellerId, sellerName, '/vendor-avatar.png')
    if (sessionId) openChatSession(sessionId)
    setShowSuggestions(false)
    setQuery('')
  }

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          className="pl-10 pr-4 py-2 bg-white border-gray-200 focus:border-orange-300 focus:ring-orange-200 transition-all duration-200"
        />
        {isLoading ? (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-gray-400" />
        ) : query ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </Button>
        ) : null}
      </div>

      {/* Suggestions de recherche avec chat */}
      {showSuggestions && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-xl z-50 max-h-96 overflow-y-auto">
          <div className="p-3 border-b border-gray-100">
            <h4 className="text-sm font-medium text-gray-900">Résultats de recherche</h4>
          </div>

          {searchResults.length === 0 ? (
            <div className="p-4 text-sm text-gray-500">
              Aucun vendeur ni produit trouvé pour « {query.trim()} ».
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {searchResults.map((result) =>
                result.type === 'seller' ? (
                  <div key={`seller-${result.id}`} className="p-3 hover:bg-gray-50 transition-colors duration-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-orange-100 to-orange-200 rounded-full flex items-center justify-center">
                          <span className="text-sm font-semibold text-orange-700">{result.name.charAt(0)}</span>
                        </div>
                        <div>
                          <h5 className="font-medium text-gray-900">{result.name}</h5>
                          <p className="text-xs text-gray-500">Vendeur</p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleStartChat(result.id, result.name)}
                        className="bg-orange-600 hover:bg-orange-700 text-white"
                      >
                        <MessageCircle className="w-4 h-4 mr-1" />
                        Chat
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div key={`product-${result.id}`} className="p-3 hover:bg-gray-50 transition-colors duration-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center">
                          <ShoppingBag className="w-4 h-4 text-blue-700" />
                        </div>
                        <div>
                          <h5 className="font-medium text-gray-900">{result.name}</h5>
                          <p className="text-xs text-gray-500">
                            {[result.price, result.sellerName].filter(Boolean).join(' • ') || 'Produit'}
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={goToProductSearch}
                        className="border-orange-200 text-orange-600 hover:bg-orange-50"
                      >
                        Voir
                      </Button>
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {searchResults.length > 0 && (
            <button
              type="button"
              onClick={goToProductSearch}
              className="w-full border-t border-gray-100 p-3 text-center text-sm font-medium text-orange-600 hover:bg-orange-50"
            >
              Voir tous les résultats pour « {query.trim()} »
            </button>
          )}
        </div>
      )}
    </div>
  )
}
