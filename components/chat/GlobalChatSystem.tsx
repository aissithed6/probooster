'use client'

import React, { useState, useEffect } from 'react'
import { ChatInterface } from './ChatInterface'
import { Button } from '@/components/ui/button'
import { MessageCircle, X } from 'lucide-react'
import { useChatContext } from '@/lib/chat-context-supabase'

export const GlobalChatSystem: React.FC = () => {
  const { isAnyChatOpen, setIsAnyChatOpen } = useChatContext()

  useEffect(() => {
    if (isAnyChatOpen) {
      console.log('💬 GlobalChatSystem est maintenant OUVERT et visible')
    }
  }, [isAnyChatOpen])

  if (!isAnyChatOpen) return null

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-0 backdrop-blur-md animate-in fade-in duration-300 md:p-4">
      <div className="flex h-[100dvh] w-full max-w-7xl flex-col overflow-hidden bg-white shadow-2xl md:h-[90vh] md:rounded-2xl animate-in zoom-in-95 duration-300">
        {/* En-tête du modal */}
        <div className="z-10 flex shrink-0 items-center justify-between bg-gradient-to-r from-[#ff6600] to-orange-500 p-3 text-white shadow-lg md:p-4">
          <div className="flex min-w-0 items-center space-x-2 md:space-x-3">
            <div className="shrink-0 rounded-lg bg-white/20 p-2">
              <MessageCircle className="h-5 w-5 text-white md:h-6 md:w-6" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold md:text-xl">
                <span className="md:hidden">Messages</span>
                <span className="hidden md:inline">Centre de Messagerie Probooster</span>
              </h2>
              <p className="hidden text-xs text-orange-100 md:block">Conversations en temps réel synchronisées</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsAnyChatOpen(false)}
            aria-label="Fermer la messagerie"
            className="ml-2 h-10 w-10 shrink-0 rounded-full text-white hover:bg-white/20"
          >
            <X className="h-5 w-5 md:h-6 md:w-6" />
          </Button>
        </div>

        {/* Contenu du chat */}
        <div className="min-h-0 flex-1 overflow-hidden bg-gray-50">
          <ChatInterface />
        </div>
      </div>
    </div>
  )
}
