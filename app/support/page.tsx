"use client"

import { 
  MessageCircle, 
  Phone, 
  Mail, 
  Clock, 
  Search, 
  HelpCircle, 
  FileText, 
  Shield, 
  CreditCard, 
  ShoppingBag, 
  Coins, 
  Users, 
  Settings, 
  ArrowRight, 
  Sparkles, 
  TrendingUp, 
  Zap, 
  Star, 
  Award, 
  CheckCircle, 
  AlertCircle, 
  Info,
  ChevronRight,
  ExternalLink,
  MessageSquare,
  Headphones,
  LifeBuoy,
  BookOpen,
  Video,
  Download,
  Globe,
  Smartphone,
  Monitor,
  Tablet
} from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useMoney } from "@/lib/hooks/use-money"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useChatContext } from "@/lib/chat-context-supabase"
import { ChatService } from "@/lib/services/chat-service"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "react-hot-toast"
import { useState, useCallback } from "react"
import { supabase } from "@/lib/supabase"
import { UserGuideModal } from "@/components/support/UserGuideModal"
import { VideoTutorialsModal } from "@/components/support/VideoTutorialsModal"
import { ApiDocumentationModal } from "@/components/support/ApiDocumentationModal"
import AutoScrollRail from "@/components/ui/auto-scroll-rail"

/**
 * Joue un son de notification pour alerter d'un nouveau message
 */
const playNotificationSound = () => {
  try {
    // Créer un son de notification simple (bip)
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)

    oscillator.frequency.value = 800 // Fréquence du bip
    oscillator.type = 'sine'
    gainNode.gain.value = 0.3 // Volume

    oscillator.start()
    oscillator.stop(audioContext.currentTime + 0.2) // Durée du bip
  } catch (error) {
    console.error('Erreur lors de la lecture du son:', error)
  }
}

/**
 * Envoie une notification à tous les administrateurs
 */
const notifyAdmins = async (senderName: string, message: string) => {
  try {
    // Récupérer tous les admins
    const { data: admins } = await supabase
      .from('users')
      .select('id')
      .in('role', ['super_admin', 'admin'])

    if (!admins || admins.length === 0) return

    // Créer une notification pour chaque admin
    const notifications = admins.map(admin => ({
      user_id: admin.id,
      type: 'support_chat',
      title: 'Nouveau message de support',
      message: `${senderName}: ${message.substring(0, 100)}${message.length > 100 ? '...' : ''}`,
      is_read: false,
      priority: 'high' as const,
      action_url: '/super-admin-dashboard?tab=chat',
      created_at: new Date().toISOString()
    }))

    await supabase.from('user_notifications').insert(notifications)
  } catch (error) {
    console.error('Erreur lors de l\'envoi des notifications:', error)
  }
}

