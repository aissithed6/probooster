import {
  DEFAULT_SUPPORT_CHAT_CONFIG,
  SUPPORT_WEEKDAYS,
  type SupportChatConfig,
  type SupportDaySchedule,
  type SupportWeekday
} from '@/lib/types/support-chat'

export type SupportStatusReason =
  | 'open'
  | 'disabled'
  | 'before-hours'
  | 'after-hours'
  | 'closed-day'
  | 'holiday'

export interface SupportStatus {
  /** Le service est-il joignable à cet instant ? */
  online: boolean
  /** Le service est-il désactivé par l'admin ? */
  disabled: boolean
  /** Jour de la semaine courant (fuseau configuré). */
  weekday: SupportWeekday
  /** Date locale (YYYY-MM-DD) dans le fuseau configuré. */
  dateKey: string
  /** Heure locale au format HH:MM. */
  timeLabel: string
  /** Prochaine ouverture (ISO) si hors ligne, sinon null. */
  nextOpenAt: string | null
  /** Raison de l'état courant. */
  reason: SupportStatusReason
  /** Message à afficher (accueil si en ligne, absence sinon). */
  message: string
}

const WEEKDAY_LOOKUP: Record<string, SupportWeekday> = {
  sun: 'sunday',
  mon: 'monday',
  tue: 'tuesday',
  wed: 'wednesday',
  thu: 'thursday',
  fri: 'friday',
  sat: 'saturday'
}

const DAY_MS = 24 * 60 * 60 * 1000

function toMinutes(value: unknown): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim())
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return hours * 60 + minutes
}

function minutesToLabel(total: number): string {
  const hours = Math.floor(total / 60) % 24
  const minutes = total % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/**
 * Fusionne une configuration partielle avec les valeurs par défaut.
 * Garantit que tous les jours de la semaine sont présents et cohérents.
 */
export function normalizeSupportConfig(input?: Partial<SupportChatConfig> | null): SupportChatConfig {
  const raw = (input && typeof input === 'object' ? input : {}) as Partial<SupportChatConfig>
  const scheduleInput = (raw.schedule && typeof raw.schedule === 'object' ? raw.schedule : {}) as Record<string, unknown>

  const schedule = SUPPORT_WEEKDAYS.reduce<Record<SupportWeekday, SupportDaySchedule>>((acc, day) => {
    const fallback = DEFAULT_SUPPORT_CHAT_CONFIG.schedule[day]
    const candidate = (scheduleInput[day] && typeof scheduleInput[day] === 'object'
      ? scheduleInput[day]
      : {}) as Partial<SupportDaySchedule>
    acc[day] = {
      enabled: typeof candidate.enabled === 'boolean' ? candidate.enabled : fallback.enabled,
      start: toMinutes(candidate.start) != null ? String(candidate.start) : fallback.start,
      end: toMinutes(candidate.end) != null ? String(candidate.end) : fallback.end
    }
    return acc
  }, {} as Record<SupportWeekday, SupportDaySchedule>)

  const holidays = Array.isArray(raw.holidays)
    ? raw.holidays.map((item) => String(item).trim()).filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item))
    : []

  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : DEFAULT_SUPPORT_CHAT_CONFIG.enabled,
    timezone:
      typeof raw.timezone === 'string' && raw.timezone.trim().length > 0
        ? raw.timezone.trim()
        : DEFAULT_SUPPORT_CHAT_CONFIG.timezone,
    welcomeMessage:
      typeof raw.welcomeMessage === 'string' && raw.welcomeMessage.trim().length > 0
        ? raw.welcomeMessage
        : DEFAULT_SUPPORT_CHAT_CONFIG.welcomeMessage,
    offlineMessage:
      typeof raw.offlineMessage === 'string' && raw.offlineMessage.trim().length > 0
        ? raw.offlineMessage
        : DEFAULT_SUPPORT_CHAT_CONFIG.offlineMessage,
    schedule,
    holidays
  }
}

interface ZonedParts {
  weekday: SupportWeekday
  dateKey: string
  minutes: number
  timeLabel: string
}

/**
 * Retourne la date/heure "murale" (wall clock) dans un fuseau donné, sans dépendance externe.
 */
function getZonedParts(date: Date, timezone: string): ZonedParts {
  let formatter: Intl.DateTimeFormat
  try {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  } catch {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  }

  const parts = formatter.formatToParts(date)
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? ''

  const weekdayRaw = pick('weekday').toLowerCase().slice(0, 3)
  const weekday = WEEKDAY_LOOKUP[weekdayRaw] ?? 'monday'
  const year = pick('year')
  const month = pick('month')
  const day = pick('day')
  let hour = Number(pick('hour'))
  if (hour === 24) hour = 0
  const minutes = hour * 60 + Number(pick('minute'))

  return {
    weekday,
    dateKey: `${year}-${month}-${day}`,
    minutes,
    timeLabel: minutesToLabel(minutes)
  }
}

/**
 * Convertit une heure murale (dateKey + HH:MM) d'un fuseau donné en instant absolu.
 * Approche : on calcule l'offset du fuseau à partir de l'instant de référence.
 */
