"use client"

import { Facebook, Instagram, Mail, Phone, Twitter, CheckCircle, MessageCircle } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { usePublicGlobalSettings } from "@/contexts/PublicGlobalSettingsContext"
import { toast } from "react-hot-toast"

export default function Footer() {
  const { data: publicSettings } = usePublicGlobalSettings()
  const [whatsappNumber, setWhatsappNumber] = useState("")
  const [selectedInterests, setSelectedInterests] = useState<string[]>([])
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const [detectedCountry, setDetectedCountry] = useState<{name: string; flag: string} | null>(null)
  const [subscriberCount, setSubscriberCount] = useState<number | null>(null)

  const interestOptions = [
    { id: 'promotions', label: '🏷️ Promotions', icon: '🏷️' },
    { id: 'news', label: '✨ Nouveautés', icon: '✨' },
    { id: 'stock', label: '📦 Alertes Stock', icon: '📦' },
    { id: 'events', label: '🎉 Événements', icon: '🎉' }
  ]

  const resolvedLogoSrc = (() => {
    const candidate = (publicSettings?.siteConfig?.logoUrl ?? '').toString().trim()
    if (!candidate) return "/images/logo.png"
    return candidate
  })()

  const canUseNextImageForLogo = resolvedLogoSrc.startsWith('/')

  const resolvedSiteName = (() => {
    const name = (publicSettings?.siteConfig?.siteName ?? 'Probooster').toString().trim()
    return name || 'Probooster'
  })()

  const resolvedSupportPhone = (() => {
    const phone = (publicSettings as any)?.contactInfo?.phone ?? null
    const whatsapp = (publicSettings as any)?.contactInfo?.whatsapp ?? null
    const chosen = (whatsapp ?? phone ?? '').toString().trim()
    return chosen || '+229 91 50 57 57'
  })()

  const resolvedSupportEmail = (() => {
    const email = ((publicSettings as any)?.contactInfo?.email ?? '').toString().trim()
    return email || 'support@probooster.online'
  })()

  // Chargement progressif et récupération du nombre d'abonnés
  useEffect(() => {
    setIsClient(true)
    fetch('/api/public/whatsapp-subscribe')
      .then(res => res.json())
      .then(data => {
        if (data.data?.total) setSubscriberCount(data.data.total)
      })
      .catch(() => {})
  }, [])

  const toggleInterest = (id: string) => {
    setSelectedInterests(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  const handleSubscribe = async () => {
    if (!whatsappNumber.trim()) {
      toast.error("Veuillez entrer votre numéro WhatsApp")
      return
    }
    const cleanNumber = whatsappNumber.replace(/[\s\-\(\)]/g, "")
    if (cleanNumber.replace(/\D/g, "").length < 8) {
      toast.error("Veuillez entrer un numéro WhatsApp valide")
      return
    }
    setIsSubmitting(true)
    try {
      const response = await fetch("/api/public/whatsapp-subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: whatsappNumber, interests: selectedInterests, source: "footer" })
      })
      const data = await response.json()
      if (data.success) {
        setDetectedCountry({ name: data.data.country, flag: data.data.flag })
        setShowSuccessModal(true)
        setWhatsappNumber("")
        setSelectedInterests([])
        setSubscriberCount(prev => (prev || 0) + 1)
      } else {
        toast.error(data.error || "Une erreur est survenue. Veuillez réessayer.")
      }
    } catch (error) {
      console.error("Erreur lors de l'abonnement:", error)
      toast.error("Une erreur est survenue. Veuillez réessayer.")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Afficher un état de chargement si le client n'est pas encore prêt
  if (!isClient) {
    return (
      <footer className="fixed-footer-bottom bg-[#535455] text-white">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Skeletons de chargement */}
            {[...Array(4)].map((_, index) => (
              <div key={index} className="space-y-4">
                <div className="animate-pulse bg-gray-600 h-6 w-32 rounded"></div>
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse bg-gray-600 h-4 w-24 rounded"></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </footer>
    )
  }

  return (
    <footer className="fixed-footer-bottom bg-[#535455] text-white">
      <div className="container relative z-20 mx-auto px-4 py-8 sm:py-12">
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
          {/* Company Info */}
          <div className="space-y-4 text-center md:text-left">
            <div className="group relative z-30 flex items-center justify-center md:justify-start">
              <div className="w-20 h-20 group-hover:scale-110 transition-transform duration-300 animate-pulse animate-float">
                {canUseNextImageForLogo ? (
                  <Image 
                    src={resolvedLogoSrc} 
                    alt={`${resolvedSiteName} Logo`} 
                    width={80} 
                    height={80} 
                    className="w-full h-full object-contain"
                    priority
                  />
                ) : (
                  <img
                    src={resolvedLogoSrc || '/images/logo.png'}
                    alt={`${resolvedSiteName} Logo`}
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            </div>
            <p className="text-gray-300 text-sm leading-relaxed hover:text-white transition-colors duration-300">
              La marketplace innovante qui révolutionne le commerce en ligne avec son système de points unique et ses
              fonctionnalités sociales avancées.
            </p>
            <div className="flex justify-center space-x-3 md:justify-start">
              <Button 
                size="icon" 
                variant="ghost" 
                className="text-gray-300 hover:text-[#ff6600] group transition-all duration-300 hover:scale-110 animate-float"
              >
                <Facebook className="h-4 w-4 group-hover:animate-bounce" />
              </Button>
              <Button 
                size="icon" 
                variant="ghost" 
                className="text-gray-300 hover:text-[#ff6600] group transition-all duration-300 hover:scale-110 animate-float"
                style={{ animationDelay: '0.5s' }}
              >
                <Twitter className="h-4 w-4 group-hover:animate-bounce" />
              </Button>
              <Button 
                size="icon" 
                variant="ghost" 
                className="text-gray-300 hover:text-[#ff6600] group transition-all duration-300 hover:scale-110 animate-float"
                style={{ animationDelay: '1s' }}
              >
                <Instagram className="h-4 w-4 group-hover:animate-bounce" />
              </Button>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4 text-center md:text-left">
            <h3 className="font-semibold text-lg hover:text-[#ff6600] transition-colors duration-300 group-hover:text-shimmer">Liens Rapides</h3>
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm md:block md:space-y-2">
              <li className="group">
                <Link href="/about" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  À propos
                </Link>
              </li>
              <li className="group">
                <Link href="/how-it-works" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  Comment ça marche
                </Link>
              </li>
              <li className="group">
                <Link href="/become-seller" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  Devenir vendeur
                </Link>
              </li>
              <li className="group">
                <Link href="/points-system" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  Système de points
                </Link>
              </li>
              <li className="group">
                <Link href="/mobile-app" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  Application mobile
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="space-y-4 text-center md:text-left">
            <h3 className="font-semibold text-lg hover:text-[#ff6600] transition-colors duration-300 group-hover:text-shimmer">Support</h3>
            <ul className="footer-support-links flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm md:flex-col md:items-start md:gap-0 md:space-y-2">
              <li className="group">
                <Link href="/help" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  Centre d'aide
                </Link>
              </li>
              <li className="group">
                <Link href="/contact" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  Nous contacter
                </Link>
              </li>
              <li className="group">
                <Link href="/shipping" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  Livraison
                </Link>
              </li>
              <li className="group">
                <Link href="/returns" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  Retours
                </Link>
              </li>
              <li className="group">
                <Link href="/faq" className="inline-block text-gray-300 transition-all duration-300 hover:text-[#ff6600] md:group-hover:translate-x-1">
                  FAQ
                </Link>
              </li>
            </ul>
            <div className="footer-support-contact flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm md:flex-col md:items-start md:gap-0 md:space-y-2">
              <a 
                href={`https://wa.me/${resolvedSupportPhone.replace(/\D/g, '')}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="group flex max-w-full items-center justify-center gap-2 text-gray-300 transition-colors duration-300 hover:text-[#ff6600] cursor-pointer md:justify-start"
              >
                <Phone className="h-4 w-4 group-hover:animate-pulse animate-float" />
                <span className="max-w-full break-all transition-transform duration-300 md:group-hover:translate-x-1 md:break-normal">{resolvedSupportPhone}</span>
              </a>
              <a 
                href={`mailto:${resolvedSupportEmail}`} 
                className="group flex max-w-full items-center justify-center gap-2 text-gray-300 transition-colors duration-300 hover:text-[#ff6600] cursor-pointer md:justify-start"
              >
                <Mail className="h-4 w-4 group-hover:animate-pulse animate-float" style={{ animationDelay: '0.3s' }} />
                <span className="max-w-full break-all transition-transform duration-300 md:group-hover:translate-x-1 md:break-normal">{resolvedSupportEmail}</span>
              </a>
            </div>
          </div>

          {/* Newsletter */}
          <div className="space-y-4 text-center md:text-left">
            <h3 className="font-semibold text-lg hover:text-[#ff6600] transition-colors duration-300 group-hover:text-shimmer">Newsletter</h3>
            <p className="text-gray-300 text-sm hover:text-white transition-colors duration-300">Restez informé des dernières offres et nouveautés</p>
            <div className="flex min-w-0 items-stretch gap-2 md:flex-col">
              <Input
                type="tel"
                placeholder="Votre WhatsApp (+229 XX XX XX XX)"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="min-w-0 flex-1 bg-gray-600 border-gray-500 text-white placeholder:text-gray-400 focus:border-[#ff6600] transition-all duration-300 hover:bg-gray-500 md:w-full md:flex-none"
              />
              <Button 
                onClick={handleSubscribe}
                disabled={isSubmitting || !whatsappNumber.trim()}
                className="w-auto shrink-0 whitespace-nowrap bg-[#ff6600] hover:bg-[#e55a00] group transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed md:w-full"
              >
                {isSubmitting ? (
                  <div className="flex items-center space-x-2 whitespace-nowrap">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span className="hidden sm:inline">Envoi en cours...</span>
                    <span className="sm:hidden">Envoi...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2 whitespace-nowrap">
                    <MessageCircle className="h-4 w-4" />
                    <span className="group-hover:translate-x-1 transition-transform duration-300">S'abonner</span>
                  </div>
                )}
              </Button>
            </div>
            <div className="text-xs text-gray-400 hover:text-gray-300 transition-colors duration-300">
              En vous abonnant, vous acceptez notre politique de confidentialité.
            </div>
          </div>
        </div>

        <div className="border-t border-gray-600 mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-sm text-gray-300 hover:text-white transition-colors duration-300">
              © 2026 Probooster. Tous droits réservés. Développé par{" "}
              <a
                href="https://wa.me/22996567436"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#ff6600] hover:text-orange-400 transition-colors duration-300 underline"
              >
                Genuis Box
              </a>
            </div>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
              <Link href="/privacy" className="text-gray-300 hover:text-[#ff6600] transition-all duration-300 hover:translate-y-[-2px] inline-block">
                Confidentialité
              </Link>
              <Link href="/terms" className="text-gray-300 hover:text-[#ff6600] transition-all duration-300 hover:translate-y-[-2px] inline-block">
                Conditions d'utilisation
              </Link>
              <Link href="/cookies" className="text-gray-300 hover:text-[#ff6600] transition-all duration-300 hover:translate-y-[-2px] inline-block">
                Cookies
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-3 text-xl">
              <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-white" />
              </div>
              <span>Abonnement Réussi !</span>
            </DialogTitle>
            <DialogDescription>
              Votre abonnement aux notifications WhatsApp a été activé avec succès
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <p className="text-gray-600">
                Votre abonnement a été enregistré avec succès !
              </p>
              <p className="text-sm text-gray-500">
                Un message WhatsApp a été envoyé à l'administrateur.
              </p>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 text-green-700">
                <MessageCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Prochaines étapes :</span>
              </div>
              <ul className="mt-2 space-y-1 text-sm text-green-600">
                <li>• Vous recevrez bientôt un message de confirmation</li>
                <li>• Les alertes seront envoyées sur WhatsApp</li>
                <li>• Vous pouvez vous désabonner à tout moment</li>
              </ul>
            </div>

            <Button 
              onClick={() => setShowSuccessModal(false)}
              className="w-full bg-[#ff6600] hover:bg-[#e55a00]"
            >
              Fermer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </footer>
  )
}
