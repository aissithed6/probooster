/**
 * Configuration du service Assistance (support) géré par l'admin.
 * Stockée dans `super_admin_settings.settings.integrationConfig.supportChat`
 * et exposée en lecture publique (vue "safe") via /api/public/global-settings.
 */

export type SupportWeekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday'

export interface SupportDaySchedule {
  /** Le jour est-il ouvré ? */
  enabled: boolean
  /** Heure d'ouverture au format HH:MM (24h). */
  start: string
  /** Heure de fermeture au format HH:MM (24h). */
  end: string
}

export interface SupportChatConfig {
  /** Active/désactive entièrement le service assistance. */
  enabled: boolean
  /** Fuseau horaire IANA utilisé pour évaluer les horaires (ex: Africa/Porto-Novo). */
  timezone: string
  /** Message affiché quand l'assistance est en ligne. */
  welcomeMessage: string
  /** Message affiché quand l'assistance est hors ligne. */
  offlineMessage: string
  /** Planning hebdomadaire d'ouverture. */
  schedule: Record<SupportWeekday, SupportDaySchedule>
  /** Jours fériés (dates ISO YYYY-MM-DD) où l'assistance est fermée. */
  holidays: string[]
}

export const SUPPORT_WEEKDAYS: SupportWeekday[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday'
]

export const SUPPORT_WEEKDAY_LABELS: Record<SupportWeekday, string> = {
  monday: 'Lundi',
  tuesday: 'Mardi',
  wednesday: 'Mercredi',
  thursday: 'Jeudi',
  friday: 'Vendredi',
  saturday: 'Samedi',
  sunday: 'Dimanche'
}

function daySchedule(enabled: boolean, start = '08:00', end = '20:00'): SupportDaySchedule {
  return { enabled, start, end }
}

export const DEFAULT_SUPPORT_CHAT_CONFIG: SupportChatConfig = {
  enabled: true,
  timezone: 'Africa/Porto-Novo',
  welcomeMessage:
    "Bonjour 👋 Notre équipe Support est en ligne. Décrivez votre besoin, un conseiller vous répond très vite.",
  offlineMessage:
    "Nos conseillers sont actuellement hors ligne. Laissez votre message ici : nous vous répondrons dès notre retour.",
  schedule: {
    monday: daySchedule(true, '08:00', '20:00'),
    tuesday: daySchedule(true, '08:00', '20:00'),
    wednesday: daySchedule(true, '08:00', '20:00'),
    thursday: daySchedule(true, '08:00', '20:00'),
    friday: daySchedule(true, '08:00', '20:00'),
    saturday: daySchedule(true, '09:00', '18:00'),
    sunday: daySchedule(false, '00:00', '00:00')
  },
  holidays: []
}
