'use client'

import { useEffect, useMemo, useState } from 'react'

import { usePublicGlobalSettings } from '@/contexts/PublicGlobalSettingsContext'
import { getSupportStatus, normalizeSupportConfig, type SupportStatus } from '@/lib/utils/support-hours'
import type { SupportChatConfig } from '@/lib/types/support-chat'

interface UseSupportStatusResult {
  config: SupportChatConfig
  status: SupportStatus
}

/**
 * Expose la configuration et l'état de disponibilité du service assistance.
 * La disponibilité est recalculée chaque minute pour rester à jour en direct.
 */
export function useSupportStatus(): UseSupportStatusResult {
  const { data } = usePublicGlobalSettings()
  const config = useMemo(() => normalizeSupportConfig(data?.supportChat ?? null), [data?.supportChat])

  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(intervalId)
  }, [])

  const status = useMemo(() => getSupportStatus(config, now), [config, now])

  return { config, status }
}
