'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Home, Search, ShoppingCart, MessageCircle, User, Package, type LucideIcon } from 'lucide-react'

interface MobileBottomNavProps {
  profileHref: string
  onCartClick: () => void
  onChatClick: () => void
  isSellerDashboard: boolean
}

interface MobileNavItem {
  href?: string
  tab?: string
  onClick?: () => void
  icon: LucideIcon
  label: string
}

export default function MobileBottomNav({
  profileHref,
  onCartClick,
  onChatClick,
  isSellerDashboard
}: MobileBottomNavProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const defaultNavItems: MobileNavItem[] = [
    { href: '/', icon: Home, label: 'Accueil' },
    { href: '/products', icon: Search, label: 'Boutique' },
    { onClick: onCartClick, icon: ShoppingCart, label: 'Panier' },
    { onClick: onChatClick, icon: MessageCircle, label: 'Chat' },
    { href: profileHref, icon: User, label: 'Profil' },
  ]
  const sellerNavItems: MobileNavItem[] = [
    { href: '/', icon: Home, label: 'Accueil' },
    { href: '/seller-dashboard?tab=products', tab: 'products', icon: Package, label: 'Gestion de produits' },
    { href: '/seller-dashboard?tab=orders', tab: 'orders', icon: ShoppingCart, label: 'Commandes & Ventes' },
    { onClick: onChatClick, icon: MessageCircle, label: 'Chat' },
    { href: profileHref, tab: 'profile', icon: User, label: 'Profil' },
  ]
  const navItems = isSellerDashboard ? sellerNavItems : defaultNavItems

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 sm:h-20 border-t border-gray-200 bg-white/95 backdrop-blur-md z-50 safe-area-bottom dark:border-gray-700 dark:bg-gray-900/95">
      <div className="flex h-full items-center justify-around px-2 sm:px-4">
        {navItems.map((item) => {
          const Icon = item.icon
          // On ignore la query string (ex: /dashboard?tab=profile) pour comparer au pathname.
          const targetPath = item.href ? item.href.split('?')[0].split('#')[0] : undefined
          const isActive = isSellerDashboard && targetPath === '/seller-dashboard'
            ? Boolean(item.tab && searchParams?.get('tab') === item.tab)
            : targetPath
              ? targetPath === '/'
                ? pathname === '/'
                : pathname === targetPath || pathname.startsWith(`${targetPath}/`)
              : false
          const className = "group flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-1 transition-colors"
          const labelClassName = isSellerDashboard
            ? 'max-w-full text-center text-[9px] font-medium leading-tight sm:text-xs'
            : 'text-[10px] font-medium sm:text-xs'
          const content = (
            <>
              <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${isActive ? 'text-orange-600' : 'text-gray-400 dark:text-gray-500'}`} />
              <span className={`${labelClassName} ${isActive ? 'text-orange-600' : 'text-gray-500 dark:text-gray-400'}`}>
                {item.label}
              </span>
            </>
          )

          return (
            item.href ? (
              <Link key={item.label} href={item.href} className={className}>
                {content}
              </Link>
            ) : (
              <button key={item.label} type="button" onClick={item.onClick} className={className}>
                {content}
              </button>
            )
          )
        })}
      </div>
    </nav>
  )
}
