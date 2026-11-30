'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Search, ShoppingCart, Heart, User } from 'lucide-react'

const navItems = [
  { href: '/', icon: Home, label: 'Accueil' },
  { href: '/products', icon: Search, label: 'Boutique' },
  { href: '/cart', icon: ShoppingCart, label: 'Panier' },
  { href: '/wishlist', icon: Heart, label: 'Favoris' },
  { href: '/profile', icon: User, label: 'Profil' },
]

export default function MobileBottomNav() {
  const pathname = usePathname()

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 sm:h-20 border-t border-gray-200 bg-white/95 backdrop-blur-md z-50 safe-area-bottom dark:border-gray-700 dark:bg-gray-900/95">
      <div className="flex items-center justify-center px-2 sm:px-4 h-full">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.label}
              href={item.href}
              className="flex flex-col items-center justify-center w-full sm:w-auto px-2 sm:px-4 py-1 sm:py-2 gap-1 transition-colors"
            >
              <Icon className={`w-5 sm:w-6 h-5 sm:h-6 ${isActive ? 'text-orange-600' : 'text-gray-400 dark:text-gray-500 dark:group-hover:text-white'}`} />
              <span className={`text-[10px] sm:text-xs font-medium ${isActive ? 'text-orange-600' : 'text-gray-500 dark:text-gray-400'}`}>
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}