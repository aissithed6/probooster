"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { SearchWithChat } from "@/components/search/SearchWithChat"
import AutoScrollRail from "@/components/ui/auto-scroll-rail"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import AdvancedProductCard from "@/components/product/advanced-product-card"
import ProductModal from "@/components/product/product-modal"
import { enrichProductWithSpecs } from "@/lib/product-specifications"
import { NotificationContainer, NotificationProvider, useNotifications } from "@/components/ui/modern-notification"
import { PublicRoute } from "@/components/auth/ProtectedRoute"
import { EditableMessagesBanner } from "@/components/messages/EditableMessagesBanner"
import {
  ArrowRight,
  Award,
  CheckCircle,
  Clock,
  Coins,
  Globe,
  MessageCircle,
  Play,
  Rocket,
  Shield,
  ShoppingBag,
  Star,
  Store,
  Zap
} from "lucide-react"

export default function HomePageClient({ initialProducts }: { initialProducts: any[] }) {
  return (
    <Suspense fallback={null}>
      <NotificationProvider>
        <HomePageClientInner initialProducts={initialProducts} />
      </NotificationProvider>
    </Suspense>
  )
}

function HomePageClientInner({ initialProducts }: { initialProducts: any[] }) {
  const { addNotification } = useNotifications()
  const searchParams = useSearchParams()

  const [selectedProduct, setSelectedProduct] = useState<any>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const [showCartNotification, setShowCartNotification] = useState(false)
  const [showWishlistNotification, setShowWishlistNotification] = useState(false)
  const [showPointsNotification, setShowPointsNotification] = useState(false)

  const [currentProduct, setCurrentProduct] = useState<any>(null)
  const [showShareModal, setShowShareModal] = useState(false)

  const [cartItems, setCartItems] = useState<
    Array<{ id: string; name: string; price: number; points: number; quantity?: number }>
  >([])
  const [wishlistItems, setWishlistItems] = useState<Array<{ id: string; name: string; price: number; points: number }>>([])

  const [dbProducts, setDbProducts] = useState<any[]>(Array.isArray(initialProducts) ? initialProducts : [])
  const [isLoadingDbProducts, setIsLoadingDbProducts] = useState(false)

  useEffect(() => {
    const openCart = searchParams.get('openCart')
    if (openCart === 'true') {
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('openCartModal'))
          window.history.replaceState({}, '', '/')
        }
      }, 500)
    }
  }, [searchParams])

  useEffect(() => {
    let cancelled = false

    const loadDbProducts = async () => {
      if (Array.isArray(initialProducts) && initialProducts.length > 0) return

      try {
        setIsLoadingDbProducts(true)
        const url = '/api/public/products/popular?limit=12'
        const response = await fetch(url, {
          method: 'GET',
          cache: 'no-store'
        })

        const payload = await response.json().catch(() => null)
        const items = payload?.data?.items
        if (cancelled) return

        if (Array.isArray(items)) {
          setDbProducts(items)
        } else {
          setDbProducts([])
        }
      } catch (error) {
        if (cancelled) return
        console.error('Home loadDbProducts failed to fetch:', {
          url: '/api/public/products/popular?limit=12',
          error
        })
        setDbProducts([])
      } finally {
        if (!cancelled) setIsLoadingDbProducts(false)
      }
    }

    void loadDbProducts()

    return () => {
      cancelled = true
    }
  }, [initialProducts])

  const handleAddToCart = (product: any) => {
    setCartItems((prev) => {
      const existingItem = prev.find((item) => item.id === product.id)
      if (existingItem) {
        return prev.map((item) => (item.id === product.id ? { ...item, quantity: (item.quantity || 1) + 1 } : item))
      }
      return [...prev, { ...product, quantity: 1 }]
    })
    setShowCartNotification(true)
    setTimeout(() => setShowCartNotification(false), 3000)
  }

  const handleAddToWishlist = (product: any) => {
    setWishlistItems((prev) => {
      const existingItem = prev.find((item) => item.id === product.id)
      if (existingItem) {
        return prev.filter((item) => item.id !== product.id)
      }
      return [...prev, product]
    })
    setShowWishlistNotification(true)
    setTimeout(() => setShowWishlistNotification(false), 3000)
  }

  const handleBuyWithPoints = (product: any) => {
    setShowPointsNotification(true)
    setTimeout(() => setShowPointsNotification(false), 3000)
  }

  const handleOpenProductModal = (product: any) => {
    console.log("=== DEBUG MODAL ===")
    console.log("handleOpenProductModal appelé avec:", product)
    console.log("Type du produit:", typeof product)
    console.log("Propriétés du produit:", Object.keys(product || {}))
    setSelectedProduct(product)
    setIsModalOpen(true)
    console.log("selectedProduct défini:", product)
    console.log("isModalOpen défini:", true)
    console.log("Modal ouvert:", product ? "oui" : "non")
    console.log("=== FIN DEBUG ===")
  }

  const handleCloseProductModal = () => {
    setSelectedProduct(null)
    setIsModalOpen(false)
  }

  const handleStartChat = (product: any) => {
    console.log('Chat démarré pour le produit:', product.name)
  }

  const handleCompare = (product: any) => {
    try {
      const existingCompareList = localStorage.getItem('compareList')
      let compareList = existingCompareList ? JSON.parse(existingCompareList) : []

      if (compareList.find((p: any) => p.id === product.id)) {
        addNotification({
          type: 'warning',
          title: 'Déjà en comparaison',
          message: `${product.name} est déjà dans votre liste de comparaison`
        })
        return
      }

      if (compareList.length >= 4) {
        addNotification({
          type: 'warning',
          title: 'Limite atteinte',
          message: 'Vous ne pouvez comparer que 4 produits maximum'
        })
        return
      }

      const areProductsSimilar = (product1: any, product2: any): boolean => {
        const category1 = product1.name.toLowerCase()
        const category2 = product2.name.toLowerCase()

        if (category1.includes('iphone') && category2.includes('iphone')) return true
        if (category1.includes('macbook') && category2.includes('macbook')) return true
        if (category1.includes('airpods') && category2.includes('airpods')) return true
        if (category1.includes('samsung') && category2.includes('samsung')) return true
        if (category1.includes('playstation') && category2.includes('playstation')) return true
        if (category1.includes('nike') && category2.includes('nike')) return true

        const price1 = product1.price || 0
        const price2 = product2.price || 0
        if (price1 > 0 && price2 > 0) {
          const priceDiff = Math.abs(price1 - price2)
          const avgPrice = (price1 + price2) / 2

          if (priceDiff / avgPrice < 0.5) {
            return true
          }
        }

        return false
      }

      const canAddToCompare = (newProduct: any, existingList: any[]): { canAdd: boolean; reason?: string } => {
        if (existingList.find((p) => p.id === newProduct.id)) {
          return { canAdd: false, reason: 'Ce produit est déjà dans votre liste de comparaison' }
        }

        if (existingList.length >= 4) {
          return { canAdd: false, reason: 'Vous ne pouvez comparer que 4 produits maximum' }
        }

        if (existingList.length === 0) {
          return { canAdd: true }
        }

        const hasSimilarProduct = existingList.some((existingProduct) => areProductsSimilar(newProduct, existingProduct))

        if (!hasSimilarProduct) {
          return {
            canAdd: false,
            reason:
              "Ce produit n'est pas similaire aux produits déjà en comparaison. Vous ne pouvez comparer que des produits de même marque, catégorie, domaine d'intérêt ou gamme de prix."
          }
        }

        return { canAdd: true }
      }

      const { canAdd, reason } = canAddToCompare(product, compareList)

      if (canAdd) {
        const enrichedProduct = enrichProductWithSpecs(product)
        compareList.push(enrichedProduct)
        localStorage.setItem('compareList', JSON.stringify(compareList))

        window.dispatchEvent(
          new CustomEvent('compareListUpdated', {
            detail: { compareList, length: compareList.length }
          })
        )

        addNotification({
          type: 'success',
          title: 'Produit ajouté',
          message: `${product.name} a été ajouté à votre liste de comparaison`
        })
      } else {
        addNotification({
          type: 'warning',
          title: "Impossible d'ajouter",
          message: reason || "Impossible d'ajouter ce produit à la comparaison"
        })
      }
    } catch (error) {
      console.error("Erreur lors de l'ajout à la comparaison:", error)
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "Impossible d'ajouter le produit à la comparaison"
      })
    }
  }

  const handleShareProduct = (product: any) => {
    setCurrentProduct(product)
    setShowShareModal(true)
  }

  const shareOnSocialMedia = (platform: string) => {
    const product = currentProduct
    if (!product) return

    const text = `Découvrez ${product.name} sur Probooster ! Prix: ${product.price} F CFA, Points: ${product.points}`
    const url = `${window.location.origin}/product/${product.id}`

    switch (platform) {
      case 'whatsapp':
        window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`)
        break
      case 'facebook':
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`)
        break
      case 'twitter':
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`)
        break
      case 'telegram':
        window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`)
        break
      case 'copy':
        navigator.clipboard.writeText(text + ' ' + url)
        break
    }
    setShowShareModal(false)
  }

  const handleHowItWorks = () => {
    window.location.href = '/how-it-works'
  }

  const handleBecomeSeller = () => {
    window.location.href = '/auth/register?type=vendeur'
  }

  const handleStartShopping = () => {
    window.location.href = '/auth/register?type=acheteur'
  }

  const handleStartNow = () => {
    window.location.href = '/auth/register'
  }

  return (
    <PublicRoute>
      <div className="min-h-screen bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="pt-4">
            <EditableMessagesBanner location="homepage" />
          </div>
        {/* Hero Section - La Marketplace du Futur */}
        <section
          className="relative overflow-hidden bg-white text-black pt-12 pb-4 sm:pt-20 sm:pb-6 lg:pt-24 lg:pb-8"
          style={{
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '20%',
              top: '20%',
              width: '60px',
              height: '60px',
              backgroundColor: '#ff6600',
              borderRadius: '50%',
              opacity: 0.8,
              zIndex: 1
            }}
            className="bubble-orange"
          />
          <div
            style={{
              position: 'absolute',
              right: '15%',
              top: '30%',
              width: '80px',
              height: '80px',
              backgroundColor: '#87ceeb',
              borderRadius: '50%',
              opacity: 0.7,
              zIndex: 1
            }}
            className="bubble-blue"
          />

          <div
            style={{
              maxWidth: '1200px',
              margin: '0 auto',
              padding: '0 16px',
              position: 'relative',
              zIndex: 10
            }}
          >
            <div
              style={{
                textAlign: 'center',
                maxWidth: '800px',
                margin: '0 auto'
              }}
            >
              <h1
                style={{
                  fontSize: '3.5rem',
                  fontWeight: 'bold',
                  color: '#000000',
                  marginBottom: '24px',
                  textAlign: 'center',
                  lineHeight: '1.2',
                  animation: 'fadeInUp 1s ease-out 0.2s both'
                }}
                className="title-main sparkle-effect break-words"
              >
                La Marketplace du <span className="future-word">Futur</span>
              </h1>
              <p
                style={{
                  fontSize: '1.25rem',
                  marginBottom: '32px',
                  color: '#535455',
                  maxWidth: '700px',
                  margin: '0 auto 32px',
                  animation: 'fadeInUp 1s ease-out 0.3s both'
                }}
                className="text-reveal"
              >
                Rejoignez{' '}
                <strong style={{ color: '#ff6600' }} className="heartbeat-animation">
                  Probooster
                </strong>
                , la marketplace où chaque achat devient une aventure sociale. Système de points innovant, interactions enrichies et technologie de pointe au service de votre expérience.
              </p>
              <div
                style={{
                  display: 'flex',
                  gap: '16px',
                  justifyContent: 'center',
                  alignItems: 'center',
                  animation: 'fadeInUp 1s ease-out 0.6s both'
                }}
                className="w-full flex-col sm:flex-row sm:flex-wrap"
              >
                <Button
                  size="lg"
                  style={{
                    backgroundColor: '#ff6600',
                    color: 'white',
                    fontSize: '1.125rem',
                    padding: '12px 32px',
                    border: 'none',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer'
                  }}
                  className="neon-glow magnetic-hover"
                  onClick={handleStartNow}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-3px) scale(1.05)'
                    e.currentTarget.style.boxShadow = '0 10px 25px rgba(255, 102, 0, 0.3)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0) scale(1)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <Rocket style={{ width: '20px', height: '20px' }} className="icon-spin icon-glow" />
                  Commencer maintenant
                  <ArrowRight style={{ width: '16px', height: '16px' }} className="icon-bounce icon-float" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  style={{
                    backgroundColor: 'white',
                    color: '#ff6600',
                    border: '2px solid #ff6600',
                    fontSize: '1.125rem',
                    padding: '12px 32px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer'
                  }}
                  onClick={handleHowItWorks}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#ff6600'
                    e.currentTarget.style.color = 'white'
                    e.currentTarget.style.borderColor = '#ff6600'
                    e.currentTarget.style.transform = 'translateY(-3px) scale(1.05)'
                    e.currentTarget.style.boxShadow = '0 10px 25px rgba(255, 102, 0, 0.3)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'white'
                    e.currentTarget.style.color = '#ff6600'
                    e.currentTarget.style.borderColor = '#ff6600'
                    e.currentTarget.style.transform = 'translateY(0) scale(1)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <Play style={{ width: '20px', height: '20px' }} className="icon-pulse icon-glow" />
                  Comment ça marche
                  <ArrowRight style={{ width: '16px', height: '16px' }} className="icon-wiggle icon-float" />
                </Button>
              </div>

              <div
                style={{
                  marginTop: '48px',
                  animation: 'fadeInUp 1s ease-out 0.8s both'
                }}
              >
                <SearchWithChat
                  placeholder="Rechercher des produits, vendeurs, ou commencer un chat..."
                  className="max-w-2xl mx-auto"
                  onSearch={(query) => {
                    console.log('Recherche effectuée:', query)
                  }}
                />
                <p
                  style={{
                    fontSize: '0.875rem',
                    marginTop: '16px',
                    color: '#6b7280',
                    textAlign: 'center'
                  }}
                >
                  💬 Tapez pour rechercher ou cliquez sur "Chat" pour discuter directement avec un vendeur
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section Produits Populaires */}
        <section className="home-popular-products-section pt-6 pb-12 sm:pt-8 sm:pb-20 bg-white" style={{
          backgroundColor: 'white'
        }}>
          <div style={{
            maxWidth: '1200px',
            margin: '0 auto',
            padding: '0 16px'
          }}>
            <div className="home-popular-products-heading" style={{
              textAlign: 'center',
              marginBottom: '64px',
              animation: 'fadeInUp 1s ease-out 1.6s both'
            }}>
              <h2 style={{
                fontSize: '2.5rem',
                fontWeight: 'bold',
                color: '#000000',
                marginBottom: '16px'
              }} className="break-words">
                🏆 Produits Populaires
              </h2>
              <p style={{
                fontSize: '1.25rem',
                color: '#6b7280',
                maxWidth: '768px',
                margin: '0 auto'
              }}>
                Découvrez nos produits les plus vendus et appréciés par nos clients
              </p>
            </div>

            {isLoadingDbProducts ? (
              <div style={{ padding: '16px 0', color: '#535455', textAlign: 'center' }}>Chargement des produits populaires…</div>
            ) : dbProducts.length === 0 ? (
              <div style={{ padding: '16px 0', color: '#535455', textAlign: 'center' }}>Aucun produit populaire pour le moment.</div>
            ) : (
              <AutoScrollRail
                ariaLabel="Produits populaires"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8"
                itemClassName="auto-scroll-rail-item--product"
              >
                {dbProducts.map((product) => (
                  <AdvancedProductCard
                    key={String(product.id)}
                    product={
                      {
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        salePrice: (product as any)?.salePrice ?? null,
                        pointsPrice:
                          product.pointsPrice ??
                          Math.max(
                            1,
                            Math.round(
                              ((Number.isFinite(Number((product as any)?.salePrice)) && Number((product as any).salePrice) > 0)
                                ? Number((product as any).salePrice)
                                : (product.price ?? 0)) / 200
                            )
                          ),
                        originalPrice: product.price,
                        rating: product.rating ?? 0,
                        reviews: product.reviews ?? 0,
                        image: product.image ?? '/placeholder.svg',
                        seller: (product as any)?.sellerName ?? product.seller ?? 'Boutique',
                        vendorId: product.vendorId ?? undefined,
                        sharePoints: product.sharePoints ?? 50,
                        shares: (product as any)?.shareCount ?? product.shares ?? 0,
                        inStock: product.inStock ?? true,
                        stockQuantity: (product as any)?.stockQuantity ?? null,
                        discount: product.discount ?? 0,
                        isHot: product.isHot ?? false,
                        isNew: product.isNew ?? false,
                        isLimited: product.isLimited ?? false,
                        badges: product.badges ?? [],
                        color: product.color ?? 'black',
                        sales: (product as any)?.totalSales ?? (product as any)?.sales ?? 0
                      } as any
                    }
                    onBuyWithPoints={handleBuyWithPoints}
                    onCompare={handleCompare}
                    onProductClick={handleOpenProductModal}
                  />
                ))}
              </AutoScrollRail>
            )}

            <div className="home-popular-products-cta" style={{
              textAlign: 'center',
              marginTop: '48px',
              animation: 'fadeInUp 1s ease-out 2.4s both'
            }}>
              <Button size="lg" style={{
                backgroundColor: '#ff6600',
                color: 'white',
                border: 'none',
                fontSize: '1.125rem',
                padding: '16px 32px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                margin: '0 auto',
                transition: 'all 0.3s ease',
                cursor: 'pointer'
              }} onClick={() => window.location.href = '/products'}>
                Voir tous les produits
                <ArrowRight style={{width: '20px', height: '20px'}} />
              </Button>
            </div>
          </div>
        </section>

        {/* Section Fonctionnalités Exclusives */}
        <section className="home-exclusive-features-section py-12 sm:py-20 bg-gray-50" style={{
          backgroundColor: '#f8fafc'
        }}>
          <div style={{
            maxWidth: '1200px',
            margin: '0 auto',
            padding: '0 16px'
          }}>
            <div className="home-feature-heading" style={{
              textAlign: 'center',
              marginBottom: '64px',
              animation: 'fadeInUp 1s ease-out 1.8s both'
            }}>
              <h2 style={{
                fontSize: '2.5rem',
                fontWeight: 'bold',
                color: '#000000',
                marginBottom: '16px'
              }} className="break-words">
                Fonctionnalités Exclusives
              </h2>
              <p style={{
                fontSize: '1.25rem',
                color: '#6b7280',
                maxWidth: '768px',
                margin: '0 auto'
              }}>
                Découvrez ce qui rend notre marketplace unique
              </p>
            </div>

            <AutoScrollRail
              ariaLabel="Fonctionnalités exclusives"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-8"
              itemClassName="auto-scroll-rail-item--feature"
            >
              {/* Fonctionnalité 1 - Système de Points Révolutionnaire */}
              <Card style={{
                border: 'none',
                backgroundColor: 'white',
                boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
                borderRadius: '16px',
                padding: '32px',
                textAlign: 'center',
                transition: 'all 0.3s ease',
                cursor: 'pointer',
                animation: 'slideInLeft 1s ease-out 2.0s both'
              }} onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.1)';
              }} onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.05)';
              }}>
                  <div style={{
                  width: '80px',
                  height: '80px',
                  backgroundColor: '#ff6600',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 24px',
                  animation: 'bounce 2s ease-in-out infinite'
                }} className="neon-glow">
                <Star style={{width: '40px', height: '40px', color: 'white'}} className="icon-spin icon-glow" />
                  </div>
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '600',
                color: '#000000',
                margin: '0 0 16px 0'
              }}>Système de Points Révolutionnaire</h3>
              <p style={{
                fontSize: '1rem',
                color: '#6b7280',
                lineHeight: '1.6',
                margin: '0'
              }}>
                Gagnez des points en partageant sur les réseaux sociaux, convertissez-les en argent réel ou utilisez-les pour vos achats. Un système de récompenses unique !
              </p>
            </Card>

            {/* Fonctionnalité 2 - Chat Instantané Avancé */}
            <Card style={{
              border: 'none',
              backgroundColor: 'white',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
              borderRadius: '16px',
              padding: '32px',
              textAlign: 'center',
              transition: 'all 0.3s ease',
              cursor: 'pointer',
              animation: 'fadeInUp 1s ease-out 2.2s both'
            }} onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
              e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.1)';
            }} onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0) scale(1)';
              e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.05)';
            }}>
                <div style={{
                width: '80px',
                height: '80px',
                backgroundColor: '#3b82f6',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                animation: 'bounce 2s ease-in-out infinite 0.5s'
              }} className="neon-glow">
                <MessageCircle style={{width: '40px', height: '40px', color: 'white'}} className="icon-bounce icon-glow" />
                  </div>
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '600',
                color: '#000000',
                margin: '0 0 16px 0'
              }}>Chat Instantané Avancé</h3>
              <p style={{
                fontSize: '1rem',
                color: '#6b7280',
                lineHeight: '1.6',
                margin: '0'
              }}>
                Communiquez directement avec les vendeurs via notre système de chat type WhatsApp. Messages vocaux, emojis et pièces jointes inclus.
              </p>
            </Card>

            {/* Fonctionnalité 3 - Multidevise & International */}
            <Card style={{
              border: 'none',
              backgroundColor: 'white',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
              borderRadius: '16px',
              padding: '32px',
              textAlign: 'center',
              transition: 'all 0.3s ease',
              cursor: 'pointer',
              animation: 'slideInRight 1s ease-out 2.4s both'
            }} onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
              e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.1)';
            }} onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0) scale(1)';
              e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.05)';
            }}>
                <div style={{
                width: '80px',
                height: '80px',
                backgroundColor: '#10b981',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                animation: 'bounce 2s ease-in-out infinite 1s'
              }} className="neon-glow">
                <Globe style={{width: '40px', height: '40px', color: 'white'}} className="icon-rotate3d icon-glow" />
                  </div>
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '600',
                color: '#000000',
                margin: '0 0 16px 0'
              }}>Multidevise & International</h3>
              <p style={{
                fontSize: '1rem',
                color: '#6b7280',
                lineHeight: '1.6',
                margin: '0'
              }}>
                Support natif du F CFA et autres devises. Interface multilingue adaptée à votre région avec contenus localisés.
              </p>
            </Card>

            {/* Fonctionnalité 4 - Paiements Innovants */}
            <Card style={{
              border: 'none',
              backgroundColor: 'white',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
              borderRadius: '16px',
              padding: '32px',
              textAlign: 'center',
              transition: 'all 0.3s ease',
              cursor: 'pointer',
              animation: 'slideInLeft 1s ease-out 2.6s both'
            }} onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
              e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.1)';
            }} onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0) scale(1)';
              e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.05)';
            }}>
                <div style={{
                width: '80px',
                height: '80px',
                backgroundColor: '#8b5cf6',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                animation: 'bounce 2s ease-in-out infinite 1.5s'
              }} className="neon-glow">
                <Zap style={{width: '40px', height: '40px', color: 'white'}} className="icon-pulse icon-glow" />
                  </div>
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '600',
                color: '#000000',
                margin: '0 0 16px 0'
              }}>Paiements Innovants</h3>
              <p style={{
                fontSize: '1rem',
                color: '#6b7280',
                lineHeight: '1.6',
                margin: '0'
              }}>
                Mobile Money, cartes bancaires, points et QR codes. Intégration FeexPay pour une expérience de paiement fluide et sécurisée.
              </p>
            </Card>

            {/* Fonctionnalité 5 - Sécurité Renforcée */}
            <Card style={{
              border: 'none',
              backgroundColor: 'white',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
              borderRadius: '16px',
              padding: '32px',
              textAlign: 'center',
              transition: 'all 0.3s ease',
              cursor: 'pointer',
              animation: 'fadeInUp 1s ease-out 2.8s both'
            }} onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
              e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.1)';
            }} onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0) scale(1)';
              e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.05)';
            }}>
                <div style={{
                width: '80px',
                height: '80px',
                backgroundColor: '#ef4444',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                animation: 'bounce 2s ease-in-out infinite 2s'
              }} className="neon-glow">
                <Shield style={{width: '40px', height: '40px', color: 'white'}} className="icon-wiggle icon-glow" />
                  </div>
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '600',
                color: '#000000',
                margin: '0 0 16px 0'
              }}>Sécurité Renforcée</h3>
              <p style={{
                fontSize: '1rem',
                color: '#6b7280',
                lineHeight: '1.6',
                margin: '0'
              }}>
                Authentification 2FA, protection avancée des données, conformité RGPD et sécurité by design pour votre tranquillité.
              </p>
            </Card>

            {/* Fonctionnalité 6 - IA & Personnalisation */}
            <Card style={{
              border: 'none',
              backgroundColor: 'white',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
              borderRadius: '16px',
              padding: '32px',
              textAlign: 'center',
              transition: 'all 0.3s ease',
              cursor: 'pointer',
              animation: 'slideInRight 1s ease-out 3.0s both'
            }} onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
              e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.1)';
            }} onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0) scale(1)';
              e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.05)';
            }}>
                <div style={{
                width: '80px',
                height: '80px',
                backgroundColor: '#6366f1',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                animation: 'bounce 2s ease-in-out infinite 2.5s'
              }} className="neon-glow">
                <Star style={{width: '40px', height: '40px', color: 'white'}} className="icon-float icon-rainbow" />
                  </div>
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '600',
                color: '#000000',
                margin: '0 0 16px 0'
              }}>IA & Personnalisation</h3>
              <p style={{
                fontSize: '1rem',
                color: '#6b7280',
                lineHeight: '1.6',
                margin: '0'
              }}>
                Suggestions intelligentes, recherche vocale et visuelle, assistant virtuel intégré pour une expérience sur mesure.
              </p>
            </Card>
            </AutoScrollRail>
        </div>
      </section>

      {/* Section CTA - Prêt à Révolutionner Votre Commerce */}
      <section className="py-12 sm:py-20 text-center bg-orange-500 text-white" style={{
        backgroundColor: '#ff6600',
        color: 'white',
        textAlign: 'center'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 16px'
        }}>
          <div style={{
            maxWidth: '800px',
            margin: '0 auto',
            animation: 'fadeInUp 1s ease-out 2.6s both'
        }}>
          <h2 style={{
            fontSize: '2.5rem',
            fontWeight: 'bold',
            marginBottom: '24px',
              animation: 'bounce 3s ease-in-out infinite'
          }} className="break-words">
            Prêt à Révolutionner Votre Commerce ?
          </h2>
          <p style={{
            fontSize: '1.25rem',
              marginBottom: '40px',
            opacity: 0.9,
              lineHeight: '1.6'
          }}>
              Rejoignez des milliers de vendeurs et acheteurs qui ont déjà transformé leur expérience commerciale
          </p>
          <div className="home-bottom-cta-actions" style={{
            display: 'flex',
              gap: '20px',
            justifyContent: 'center',
              marginTop: '30px',
              flexWrap: 'wrap'
            }}>
              <button 
                className="cta-button cta-button-vendor-bottom"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px) scale(1.05)';
                  e.currentTarget.style.boxShadow = '0 15px 35px rgba(255, 102, 0, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0) scale(1)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
                }}
                onClick={(e) => {
                  e.currentTarget.style.animation = 'buttonClick 0.2s ease-out';
                  setTimeout(() => {
                    e.currentTarget.style.animation = '';
                  }, 200);
                  handleBecomeSeller();
                }}
              >
                <Store style={{ marginRight: '8px' }} className="icon-zoom icon-glow" />
                <span>Devenir Vendeur</span>
                <ArrowRight style={{ marginLeft: '8px' }} className="icon-spin icon-float" />
              </button>
              <button 
                className="cta-button cta-button-buy-bottom"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px) scale(1.05)';
                  e.currentTarget.style.boxShadow = '0 15px 35px rgba(255, 255, 255, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0) scale(1)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
                }}
                onClick={(e) => {
                  e.currentTarget.style.animation = 'buttonClick 0.2s ease-out';
                  setTimeout(() => {
                    e.currentTarget.style.animation = '';
                  }, 200);
                  handleStartShopping();
                }}
              >
                <ShoppingBag style={{ marginRight: '8px' }} className="icon-bounce icon-glow" />
                <span>Commencer à Acheter</span>
                <ArrowRight style={{ marginLeft: '8px' }} className="icon-wiggle icon-float" />
              </button>
            </div>
          </div>
        </div>
      </section>
      
      {/* Section Statistiques */}
      <section className="py-8 sm:py-16 bg-gray-50" style={{
        backgroundColor: '#f8fafc'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 16px'
        }}>
          <AutoScrollRail
            ariaLabel="Statistiques de Probooster"
            className="grid grid-cols-1 gap-3 text-center sm:grid-cols-2 sm:gap-6 lg:grid-cols-4"
            itemClassName="auto-scroll-rail-item--stat"
          >
            {/* Statistique 1 */}
            <div className="flex min-h-28 flex-col items-center justify-center rounded-xl bg-white px-3 py-3 text-center shadow-sm sm:min-h-36" style={{
              animation: 'fadeInUp 1s ease-out 3.2s both'
            }}>
              <div style={{
                fontWeight: 'bold',
                color: '#ff6600',
                animation: 'bounce 2s ease-in-out infinite 0.5s'
              }} className="mb-1 text-2xl leading-none heartbeat-animation neon-glow sm:text-4xl">
                50K+
              </div>
              <div style={{
                color: '#535455',
                fontWeight: '500'
              }} className="text-xs leading-tight sm:text-base">
                Utilisateurs Actifs
              </div>
            </div>
            
            {/* Statistique 2 */}
            <div className="flex min-h-28 flex-col items-center justify-center rounded-xl bg-white px-3 py-3 text-center shadow-sm sm:min-h-36" style={{
              animation: 'fadeInUp 1s ease-out 3.4s both'
            }}>
              <div style={{
                fontWeight: 'bold',
                color: '#4f46e5',
                animation: 'bounce 2s ease-in-out infinite 1s'
              }} className="mb-1 text-2xl leading-none heartbeat-animation neon-glow sm:text-4xl">
                1M+
              </div>
              <div style={{
                color: '#535455',
                fontWeight: '500'
              }} className="text-xs leading-tight sm:text-base">
                Points Distribués
              </div>
            </div>
            
            {/* Statistique 3 */}
            <div className="flex min-h-28 flex-col items-center justify-center rounded-xl bg-white px-3 py-3 text-center shadow-sm sm:min-h-36" style={{
              animation: 'fadeInUp 1s ease-out 3.6s both'
            }}>
              <div style={{
                fontWeight: 'bold',
                color: '#10b981',
                animation: 'bounce 2s ease-in-out infinite 1.5s'
              }} className="mb-1 text-2xl leading-none heartbeat-animation neon-glow sm:text-4xl">
                95%
              </div>
              <div style={{
                color: '#535455',
                fontWeight: '500'
              }} className="text-xs leading-tight sm:text-base">
                Satisfaction Client
              </div>
            </div>
            
            {/* Statistique 4 */}
            <div className="flex min-h-28 flex-col items-center justify-center rounded-xl bg-white px-3 py-3 text-center shadow-sm sm:min-h-36" style={{
              animation: 'fadeInUp 1s ease-out 3.8s both'
            }}>
              <div style={{
                fontWeight: 'bold',
                color: '#8b5cf6',
                animation: 'bounce 2s ease-in-out infinite 2s'
              }} className="mb-1 text-2xl leading-none heartbeat-animation neon-glow sm:text-4xl">
                24/7
              </div>
              <div style={{
                color: '#535455',
                fontWeight: '500'
              }} className="text-xs leading-tight sm:text-base">
                Support Disponible
              </div>
            </div>
          </AutoScrollRail>
        </div>
      </section>

        {/* Modal de fiche produit */}
        {isModalOpen && selectedProduct && (
          <ProductModal product={selectedProduct} isOpen={isModalOpen} onClose={handleCloseProductModal} />
        )}

        </div>

        {/* Container des notifications modernes */}
        <NotificationContainer />
      </div>
    </PublicRoute>
  )
}
