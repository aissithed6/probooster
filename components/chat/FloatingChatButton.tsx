'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { MessageCircle } from 'lucide-react'
import { useChatContext } from '@/lib/chat-context-supabase'
import { cn } from '@/lib/utils'

interface FloatingChatButtonProps {
  className?: string
}

export const FloatingChatButton: React.FC<FloatingChatButtonProps> = ({ className }) => {
  const [mounted, setMounted] = useState(false)
  const [dragOffsetX, setDragOffsetX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const dragStartXRef = useRef<number | null>(null)
  const suppressClickRef = useRef(false)
  const { chatSessions, isAnyChatOpen, setIsAnyChatOpen } = useChatContext()

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || isAnyChatOpen) {
    return null
  }

  const totalUnread = chatSessions.reduce((sum, s) => sum + (s.unreadCount || 0), 0)
  const openChat = () => setIsAnyChatOpen(true)

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    dragStartXRef.current = event.clientX
    suppressClickRef.current = false
    setIsDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartXRef.current === null) return
    const deltaX = event.clientX - dragStartXRef.current
    if (Math.abs(deltaX) > 8) suppressClickRef.current = true
    setDragOffsetX(Math.max(-96, Math.min(0, deltaX)))
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartXRef.current === null) return
    const deltaX = event.clientX - dragStartXRef.current
    if (deltaX <= -56) openChat()
    dragStartXRef.current = null
    setIsDragging(false)
    setDragOffsetX(0)
    if (suppressClickRef.current) {
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 150)
    }
  }

  const handlePointerCancel = () => {
    dragStartXRef.current = null
    suppressClickRef.current = false
    setIsDragging(false)
    setDragOffsetX(0)
  }

  return (
    <>
      <div className={cn("fixed right-2 top-1/2 z-[60] -translate-y-1/2 md:hidden", className)}>
        <button
          type="button"
          onClick={() => {
            if (suppressClickRef.current) {
              suppressClickRef.current = false
              return
            }
            openChat()
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className={cn(
            "relative flex h-28 w-11 touch-pan-y select-none flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-orange-600 to-red-600 text-white shadow-xl ring-1 ring-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300",
            isDragging ? "transition-none" : "transition-transform duration-200"
          )}
          style={{ transform: `translateX(${dragOffsetX}px)` }}
          aria-label="Ouvrir le chat ou glisser vers la gauche"
          title="Appuyez ou glissez vers la gauche pour ouvrir le chat"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="text-[10px] font-bold tracking-widest">CHAT</span>
          {totalUnread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white">
              {totalUnread > 99 ? '99+' : totalUnread}
            </span>
          )}
        </button>
      </div>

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
    </>
  )
}
