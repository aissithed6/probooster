"use client"

import { useEffect, useMemo, useState } from "react"
import { 
  Users, 
  ShoppingBag, 
  Star, 
  Truck, 
  Crown, 
  MessageCircle, 
  ArrowRight, 
  CheckCircle, 
  Sparkles, 
  TrendingUp, 
  Heart, 
  Search, 
  Filter,
  Award,
  Shield,
  Zap
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import AutoScrollRail from "@/components/ui/auto-scroll-rail"
// Import supprimé - remplacé par le nouveau système de chat global
import { useRouter } from "next/navigation"
import { useVendorPresence } from "@/lib/hooks/use-vendor-presence"
import { useVendorSummary } from "@/lib/hooks/use-vendor-summary"

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * Construit des initiales à partir d'un nom.
 */
function buildInitials(name: string): string {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
  return parts.map((p) => p.slice(0, 1).toUpperCase()).join('') || 'VP'
}

/**
 * Carte vendeur (UI existante) avec présence + résumé vendeur dynamiques.
 */
function FeaturedSellerCard({
  seller,
  index,
  onViewProducts,
  onOpenChat
}: {
  seller: any
  index: number
  onViewProducts: (s: any) => void
  onOpenChat: (s: any) => void
}) {
  const vendorId = typeof seller?.id === 'string' ? String(seller.id).trim() : ''
  const resolvedVendorId = UUID_REGEX.test(vendorId) ? vendorId : ''

  const { isOnline } = useVendorPresence(resolvedVendorId)
  const { summary } = useVendorSummary(resolvedVendorId)
  const specialties = Array.isArray(seller?.specialties)
    ? seller.specialties.map((item: unknown) => String(item ?? "").trim()).filter(Boolean)
    : []

  const isSellerOnline = isOnline === true

  const responseTimeLabel = (() => {
    const secs = summary?.avgResponseSeconds
    if (typeof secs !== 'number') return seller?.responseTime || ''
    const minutes = Math.max(1, Math.round(secs / 60))
    if (minutes < 60) return `~${minutes} min`
    const hours = Math.round(minutes / 60)
    return `~${hours} h`
  })()

  const ratingValue = typeof summary?.averageRating === 'number' ? summary.averageRating : seller?.rating
  const reviewsValue = typeof summary?.reviewCount === 'number' ? summary.reviewCount : seller?.reviews

  return (
    <Card
      key={seller.id}
      className="group hover:shadow-2xl transition-all duration-500 hover:-translate-y-3 cursor-pointer border-0 shadow-lg relative overflow-hidden animate-fade-in-up bg-white"
      style={{ animationDelay: `${(index + 1) * 0.1}s` }}
    >
      {/* Animated Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-50 via-yellow-50 to-pink-50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

      {/* Decorative Elements */}
      <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-orange-200 to-yellow-200 rounded-full opacity-0 group-hover:opacity-20 transition-opacity duration-500 transform translate-x-10 -translate-y-10"></div>
      <div className="absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-br from-purple-200 to-pink-200 rounded-full opacity-0 group-hover:opacity-20 transition-opacity duration-500 transform -translate-x-8 translate-y-8"></div>

      <CardHeader className="relative z-10 p-4 pb-4 sm:p-6 sm:pb-6">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <Avatar className="h-16 w-16 ring-4 ring-white shadow-lg transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20">
              <AvatarImage src={seller.avatar} alt={seller.name} />
              <AvatarFallback className={`text-white font-bold text-xl ${seller.avatarColor} shadow-lg`}>
                {seller.initials}
              </AvatarFallback>
            </Avatar>
            {isSellerOnline && (
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-4 border-white animate-pulse shadow-lg"></div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <h3
                className="min-w-0 break-words text-lg font-bold transition-colors duration-300 group-hover:text-[#ff6600] sm:text-xl"
                onClick={() => onViewProducts(seller)}
              >
                {seller.name}
              </h3>
            {seller.badge ? (
              <Badge className={`shrink-0 text-white text-xs font-semibold ${seller.badgeColor} shadow-lg px-2 py-1`}>
                {seller.badge}
              </Badge>
            ) : null}
            </div>
            <p className="text-sm text-gray-600 font-medium break-words">{seller.category}</p>
            <p className="text-xs text-gray-500 mt-1 break-words">{seller.description}</p>
            <p className={`text-xs font-semibold mt-1 ${isSellerOnline ? 'text-green-700' : 'text-gray-500'}`}>
              {isSellerOnline ? 'En ligne' : 'Hors ligne'}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative z-10 space-y-4 p-4 pt-0 sm:space-y-6 sm:p-6 sm:pt-0">
        {/* Rating with Enhanced Design */}
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-yellow-200 bg-gradient-to-r from-yellow-50 to-orange-50 p-3 sm:p-4">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 sm:h-5 sm:w-5 ${i < Math.floor(Number(ratingValue ?? 0)) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                />
              ))}
            </div>
            <span className="min-w-0 text-xs font-semibold text-gray-700 sm:text-sm">
              {Number(ratingValue ?? 0).toFixed(1)} ({Number(reviewsValue ?? 0)} avis)
            </span>
          </div>
          <div className="text-right">
            <div className="text-xl font-bold text-[#ff6600] sm:text-2xl">{Number(ratingValue ?? 0).toFixed(1)}</div>
            <div className="text-xs text-gray-500">Note globale</div>
          </div>
        </div>

        {/* Enhanced Stats Grid */}
        <div className="grid grid-cols-2 gap-2 sm:gap-4">
          <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 to-purple-50 p-3 text-center transition-all duration-300 hover:shadow-md sm:p-4">
            <div className="mb-1 text-xl font-bold text-blue-600 sm:text-2xl">{Number(seller.products ?? 0).toLocaleString('fr-FR')}</div>
            <div className="text-xs text-gray-600 font-medium">Produits</div>
            <div className="w-8 h-1 bg-blue-200 rounded-full mx-auto mt-2"></div>
          </div>
          <div className="rounded-xl border border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 p-3 text-center transition-all duration-300 hover:shadow-md sm:p-4">
            <div className="mb-1 text-xl font-bold text-green-600 sm:text-2xl">{Number(seller.sales ?? 0).toLocaleString('fr-FR')}</div>
            <div className="text-xs text-gray-600 font-medium">Ventes</div>
            <div className="w-8 h-1 bg-green-200 rounded-full mx-auto mt-2"></div>
          </div>
        </div>

        {/* Specialties with Enhanced Design */}
        {specialties.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-700 flex items-center">
            <Award className="h-4 w-4 mr-2 text-[#ff6600]" />
            Spécialités
          </h4>
          <div className="flex flex-wrap gap-2">
            {specialties.map((specialty: string, idx: number) => (
              <Badge
                key={idx}
                variant="outline"
                className="text-xs bg-white/90 border-orange-200 text-orange-600 hover:bg-orange-50 transition-colors font-medium px-3 py-1"
              >
                {specialty}
              </Badge>
            ))}
          </div>
        </div>
        )}

        {/* Response and Delivery Time with Enhanced Design */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-gray-200 bg-gradient-to-r from-gray-50 to-blue-50 p-3 sm:gap-4 sm:p-4">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 sm:h-8 sm:w-8">
              <MessageCircle className="h-4 w-4 text-blue-600" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-gray-500">Réponse</div>
              <div className="break-words text-xs font-semibold text-gray-700 sm:text-sm">{responseTimeLabel}</div>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 sm:h-8 sm:w-8">
              <Truck className="h-4 w-4 text-green-600" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-gray-500">Livraison</div>
              <div className="break-words text-xs font-semibold text-gray-700 sm:text-sm">{seller.deliveryTime || '—'}</div>
            </div>
          </div>
        </div>

        {/* Enhanced Action Buttons */}
        <div className="flex gap-2 pt-2 sm:gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChat(seller)}
            className="group min-w-0 flex-1 border-blue-200 px-2 text-xs font-medium text-blue-600 transition-all duration-300 hover:border-blue-300 hover:bg-blue-50 sm:px-4 sm:text-sm"
          >
            <MessageCircle className="mr-1 h-4 w-4 shrink-0 transition-transform duration-300 group-hover:scale-110 sm:mr-2" />
            Chat
          </Button>
          <Button
            asChild
            size="sm"
            className="min-w-0 flex-1 bg-gradient-to-r from-[#ff6600] to-orange-500 px-2 text-xs font-medium text-white shadow-lg transition-all duration-300 hover:from-orange-600 hover:to-[#ff6600] sm:px-4 sm:text-sm"
          >
            <Link href={`/seller/${encodeURIComponent(String(seller.id))}`} prefetch>
              Voir
              <ArrowRight className="ml-1 h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1 sm:ml-2" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

const AVATAR_COLORS = [
  "bg-purple-500",
  "bg-pink-500",
  "bg-blue-500",
  "bg-green-500",
  "bg-orange-500",
  "bg-red-500"
]

function avatarColorFor(id: string): string {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) hash = (hash + id.charCodeAt(i)) % AVATAR_COLORS.length
  return AVATAR_COLORS[hash]
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`
  if (hours >= 48 && Math.abs(hours / 24 - Math.round(hours / 24)) < 0.05) {
    return `${Math.round(hours / 24)} j`
  }
  const rounded = hours >= 10 ? Math.round(hours) : Math.round(hours * 10) / 10
  return `${String(rounded).replace(".", ",")}h`
}

type DirectorySeller = {
  id: string
  name: string
  slug: string
  initials: string
  avatar: string
  category: string
  description: string
  specialties: string[]
  products: number
  sales: number
  rating: number
  reviews: number
  isVerified: boolean
  badge: string
  badgeColor: string
  avatarColor: string
  responseTime: string
  deliveryTime: string
  deliveryHours: number | null
}

export default function SellersPage() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [directorySellers, setDirectorySellers] = useState<DirectorySeller[]>([])
  const [isDirectoryLoading, setIsDirectoryLoading] = useState(true)
  const [directoryError, setDirectoryError] = useState("")

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        const res = await fetch("/api/public/vendors/directory", { method: "GET", cache: "no-store" })
        const json = await res.json().catch(() => null)
        const raw = Array.isArray(json?.data?.vendors) ? json.data.vendors : []
        const parsed: DirectorySeller[] = raw
          .map((v: any) => {
            const id = String(v?.id ?? "").trim()
            if (!UUID_REGEX.test(id)) return null
            const name = String(v?.name ?? "").trim() || "Boutique"
            const isVerified = Boolean(v?.isVerified)
            const deliveryHoursRaw = Number(v?.deliveryHours)
            return {
              id,
              name,
              slug: String(v?.slug ?? "").trim() || id,
              initials: buildInitials(name),
              avatar: String(v?.avatar ?? "").trim() || "/placeholder-user.jpg",
              category: String(v?.category ?? "").trim() || "Boutique",
              description: String(v?.description ?? "").trim() || "Boutique partenaire Probooster",
              specialties: Array.isArray(v?.specialties) ? v.specialties.map((s: any) => String(s ?? "").trim()).filter(Boolean) : [],
              products: Number.isFinite(Number(v?.products)) ? Math.max(0, Number(v.products)) : 0,
              sales: Number.isFinite(Number(v?.sales)) ? Math.max(0, Number(v.sales)) : 0,
              rating: Number.isFinite(Number(v?.rating)) ? Math.max(0, Number(v.rating)) : 0,
              reviews: Number.isFinite(Number(v?.reviews)) ? Math.max(0, Math.floor(Number(v.reviews))) : 0,
              isVerified,
              badge: isVerified ? "Vérifié" : "",
              badgeColor: isVerified ? "bg-green-500" : "bg-gray-500",
              avatarColor: avatarColorFor(id),
              responseTime: "",
              deliveryTime: String(v?.deliveryTime ?? "").trim(),
              deliveryHours: Number.isFinite(deliveryHoursRaw) && deliveryHoursRaw > 0 ? deliveryHoursRaw : null
            }
          })
          .filter(Boolean) as DirectorySeller[]

        if (!cancelled) {
          setDirectorySellers(parsed)
          setDirectoryError(res.ok ? "" : "Impossible de charger les vendeurs.")
        }
      } catch {
        if (!cancelled) {
          setDirectorySellers([])
          setDirectoryError("Impossible de charger les vendeurs.")
        }
      } finally {
        if (!cancelled) setIsDirectoryLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const categoryOptions = useMemo(() => {
    const set = new Set<string>()
    for (const seller of directorySellers) {
      if (seller.category && seller.category !== "Boutique") set.add(seller.category)
      for (const specialty of seller.specialties) set.add(specialty)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"))
  }, [directorySellers])

  const filteredSellers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return directorySellers.filter((seller) => {
      const haystack = [seller.name, seller.category, seller.description, ...seller.specialties].join(" ").toLowerCase()
      const matchesSearch = !query || haystack.includes(query)
      const matchesCategory =
        selectedCategory === "all" ||
        seller.category === selectedCategory ||
        seller.specialties.includes(selectedCategory)
      return matchesSearch && matchesCategory
    })
  }, [directorySellers, searchQuery, selectedCategory])

  const stats = useMemo(() => {
    const vendorsCount = filteredSellers.length
    const productsCount = filteredSellers.reduce((acc, seller) => acc + seller.products, 0)
    const reviewCount = filteredSellers.reduce((acc, seller) => acc + seller.reviews, 0)
    const weighted = filteredSellers.reduce((acc, seller) => acc + seller.rating * seller.reviews, 0)
    const avgRating = reviewCount > 0
      ? weighted / reviewCount
      : vendorsCount > 0
        ? filteredSellers.reduce((acc, seller) => acc + seller.rating, 0) / vendorsCount
        : null
    const deliveries = filteredSellers
      .map((seller) => seller.deliveryHours)
      .filter((hours): hours is number => typeof hours === "number" && hours > 0)
    const avgDelivery = deliveries.length > 0 ? deliveries.reduce((acc, hours) => acc + hours, 0) / deliveries.length : null

    return [
      {
        icon: Users,
        value: isDirectoryLoading ? "…" : vendorsCount.toLocaleString("fr-FR"),
        label: "Vendeurs actifs",
        color: "from-purple-500 to-blue-600",
        delay: "0s"
      },
      {
        icon: ShoppingBag,
        value: isDirectoryLoading ? "…" : productsCount.toLocaleString("fr-FR"),
        label: "Produits disponibles",
        color: "from-pink-500 to-red-600",
        delay: "0.2s"
      },
      {
        icon: Star,
        value: isDirectoryLoading ? "…" : avgRating === null ? "—" : `${avgRating.toFixed(1)}/5`,
        label: "Note moyenne",
        color: "from-blue-500 to-cyan-600",
        delay: "0.4s"
      },
      {
        icon: Truck,
        value: isDirectoryLoading ? "…" : avgDelivery === null ? "—" : formatHours(avgDelivery),
        label: "Livraison moyenne",
        color: "from-orange-500 to-yellow-600",
        delay: "0.6s"
      }
    ]
  }, [filteredSellers, isDirectoryLoading])

  useEffect(() => {
    for (const seller of directorySellers) {
      router.prefetch(`/seller/${seller.id}`)
      try {
        sessionStorage.setItem(
          `probooster-seller-preview:${seller.id}`,
          JSON.stringify({
            id: seller.id,
            name: seller.name,
            avatar: seller.avatar,
            initials: seller.initials,
            category: seller.category,
            description: seller.description,
            specialties: seller.specialties,
            products: seller.products,
            sales: seller.sales,
            rating: seller.rating,
            reviews: seller.reviews,
            isVerified: seller.isVerified,
            badge: seller.badge,
            badgeColor: seller.badgeColor,
            avatarColor: seller.avatarColor,
            deliveryTime: seller.deliveryTime
          })
        )
      } catch {
        // navigation reste possible sans aperçu
      }
    }
  }, [directorySellers, router])

  const handleViewProducts = (seller: any) => {
    const sellerId = String(seller?.id ?? "").trim()
    if (!sellerId) return
    router.push(`/seller/${sellerId}`)
  }

  const handleOpenChat = (seller: any) => {
    const sellerId = String(seller?.id ?? "").trim()
    if (!sellerId || typeof window === "undefined") return
    window.dispatchEvent(new CustomEvent("openGlobalChat", {
      detail: {
        sellerId,
        sellerName: String(seller?.name ?? "").trim() || "Vendeur",
        sellerAvatar: String(seller?.avatar ?? "").trim() || undefined
      }
    }))
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="container mx-auto px-4 py-8">
        {/* Enhanced Header */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-[#ff6600] to-orange-500 text-white px-6 py-3 rounded-full mb-4 animate-fade-in-up">
            <ShoppingBag className="h-5 w-5 animate-pulse" />
            <span className="font-semibold text-lg">Probooster</span>
            <ShoppingBag className="h-5 w-5 animate-pulse delay-300" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 animate-fade-in-up animation-delay-200 break-words">
            Nos <span className="text-[#ff6600] animate-pulse">Vendeurs Partenaires</span>
          </h1>
          <p className="text-base sm:text-xl text-gray-600 max-w-2xl mx-auto animate-fade-in-up animation-delay-400">
            Découvrez notre communauté de vendeurs de confiance et leurs produits exceptionnels
          </p>
        </div>

        {/* Stats Section */}
        <AutoScrollRail
          ariaLabel="Statistiques des vendeurs"
          className="auto-scroll-rail--visible-scrollbar grid grid-cols-1 gap-4 mb-8 animate-fade-in-up animation-delay-600 md:mb-12 md:grid-cols-2 md:gap-6 lg:grid-cols-4"
          itemClassName="auto-scroll-rail-item--stat"
        >
          {stats.map((stat, index) => (
            <Card 
              key={index} 
              className="h-full border-0 shadow-lg transition-all duration-300 hover:shadow-xl hover:-translate-y-2 animate-fade-in-up"
              style={{ animationDelay: stat.delay }}
            >
              <CardContent className="p-4 text-center sm:p-6">
                <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r ${stat.color} sm:mb-4 sm:h-16 sm:w-16`}>
                  <stat.icon className="h-6 w-6 text-white sm:h-8 sm:w-8" />
                </div>
                <div className="mb-1 text-2xl font-bold text-gray-900 animate-count-up sm:mb-2 sm:text-3xl">
                  {stat.value}
                </div>
                <div className="text-xs font-medium text-gray-600 sm:text-sm">
                  {stat.label}
                </div>
              </CardContent>
            </Card>
          ))}
        </AutoScrollRail>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between mb-8 animate-fade-in-up animation-delay-800">
          <div className="flex-1 w-full max-w-md">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 group-hover:text-[#ff6600] transition-colors duration-300" />
              <Input
                type="search"
                placeholder="Rechercher un vendeur..."
                className="pl-10 border-2 focus:border-[#ff6600] transition-all duration-300 hover:shadow-lg"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto sm:justify-end">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full sm:w-48 min-w-0 border-2 hover:border-[#ff6600] transition-all duration-300">
                <SelectValue placeholder="Catégorie" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les catégories</SelectItem>
                {categoryOptions.map((category) => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              className="border-2 hover:border-[#ff6600] transition-all duration-300"
              onClick={() => {
                setSearchQuery("")
                setSelectedCategory("all")
              }}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filtres
            </Button>
          </div>
        </div>

        {/* Featured Sellers Section */}
        <div className="mb-8">
          <div className="text-center mb-8 animate-fade-in-up animation-delay-1000">
            <h2 className="text-3xl font-bold text-gray-900 mb-2 flex items-center justify-center">
              <Crown className="h-6 w-6 text-[#ff6600] mr-2" />
              Vendeurs Vedettes
            </h2>
            <p className="text-gray-600">Nos vendeurs les plus performants et fiables</p>
          </div>

          <AutoScrollRail
            ariaLabel="Vendeurs vedettes"
            className="auto-scroll-rail--visible-scrollbar grid grid-cols-1 gap-6 animate-fade-in-up animation-delay-1200 md:grid-cols-2 md:gap-8 lg:grid-cols-3"
            itemClassName="auto-scroll-rail-item--seller"
          >
            {isDirectoryLoading && (
              <p className="col-span-full py-10 text-center text-sm text-gray-500">Chargement des vendeurs…</p>
            )}
            {!isDirectoryLoading && directoryError && (
              <p className="col-span-full py-6 text-center text-sm text-red-600">{directoryError}</p>
            )}
            {!isDirectoryLoading && !directoryError && filteredSellers.length === 0 && (
              <p className="col-span-full py-10 text-center text-sm text-gray-500">Aucun vendeur ne correspond à cette recherche.</p>
            )}
            {filteredSellers.map((seller: any, index: number) => (
              <FeaturedSellerCard
                key={String(seller?.id ?? index)}
                seller={seller}
                index={index}
                onViewProducts={handleViewProducts}
                onOpenChat={handleOpenChat}
              />
            ))}
          </AutoScrollRail>
        </div>

        {/* View All Sellers Button */}
        <div className="text-center animate-fade-in-up animation-delay-1400">
          <Button 
            size="lg" 
            onClick={() => {
              setSearchQuery("")
              setSelectedCategory("all")
            }}
            className="bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white px-8 py-4 text-lg group relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-xl"
          >
            <Users className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform duration-300" />
            Voir Tous les Vendeurs
            <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform duration-300" />
          </Button>
        </div>
      </div>
    </div>
  )
}
