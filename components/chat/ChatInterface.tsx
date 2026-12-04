'use client'

import React, { useEffect, useState } from 'react'
import { ChatSessionList } from './ChatSessionList'
import { GlobalChat } from './GlobalChat'
import { useChatContext } from '@/lib/chat-context-supabase'

export const ChatInterface: React.FC = () => {
  const { activeChatSession } = useChatContext()
  const [mobilePane, setMobilePane] = useState<'list' | 'chat'>(() =>
    activeChatSession ? 'chat' : 'list'
  )

  useEffect(() => {
    setMobilePane(activeChatSession ? 'chat' : 'list')
  }, [activeChatSession?.id])

  return (
    <div className="flex h-full min-h-0 overflow-hidden bg-gray-50">
      <div
        className={`${mobilePane === 'list' ? 'flex' : 'hidden md:flex'} h-full min-h-0 w-full shrink-0 md:w-80`}
      >
        <ChatSessionList onSelectSession={() => setMobilePane('chat')} />
      </div>
      <div className={`${mobilePane === 'chat' ? 'flex' : 'hidden md:flex'} min-h-0 min-w-0 flex-1`}>
        <GlobalChat onBackToList={() => setMobilePane('list')} />
      </div>
    </div>
  )
}