function wallClockToInstant(dateKey: string, hhmm: string, timezone: string, reference: Date): Date | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  const time = toMinutes(hhmm)
  if (!dateMatch || time == null) return null

  const year = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const day = Number(dateMatch[3])
  const hours = Math.floor(time / 60)
  const minutes = time % 60

  const asUtc = Date.UTC(year, month - 1, day, hours, minutes, 0)

  const refParts = getZonedParts(reference, timezone)
  const refMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(refParts.dateKey)
  if (!refMatch) return null
  const refAsUtc = Date.UTC(
    Number(refMatch[1]),
    Number(refMatch[2]) - 1,
    Number(refMatch[3]),
    Math.floor(refParts.minutes / 60),
    refParts.minutes % 60,
    0
  )
  const offset = reference.getTime() - refAsUtc
  return new Date(asUtc - offset)
}

interface NextOpening {
  iso: string
  weekday: SupportWeekday
  dateKey: string
  label: string
}

/**
 * Cherche la prochaine ouverture planifiée à partir de `now` (jusqu'à 15 jours).
 */
export function findNextOpening(config: SupportChatConfig, now: Date = new Date()): NextOpening | null {
  if (!config.enabled) return null

  for (let offset = 0; offset <= 15; offset += 1) {
    const probe = new Date(now.getTime() + offset * DAY_MS)
    const parts = getZonedParts(probe, config.timezone)
    if (config.holidays.includes(parts.dateKey)) continue

    const schedule = config.schedule[parts.weekday]
    if (!schedule?.enabled) continue

    const startMinutes = toMinutes(schedule.start)
    if (startMinutes == null) continue

    // Sur le jour courant, une ouverture déjà passée ne compte pas.
    if (offset === 0 && parts.minutes >= startMinutes) continue

    const instant = wallClockToInstant(parts.dateKey, schedule.start, config.timezone, probe)
    if (!instant) continue

    return {
      iso: instant.toISOString(),
      weekday: parts.weekday,
      dateKey: parts.dateKey,
      label: schedule.start
    }
  }

  return null
}

/**
 * Calcule l'état de disponibilité du service assistance à un instant donné.
 */
export function getSupportStatus(
  configInput?: Partial<SupportChatConfig> | null,
  now: Date = new Date()
): SupportStatus {
  const config = normalizeSupportConfig(configInput)
  const parts = getZonedParts(now, config.timezone)
  const schedule = config.schedule[parts.weekday]
  const isHoliday = config.holidays.includes(parts.dateKey)

  const base = {
    weekday: parts.weekday,
    dateKey: parts.dateKey,
    timeLabel: parts.timeLabel
  }

  if (!config.enabled) {
    return {
      ...base,
      online: false,
      disabled: true,
      nextOpenAt: null,
      reason: 'disabled',
      message: config.offlineMessage
    }
  }

  const startMinutes = toMinutes(schedule?.start)
  const endMinutes = toMinutes(schedule?.end)

  if (schedule?.enabled && !isHoliday && startMinutes != null && endMinutes != null) {
    if (parts.minutes >= startMinutes && parts.minutes < endMinutes) {
      return {
        ...base,
        online: true,
        disabled: false,
        nextOpenAt: null,
        reason: 'open',
        message: config.welcomeMessage
      }
    }

    if (parts.minutes < startMinutes) {
      const instant = wallClockToInstant(parts.dateKey, schedule.start, config.timezone, now)
      return {
        ...base,
        online: false,
        disabled: false,
        nextOpenAt: instant ? instant.toISOString() : null,
        reason: 'before-hours',
        message: config.offlineMessage
      }
    }
  }

  const next = findNextOpening(config, new Date(now.getTime() + DAY_MS))
  const reason: SupportStatusReason = isHoliday
    ? 'holiday'
    : schedule?.enabled
      ? 'after-hours'
      : 'closed-day'

  return {
    ...base,
    online: false,
    disabled: false,
    nextOpenAt: next?.iso ?? null,
    reason,
    message: config.offlineMessage
  }
}

/**
 * Formate la prochaine ouverture en texte court lisible (ex: "demain à 08:00").
 */
export function formatNextOpening(
  iso: string | null,
  timezone: string,
  now: Date = new Date(),
  locale = 'fr-FR'
): string | null {
  if (!iso) return null
  try {
    const target = new Date(iso)
    const targetParts = getZonedParts(target, timezone)
    const todayParts = getZonedParts(now, timezone)
    const timeLabel = targetParts.timeLabel

    if (targetParts.dateKey === todayParts.dateKey) {
      return `aujourd'hui à ${timeLabel}`
    }

    const tomorrowKey = getZonedParts(new Date(now.getTime() + DAY_MS), timezone).dateKey
    if (targetParts.dateKey === tomorrowKey) {
      return `demain à ${timeLabel}`
    }

    const label = new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    }).format(target)
    return `${label} à ${timeLabel}`
  } catch {
    return null
  }
}