export default function SupportPage() {
  const { currencyCode } = useMoney()
  const { user } = useAuth()
  const { createChatSession, openChatSession, chatSessions, setIsAnyChatOpen, sendMessage, activeChatSession } = useChatContext()
  const [isLoadingChat, setIsLoadingChat] = useState(false)
  const [showUserGuide, setShowUserGuide] = useState(false)
  const [showVideoTutorials, setShowVideoTutorials] = useState(false)
  const [showApiDocs, setShowApiDocs] = useState(false)

  /**
   * Envoie un message de support et notifie les admins
   */
  const handleSendSupportMessage = useCallback(async (message: string) => {
    if (!user || !message.trim()) return

    // Envoyer le message
    await sendMessage(message.trim())

    // Notifier les admins (notification in-app + son)
    await notifyAdmins(user.email || 'Utilisateur', message.trim())

    // Jouer un son pour confirmer l'envoi
    playNotificationSound()
  }, [user, sendMessage])

  /**
   * Ouvre le chat de support avec l'administrateur système.
   * Crée une nouvelle session si nécessaire, sinon réouvre la session existante.
   * Même si l'admin est hors ligne, l'utilisateur peut laisser un message.
   */
  const handleOpenChat = async () => {
    if (!user) {
      toast.error("Veuillez vous connecter pour accéder au chat.")
      return
    }

    setIsLoadingChat(true)
    const loadingToast = toast.loading("Ouverture du chat de support...")
    try {
      // 1. Recuperer l'admin (toujours un UUID valide grace au fallback systeme)
      let admin = await ChatService.getSystemAdmin(user.id)
      if (!admin) {
        toast.error("Le systeme de chat est en cours de maintenance. Veuillez nous contacter par email.")
        return
      }

      // 2. Si l'admin est l'utilisateur lui-meme, utiliser l'ID systeme
      if (admin.id === user.id) {
        admin = {
          id: '00000000-0000-1000-8000-000000000000',
          name: 'Support Probooster',
          avatar_url: undefined
        }
      }

      // 3. Verifier si une session de support existe deja
      const existingSession = chatSessions.find(s =>
        (s.sellerId === admin.id) ||
        (s.sellerName?.toLowerCase().includes('support'))
      )

      let sessionId: string
      if (existingSession) {
        sessionId = existingSession.id
      } else {
        // 3. Creer une nouvelle session avec l'admin (UUID valide garanti par getSystemAdmin)
        const newSessionId = await createChatSession(admin.id, admin.name, admin.avatar_url)
        if (!newSessionId) {
          toast.error("Impossible de creer la conversation. Veuillez reessayer ou nous contacter par email.")
          return
        }
        sessionId = newSessionId
      }

      // 4. Ouvrir la session dans le chat
      openChatSession(sessionId)

      // 5. Ouvrir l'UI du chat
      setIsAnyChatOpen(true)

      // 6. Message de succes
      toast.success("Chat de support ouvert !")
      toast.info("Un conseiller vous repondra des que possible. Vous pouvez laisser un message.", { duration: 5000 })
    } catch (error) {
      console.error("Erreur ouverture chat support:", error)
      toast.error("Erreur lors de l'ouverture du chat. Veuillez réessayer.")
    } finally {
      toast.dismiss(loadingToast)
      setIsLoadingChat(false)
    }
  }

  return (
    <div className="support-page min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">

      {/* Enhanced Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-orange-50 via-white to-yellow-50 py-8 sm:py-20">
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-32 h-32 bg-orange-200 rounded-full opacity-20 animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-24 h-24 bg-yellow-200 rounded-full opacity-20 animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/4 w-16 h-16 bg-red-200 rounded-full opacity-20 animate-pulse delay-500"></div>
        </div>
        
        <div className="container mx-auto px-4 text-center relative z-10">
          <div className="mb-4 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff6600] to-orange-500 px-4 py-2 text-white animate-fade-in-up sm:mb-6 sm:px-6 sm:py-3">
            <Headphones className="h-4 w-4 animate-pulse sm:h-5 sm:w-5" />
            <span className="text-sm font-semibold sm:text-lg">Support Probooster</span>
            <Headphones className="h-4 w-4 animate-pulse delay-300 sm:h-5 sm:w-5" />
          </div>
          
          <h1 className="mb-4 text-2xl font-bold text-gray-900 animate-fade-in-up animation-delay-200 sm:mb-6 sm:text-4xl md:text-6xl">
            Nous sommes là pour <span className="text-[#ff6600] animate-pulse">vous aider</span>
          </h1>
          <p className="mx-auto mb-6 max-w-4xl text-sm leading-relaxed text-gray-600 animate-fade-in-up animation-delay-400 sm:mb-8 sm:text-2xl">
            Notre équipe de support est disponible 24h/24 et 7j/7 pour répondre à toutes vos questions 
            et vous accompagner dans votre expérience Probooster
          </p>
          
          <div className="mx-auto flex w-full max-w-xl flex-row justify-center gap-2 animate-fade-in-up animation-delay-600 sm:gap-4">
            <Button 
              size="lg" 
              className="group relative h-11 min-w-0 flex-1 overflow-hidden bg-[#ff6600] px-2 py-2 text-xs text-white transition-all duration-300 hover:bg-[#e55a00] hover:shadow-xl sm:h-auto sm:px-8 sm:py-4 sm:text-lg"
              asChild
            >
              <Link href="#contact" className="flex w-full min-w-0 items-center justify-center gap-1 whitespace-nowrap sm:gap-2">
                <span className="relative z-10 sm:hidden">Contacter</span>
                <span className="relative z-10 hidden sm:inline">Contacter le support</span>
                <MessageCircle className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1 sm:h-5 sm:w-5" />
                <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-red-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
            </Button>
            
            <Button
              size="lg"
              variant="outline"
              className="group relative h-11 min-w-0 flex-1 overflow-hidden border-2 border-[#ff6600] bg-transparent px-2 py-2 text-xs text-[#ff6600] transition-all duration-300 hover:bg-[#ff6600] hover:text-white hover:shadow-xl sm:h-auto sm:px-8 sm:py-4 sm:text-lg"
              asChild
            >
              <Link href="#faq" className="flex w-full min-w-0 items-center justify-center gap-1 whitespace-nowrap sm:gap-2">
                <span className="relative z-10">FAQ</span>
                <HelpCircle className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:scale-110 sm:h-5 sm:w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Contact Methods Section */}
      <section id="contact" className="bg-gradient-to-b from-gray-50 to-white py-8 sm:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 text-center animate-fade-in-up sm:mb-16">
            <div className="mb-4 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff6600] to-orange-500 px-4 py-2 text-white sm:mb-6 sm:px-6 sm:py-3">
              <MessageSquare className="h-4 w-4 animate-pulse sm:h-5 sm:w-5" />
              <span className="text-sm font-semibold sm:text-lg">Moyens de Contact</span>
              <MessageSquare className="h-4 w-4 animate-pulse delay-300 sm:h-5 sm:w-5" />
            </div>
            <h2 className="mb-4 text-xl font-bold text-gray-900 sm:mb-6 sm:text-3xl md:text-5xl">
              Contactez-nous <span className="text-[#ff6600] animate-pulse">facilement</span>
            </h2>
            <p className="mx-auto max-w-3xl text-sm text-gray-600 sm:text-xl">
              Choisissez le moyen qui vous convient le mieux pour nous contacter
            </p>
          </div>

          <AutoScrollRail
            ariaLabel="Moyens de contacter le support"
            className="auto-scroll-rail--visible-scrollbar grid grid-cols-1 gap-5 animate-fade-in-up animation-delay-800 md:grid-cols-3 md:gap-8"
            itemClassName="auto-scroll-rail-item--support-contact"
          >
            {[
              {
                title: "Chat en Direct",
                description: "Discutez avec nos experts en temps réel",
                icon: MessageCircle,
                color: "from-[#ff6600] to-orange-500",
                time: "Réponse instantanée",
                action: "Démarrer le chat",
                href: "#chat"
              },
              {
                title: "Téléphone",
                description: "Appelez-nous pour un support vocal",
                icon: Phone,
                color: "from-green-500 to-emerald-600",
                time: "24h/24, 7j/7",
                action: "Appeler maintenant",
                href: "tel:+22991505757"
              },
              {
                title: "Email",
                description: "Envoyez-nous un message détaillé",
                icon: Mail,
                color: "from-blue-500 to-purple-600",
                time: "Réponse sous 2h",
                action: "Envoyer un email",
                href: "mailto:support@probooster.online"
              }
            ].map((method, index) => (
              <Card 
                key={index} 
                className="group relative cursor-pointer overflow-hidden border-0 bg-white shadow-lg transition-all duration-500 hover:-translate-y-3 hover:shadow-2xl animate-fade-in-up"
                style={{ animationDelay: `${(index + 1) * 0.2}s` }}
              >
                {/* Animated Background Gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br ${method.color} opacity-0 group-hover:opacity-5 transition-opacity duration-500`}></div>
                
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-blue-200 to-purple-200 rounded-full opacity-0 group-hover:opacity-20 transition-opacity duration-500 transform translate-x-10 -translate-y-10"></div>
                
                <CardHeader className="relative z-10 p-4 pb-4 text-center sm:p-6 sm:pb-6">
                  <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r ${method.color} shadow-lg transition-transform duration-300 group-hover:scale-110 sm:mb-6 sm:h-20 sm:w-20`}>
                    <method.icon className="h-7 w-7 text-white sm:h-10 sm:w-10" />
                  </div>
                  <CardTitle className="text-lg font-bold transition-colors duration-300 group-hover:text-blue-600 sm:text-2xl">
                    {method.title}
                  </CardTitle>
                </CardHeader>
                
                <CardContent className="relative z-10 p-4 pt-0 sm:p-6 sm:pt-0">
                  <CardDescription className="mb-4 text-center text-sm leading-relaxed sm:mb-6 sm:text-base">
                    {method.description}
                  </CardDescription>
                  
                  <div className="mb-4 flex items-center justify-center gap-2 sm:mb-6">
                    <Clock className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-600">{method.time}</span>
                  </div>
                  
                  <Button 
                    className={`w-full bg-gradient-to-r ${method.color} text-sm text-white transition-all duration-300 hover:from-[#e55a00] hover:to-orange-600 group-hover:scale-105`}
                    onClick={method.title === "Chat en Direct" ? handleOpenChat : undefined}
                    asChild={method.title !== "Chat en Direct"}
                  >
                    {method.title === "Chat en Direct" ? (
                      <span className="flex items-center justify-center whitespace-nowrap">
                        <span>{isLoadingChat ? "Ouverture..." : method.action}</span>
                        <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform duration-300" />
                      </span>
                    ) : (
                      <Link href={method.href} className="flex items-center justify-center whitespace-nowrap">
                        <span>{method.action}</span>
                        <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform duration-300" />
                      </Link>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </AutoScrollRail>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="bg-gradient-to-b from-white to-gray-50 py-8 sm:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 text-center animate-fade-in-up sm:mb-16">
            <div className="mb-4 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff6600] to-orange-500 px-4 py-2 text-white sm:mb-6 sm:px-6 sm:py-3">
              <HelpCircle className="h-4 w-4 animate-pulse sm:h-5 sm:w-5" />
              <span className="text-sm font-semibold sm:text-lg">Questions Fréquentes</span>
              <HelpCircle className="h-4 w-4 animate-pulse delay-300 sm:h-5 sm:w-5" />
            </div>
            <h2 className="mb-4 text-xl font-bold text-gray-900 sm:mb-6 sm:text-3xl md:text-5xl">
              FAQ <span className="text-[#ff6600] animate-pulse">Probooster</span>
            </h2>
            <p className="mx-auto max-w-3xl text-sm text-gray-600 sm:text-xl">
              Trouvez rapidement les réponses à vos questions les plus courantes
            </p>
          </div>

          <div className="grid gap-4 animate-fade-in-up animation-delay-800 sm:gap-6 lg:grid-cols-2 lg:gap-8">
            <div className="space-y-4 sm:space-y-6">
              {[
                {
                  category: "Compte & Inscription",
                  icon: Users,
                  color: "from-[#ff6600] to-orange-500",
                  questions: [
                    {
                      q: "Comment créer mon compte Probooster ?",
                      a: "Cliquez sur 'S'inscrire' en haut à droite, choisissez votre rôle (acheteur ou vendeur), remplissez vos informations et validez votre email."
                    },
                    {
                      q: "Comment récupérer mon mot de passe ?",
                      a: "Utilisez l'option 'Mot de passe oublié' sur la page de connexion. Un lien de réinitialisation vous sera envoyé par email."
                    },
                    {
                      q: "Comment modifier mes informations personnelles ?",
                      a: "Allez dans 'Mon Profil' depuis votre tableau de bord et cliquez sur 'Modifier' pour mettre à jour vos informations."
                    }
                  ]
                },
                {
                  category: "Points & Gains",
                  icon: Coins,
                  color: "from-green-500 to-emerald-600",
                  questions: [
                    {
                      q: "Comment gagner des points ?",
                      a: "Partagez des produits sur les réseaux sociaux : Facebook (+50 pts), WhatsApp (+30 pts), Instagram (+45 pts), Twitter (+40 pts)."
                    },
                    {
                      q: "Comment convertir mes points en argent ?",
                      a: `1 point = 2 ${currencyCode}. Retirez dès 5,000 ${currencyCode} atteints via votre tableau de bord dans la section 'Mes Points'.`
                    },
                    {
                      q: "Les points expirent-ils ?",
                      a: "Non, vos points n'expirent jamais. Vous pouvez les utiliser ou les convertir à tout moment."
                    }
                  ]
                }
              ].map((category, catIndex) => (
                <Card key={catIndex} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md transition-shadow duration-300 hover:shadow-lg">
                  <CardHeader className="p-4 sm:p-6">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r ${category.color} sm:h-12 sm:w-12`}>
                        <category.icon className="h-6 w-6 text-white" />
                      </div>
                      <CardTitle className="min-w-0 break-words text-base font-bold sm:text-xl">{category.category}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 pt-0 sm:px-6 sm:pb-6">
                    <div className="space-y-2">
                      {category.questions.map((item, qIndex) => (
                        <details key={qIndex} className="support-faq-question group rounded-xl border border-gray-100 bg-gray-50/70 px-3 transition-all duration-200 open:border-orange-200 open:bg-white open:shadow-sm">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-left text-sm font-semibold leading-snug text-gray-900 [&::-webkit-details-marker]:hidden">
                            <span>{item.q}</span>
                            <ChevronRight className="faq-chevron h-4 w-4 shrink-0 text-[#ff6600] transition-transform duration-200" />
                          </summary>
                          <p className="support-faq-answer border-t border-gray-100 pb-3 pt-3 text-xs leading-relaxed text-gray-600 sm:text-sm">{item.a}</p>
                        </details>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="space-y-4 sm:space-y-6">
              {[
                {
                  category: "Achats & Paiements",
                  icon: CreditCard,
                  color: "from-blue-500 to-purple-600",
                  questions: [
                    {
                      q: "Quels moyens de paiement acceptez-vous ?",
                      a: "Nous acceptons les cartes bancaires, Mobile Money, Orange Money, MTN Money et paiement par points Probooster."
                    },
                    {
                      q: "Comment suivre ma commande ?",
                      a: "Consultez 'Mes Commandes' dans votre tableau de bord. Vous recevrez aussi des notifications par email et SMS."
                    },
                    {
                      q: "Quelle est la politique de remboursement ?",
                      a: "Remboursement sous 14 jours si le produit ne correspond pas à la description. Contactez notre support pour initier la procédure."
                    }
                  ]
                },
                {
                  category: "Sécurité & Confidentialité",
                  icon: Shield,
                  color: "from-green-500 to-emerald-600",
                  questions: [
                    {
                      q: "Mes données sont-elles sécurisées ?",
                      a: "Oui, nous utilisons un chiffrement SSL avancé et respectons le RGPD. Vos données sont protégées et ne sont jamais partagées."
                    },
                    {
                      q: "Comment activer l'authentification 2FA ?",
                      a: "Allez dans 'Sécurité' de votre profil et suivez les instructions pour configurer l'authentification à deux facteurs."
                    },
                    {
                      q: "Que faire en cas de compte piraté ?",
                      a: "Contactez immédiatement notre support. Nous bloquerons votre compte et vous aiderons à le récupérer en toute sécurité."
                    }
                  ]
                }
              ].map((category, catIndex) => (
                <Card key={catIndex} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md transition-shadow duration-300 hover:shadow-lg">
                  <CardHeader className="p-4 sm:p-6">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r ${category.color} sm:h-12 sm:w-12`}>
                        <category.icon className="h-6 w-6 text-white" />
                      </div>
                      <CardTitle className="min-w-0 break-words text-base font-bold sm:text-xl">{category.category}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 pt-0 sm:px-6 sm:pb-6">
                    <div className="space-y-2">
                      {category.questions.map((item, qIndex) => (
                        <details key={qIndex} className="support-faq-question group rounded-xl border border-gray-100 bg-gray-50/70 px-3 transition-all duration-200 open:border-orange-200 open:bg-white open:shadow-sm">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-left text-sm font-semibold leading-snug text-gray-900 [&::-webkit-details-marker]:hidden">
                            <span>{item.q}</span>
                            <ChevronRight className="faq-chevron h-4 w-4 shrink-0 text-[#ff6600] transition-transform duration-200" />
                          </summary>
                          <p className="support-faq-answer border-t border-gray-100 pb-3 pt-3 text-xs leading-relaxed text-gray-600 sm:text-sm">{item.a}</p>
                        </details>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Form Section */}
      <section className="py-12 sm:py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16 animate-fade-in-up">
              <div className="inline-flex flex-wrap items-center justify-center gap-2 max-w-full bg-gradient-to-r from-[#ff6600] to-orange-500 text-white px-6 py-3 rounded-full mb-6">
                <MessageSquare className="h-5 w-5 animate-pulse" />
                <span className="font-semibold text-lg">Formulaire de Contact</span>
                <MessageSquare className="h-5 w-5 animate-pulse delay-300" />
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-gray-900 mb-6">
                Envoyez-nous un <span className="text-[#ff6600] animate-pulse">message</span>
              </h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Remplissez ce formulaire et nous vous répondrons dans les plus brefs délais
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-12 animate-fade-in-up animation-delay-800">
              <div className="space-y-8">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6 flex flex-wrap items-center gap-3">
                    <LifeBuoy className="h-8 w-8 text-[#ff6600] flex-shrink-0" />
                    Informations de Contact
                  </h3>
                  <p className="text-lg text-gray-600 mb-8">
                    Notre équipe est disponible pour vous aider avec toutes vos questions
                  </p>
                </div>
                
                <div className="space-y-6">
                  <div className="flex items-start gap-4 p-4 bg-gradient-to-r from-orange-50 to-yellow-50 rounded-xl border border-orange-200 hover:shadow-lg transition-all duration-300 cursor-pointer group">
                    <div className="w-12 h-12 flex-shrink-0 bg-gradient-to-r from-[#ff6600] to-orange-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Phone className="h-6 w-6 text-white" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-lg text-gray-900 mb-2">Téléphone</h4>
                      <Link href="tel:+22991505757" className="text-gray-600 hover:text-[#ff6600] transition-colors duration-300 break-anywhere">
                        +229 91 50 57 57
                      </Link>
                      <p className="text-sm text-gray-500">24h/24, 7j/7</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200 hover:shadow-lg transition-all duration-300 cursor-pointer group">
                    <div className="w-12 h-12 flex-shrink-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Mail className="h-6 w-6 text-white" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-lg text-gray-900 mb-2">Email</h4>
                      <Link href="mailto:support@probooster.online" className="text-gray-600 hover:text-blue-600 transition-colors duration-300 break-anywhere">
                        support@probooster.online
                      </Link>
                      <p className="text-sm text-gray-500">Réponse sous 2h</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200 hover:shadow-lg transition-all duration-300 cursor-pointer group">
                    <div className="w-12 h-12 flex-shrink-0 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Globe className="h-6 w-6 text-white" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-lg text-gray-900 mb-2">Site Web</h4>
                      <Link href="https://probooster.online" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-green-600 transition-colors duration-300 break-anywhere">
                        https://probooster.online
                      </Link>
                      <p className="text-sm text-gray-500">Support 24h/24</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-8 shadow-2xl border border-gray-200">
                <form className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Prénom</label>
                      <Input placeholder="Votre prénom" className="border-gray-300 focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Nom</label>
                      <Input placeholder="Votre nom" className="border-gray-300 focus:border-blue-500" />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <Input type="email" placeholder="votre@email.com" className="border-gray-300 focus:border-blue-500" />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                    <Input placeholder="+229 91 50 57 57" className="border-gray-300 focus:border-blue-500" />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Sujet</label>
                    <Select>
                      <SelectTrigger className="border-gray-300 focus:border-blue-500">
                        <SelectValue placeholder="Choisissez un sujet" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="account">Problème de compte</SelectItem>
                        <SelectItem value="payment">Problème de paiement</SelectItem>
                        <SelectItem value="points">Questions sur les points</SelectItem>
                        <SelectItem value="technical">Problème technique</SelectItem>
                        <SelectItem value="other">Autre</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Message</label>
                    <Textarea 
                      placeholder="Décrivez votre problème ou question en détail..." 
                      className="border-gray-300 focus:border-blue-500 min-h-[120px]"
                    />
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full bg-[#ff6600] hover:bg-[#e55a00] text-white py-4 text-lg group relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-xl"
                  >
                    <span className="relative z-10">Envoyer le message</span>
                    <MessageCircle className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-blue-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Resources Section */}
      <section className="bg-gradient-to-b from-white to-gray-50 py-8 sm:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 text-center animate-fade-in-up sm:mb-16">
            <div className="mb-4 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff6600] to-orange-500 px-4 py-2 text-white sm:mb-6 sm:px-6 sm:py-3">
              <BookOpen className="h-4 w-4 animate-pulse sm:h-5 sm:w-5" />
              <span className="text-sm font-semibold sm:text-lg">Ressources Utiles</span>
              <BookOpen className="h-4 w-4 animate-pulse delay-300 sm:h-5 sm:w-5" />
            </div>
            <h2 className="mb-4 text-xl font-bold text-gray-900 sm:mb-6 sm:text-3xl md:text-5xl">
              Centre de <span className="text-[#ff6600] animate-pulse">Ressources</span>
            </h2>
            <p className="mx-auto max-w-3xl text-sm text-gray-600 sm:text-xl">
              Accédez à nos guides, tutoriels et documentations pour une meilleure expérience
            </p>
          </div>

          <AutoScrollRail
            ariaLabel="Centre de ressources"
            className="auto-scroll-rail--visible-scrollbar grid grid-cols-1 gap-5 animate-fade-in-up animation-delay-800 md:grid-cols-2 md:gap-8 lg:grid-cols-4"
            itemClassName="auto-scroll-rail-item--support-resource"
          >
            {[
              {
                title: "Guide Utilisateur",
                description: "Tutoriel complet pour utiliser Probooster",
                icon: BookOpen,
                color: "from-[#ff6600] to-orange-500",
                action: "Consulter",
                onClick: () => setShowUserGuide(true)
              },
              {
                title: "Videos Tutoriels",
                description: "Apprenez avec nos videos explicatives",
                icon: Video,
                color: "from-blue-500 to-purple-600",
                action: "Regarder",
                onClick: () => setShowVideoTutorials(true)
              },
              {
                title: "Documentation API",
                description: "Documentation technique pour developpeurs",
                icon: FileText,
                color: "from-green-500 to-emerald-600",
                action: "Lire",
                onClick: () => setShowApiDocs(true)
              },
              {
                title: "Telechargements",
                description: "Applications mobiles et outils",
                icon: Download,
                color: "from-red-500 to-pink-600",
                action: "Telecharger",
                href: "https://probooster.up.railway.app/mobile-app"
              }
            ].map((resource, index) => (
              <Card 
                key={index} 
                className="group relative cursor-pointer overflow-hidden border-0 bg-white shadow-lg transition-all duration-500 hover:-translate-y-3 hover:shadow-2xl animate-fade-in-up"
                style={{ animationDelay: `${(index + 1) * 0.1}s` }}
              >
                {/* Animated Background Gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br ${resource.color} opacity-0 group-hover:opacity-5 transition-opacity duration-500`}></div>
                
                <CardHeader className="relative z-10 p-4 pb-4 text-center sm:p-6 sm:pb-6">
                  <div className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r ${resource.color} shadow-lg transition-transform duration-300 group-hover:scale-110 sm:mb-6 sm:h-16 sm:w-16`}>
                    <resource.icon className="h-6 w-6 text-white sm:h-8 sm:w-8" />
                  </div>
                  <CardTitle className="text-base font-bold transition-colors duration-300 group-hover:text-blue-600 sm:text-xl">
                    {resource.title}
                  </CardTitle>
                </CardHeader>
                
                <CardContent className="relative z-10 p-4 pt-0 sm:p-6 sm:pt-0">
                  <CardDescription className="mb-4 text-center text-sm leading-relaxed sm:mb-6 sm:text-base">
                    {resource.description}
                  </CardDescription>
                  
                  <Button
                    variant="outline"
                    className="w-full border-[#ff6600] text-xs text-[#ff6600] transition-all duration-300 hover:bg-[#ff6600] hover:text-white group-hover:scale-105 sm:text-sm"
                    onClick={"onClick" in resource ? resource.onClick : undefined}
                    asChild={"href" in resource && !!resource.href}
                  >
                    {"href" in resource && resource.href ? (
                      <Link href={resource.href} className="flex items-center justify-center whitespace-nowrap">
                        <span>{resource.action}</span>
                        <ExternalLink className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform duration-300" />
                      </Link>
                    ) : (
                      <span className="flex items-center justify-center whitespace-nowrap">
                        <span>{resource.action}</span>
                        <ExternalLink className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform duration-300" />
                      </span>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </AutoScrollRail>
        </div>
      </section>

            {/* CTA Section */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] to-orange-500 py-8 sm:py-20">
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-10 left-10 w-20 h-20 bg-white/10 rounded-full animate-pulse"></div>
          <div className="absolute bottom-10 right-10 w-16 h-16 bg-white/10 rounded-full animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/3 w-12 h-12 bg-white/10 rounded-full animate-pulse delay-500"></div>
        </div>
        
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="mb-4 text-xl font-bold text-white animate-fade-in-up sm:mb-6 sm:text-3xl md:text-5xl">
            Besoin d'aide <span className="animate-pulse">immédiate</span> ?
          </h2>
          <p className="mx-auto mb-6 max-w-3xl text-sm leading-relaxed text-orange-100 animate-fade-in-up animation-delay-200 sm:mb-8 sm:text-xl">
            Notre équipe de support est disponible 24h/24 et 7j/7 pour vous accompagner 
            dans toutes vos démarches sur Probooster
          </p>
          
          <div className="mx-auto flex w-full max-w-xl flex-row justify-center gap-2 animate-fade-in-up animation-delay-400 sm:gap-4">
            <Button
              size="lg"
              variant="secondary"
              className="group relative h-11 min-w-0 flex-1 overflow-hidden bg-white px-2 py-2 text-[11px] text-[#ff6600] transition-all duration-300 hover:bg-gray-100 hover:shadow-xl sm:h-auto sm:px-8 sm:py-4 sm:text-lg"
              onClick={handleOpenChat}
              disabled={isLoadingChat}
            >
              <span className="relative z-10 flex items-center justify-center gap-1 whitespace-nowrap sm:gap-2">
                {isLoadingChat ? "Ouverture..." : "Chat en direct"}
                <MessageCircle className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:scale-110 sm:h-5 sm:w-5" />
              </span>
            </Button>
            
            <Button
              size="lg"
              variant="outline"
              className="group relative h-11 min-w-0 flex-1 overflow-hidden border-2 border-white bg-transparent px-2 py-2 text-[11px] text-white transition-all duration-300 hover:bg-white hover:text-[#ff6600] hover:shadow-xl sm:h-auto sm:px-8 sm:py-4 sm:text-lg"
              asChild
            >
              <Link href="tel:+22991505757" className="flex w-full items-center justify-center gap-1 whitespace-nowrap sm:gap-2">
                <span className="relative z-10">Appeler maintenant</span>
                <Phone className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:scale-110 sm:h-5 sm:w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Resource Modals */}
      <UserGuideModal open={showUserGuide} onOpenChange={setShowUserGuide} />
      <VideoTutorialsModal open={showVideoTutorials} onOpenChange={setShowVideoTutorials} />
      <ApiDocumentationModal open={showApiDocs} onOpenChange={setShowApiDocs} />
    </div>
  )
}
