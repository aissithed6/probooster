'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { X, Home, Search, ShoppingCart, Heart, User, BarChart3, Truck, LogOut, Settings, Grid, Flame, Sparkles, Store, Headphones } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

interface MobileMenuProps {
  isOpen: boolean
  onClose: () => void
  cartCount?: number
  wishlistCount?: number
  compareCount?: number
}

export default function MobileMenu({
  isOpen,
  onClose,
  cartCount = 0,
  wishlistCount = 0,
  compareCount = 0,
}: MobileMenuProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, signOut } = useAuth()

  const handleLogout = async () => {
    try {
      await signOut()
      onClose()
      if (typeof window !== 'undefined') {
        window.location.href = '/'
      }
    } catch {
      // ignore
    }
  }

  return (
    <>
      {isOpen && (
        <div className="mobile-overlay fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      )}
      <aside
        className={`mobile-drawer fixed inset-y-0 right-0 z-50 w-full sm:max-w-[320px] bg-background shadow-2xl transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-orange-500 flex items-center justify-center">
                <span className="text-white font-bold text-lg">P</span>
              </div>
              <div>
                <h3 className="font-bold text-lg">Probooster</h3>
                <p className="text-xs text-muted-foreground">Votre marketplace de confiance</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="absolute right-6 top-6 w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors"
              aria-label="Fermer le menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            <nav className="space-y-1">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Navigation</h4>
              <Link
                href="/"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent dark:text-muted-foreground dark:hover:bg-accent/50"
              >
                <Home className="w-5 h-5" />
                <span>Accueil</span>
              </Link>
              <Link
                href="/products"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent dark:text-muted-foreground dark:hover:bg-accent/50"
              >
                <Search className="w-5 h-5" />
                <span>Boutique</span>
              </Link>
              <Link
                href="/categories"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent dark:text-muted-foreground dark:hover:bg-accent/50"
              >
                <Grid className="w-5 h-5" />
                <span>Catégories</span>
              </Link>
              <Link
                href="/best-sellers"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent dark:text-muted-foreground dark:hover:bg-accent/50"
              >
                <Flame className="w-5 h-5" />
                <span>Meilleures ventes</span>
              </Link>
              <Link
                href="/new-arrivals"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent dark:text-muted-foreground dark:hover:bg-accent/50"
              >
                <Sparkles className="w-5 h-5" />
                <span>Nouveautés</span>
              </Link>
              <Link
                href="/sellers"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent dark:text-muted-foreground dark:hover:bg-accent/50"
              >
                <Store className="w-5 h-5" />
                <span>Vendeurs</span>
              </Link>
              <Link
                href="/support"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent dark:text-muted-foreground dark:hover:bg-accent/50"
              >
                <Headphones className="w-5 h-5" />
                <span>Support</span>
              </Link>
            </nav>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  onClose()
                  router.push('/cart')
                }}
                className="flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl bg-card text-foreground hover:bg-accent transition-colors border border-border"
              >
                <ShoppingCart className="w-5 h-5" />
                <span className="text-xs font-medium">Panier</span>
              </button>
              <button
                onClick={() => {
                  onClose()
                  router.push('/wishlist')
                }}
                className="flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl bg-card text-foreground hover:bg-accent transition-colors border border-border"
              >
                <Heart className="w-5 h-5" />
                <span className="text-xs font-medium">Favoris</span>
              </button>
            </div>

            <nav className="space-y-1 mt-6">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Compte</h4>
              {user ? (
                <>
                  <Link
                    href="/profile"
                    onClick={onClose}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent dark:text-muted-foreground dark:hover:bg-accent/50"
                  >
                    <User className="w-5 h-5" />
                    <span>Mon profil</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Déconnexion</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    onClick={onClose}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium bg-orange-600 text-white hover:bg-orange-700 transition-colors"
                  >
                    <User className="w-5 h-5" />
                    <span>Connexion</span>
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={onClose}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent border border-border"
                  >
                    <User className="w-5 h-5" />
                    <span>Inscription</span>
                  </Link>
                </>
              )}
            </nav>

            <Link
              href="/settings"
              onClick={onClose}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-foreground hover:bg-accent dark:text-muted-foreground dark:hover:bg-accent/50"
            >
              <Settings className="w-5 h-5" />
              <span>Paramètres</span>
            </Link>
          </div>
        </div>
      </aside>
    </>
  )
}