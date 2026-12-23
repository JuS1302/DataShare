/**
 * Petites fonctions d'affichage partagées par plusieurs pages.
 */

/** Écrit une taille de façon lisible : 2726297 octets → « 2,6 Mo ». */
export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`
  return `${(bytes / (1024 * 1024)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
}

/** Écrit une date de l'API de façon lisible : « 2026-12-17T16:01:29+00:00 » → « 17/12/2026 ». */
export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR')
}

/** Nombre de jours de calendrier entre aujourd'hui et la date : 0 = aujourd'hui, 1 = demain… */
export function daysUntil(isoDate: string): number {
  // On compare des jours de calendrier (minuit à minuit), pas des heures
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const day = new Date(isoDate)
  day.setHours(0, 0, 0, 0)
  return Math.round((day.getTime() - today.getTime()) / (24 * 60 * 60 * 1000))
}

/** Écrit l'expiration comme sur la maquette : « Expire aujourd'hui », « Expire demain », « Expire dans 3 jours ». */
export function formatExpiry(isoDate: string): string {
  const daysLeft = daysUntil(isoDate)
  if (daysLeft <= 0) return "Expire aujourd'hui"
  if (daysLeft === 1) return 'Expire demain'
  return `Expire dans ${daysLeft} jours`
}
