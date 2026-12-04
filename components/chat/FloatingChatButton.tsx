'use client'

import React, { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { MessageCircle } from 'lucide-react'
import { useChatContext } from '@/lib/chat-context-supabase'
import { cn } from '@/lib/utils'

interface FloatingChatButtonProps {
  className?: string
}

export const FloatingChatButton: React.FC<FloatingChatButtonProps> = ({ className }) => {
  const [mounted, setMounted] = useState(false)
  const { chatSessions, isAnyChatOpen, setIsAnyChatOpen } = useChatContext()

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || isAnyChatOpen) {
    return null
  }

  const totalUnread = chatSessions.reduce((sum, s) => sum + (s.unreadCount || 0), 0)
  const openChat = () => setIsAnyChatOpen(true)

  return (
    <div className={cn("fixed bottom-6 right-6 z-[60] hidden md:block", className)}>
      <Button
        onClick={openChat}
        className="group relative h-16 w-16 rounded-full bg-gradient-to-r from-orange-600 to-red-600 shadow-2xl transition-all duration-500 hover:scale-110 hover:from-orange-700 hover:to-red-700 hover:shadow-orange-500/50 active:scale-95"
        size="icon"
        aria-label="Ouvrir le chat"
      >
        <MessageCircle className="h-8 w-8 text-white transition-transform duration-300 group-hover:rotate-12" />
        {totalUnread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white shadow-lg">
            {totalUnread > 99 ? '99+' : totalUnread}
          </span>
        )}
        <span className="absolute inset-0 rounded-full bg-white/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </Button>
    </div>
  )
}
