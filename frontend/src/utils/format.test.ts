import { describe, expect, it } from 'vitest'
import { daysUntil, formatExpiry, formatSize } from './format'

// Tests unitaires de formatSize : taille en octets → texte lisible
describe('formatSize', () => {
  it('écrit les petites tailles en Ko', () => {
    // 2048 octets = 2 × 1024 = 2 Ko
    expect(formatSize(2048)).toBe('2 Ko')
  })

  it('écrit au moins 1 Ko, même pour un tout petit fichier', () => {
    // 10 octets arrondis donneraient 0 Ko : la fonction met 1 au minimum
    expect(formatSize(10)).toBe('1 Ko')
  })

  it('écrit les grandes tailles en Mo, avec une virgule', () => {
    // 2726297 octets ≈ 2,6 Mo (exemple du commentaire de la fonction)
    expect(formatSize(2726297)).toBe('2,6 Mo')
  })

  it('écrit 1 Mo pile sans virgule', () => {
    expect(formatSize(1024 * 1024)).toBe('1 Mo')
  })
})

// Outil : la date d'aujourd'hui + X jours, au format de l'API (ISO)
function inDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString()
}

// Tests unitaires de daysUntil : nombre de jours jusqu'à une date
describe('daysUntil', () => {
  it("renvoie 0 pour aujourd'hui", () => {
    expect(daysUntil(inDays(0))).toBe(0)
  })

  it('renvoie 1 pour demain', () => {
    expect(daysUntil(inDays(1))).toBe(1)
  })

  it('renvoie un nombre négatif pour une date passée', () => {
    expect(daysUntil(inDays(-2))).toBe(-2)
  })
})

// Tests unitaires de formatExpiry : la phrase affichée dans « Mes fichiers »
describe('formatExpiry', () => {
  it("écrit « Expire aujourd'hui »", () => {
    expect(formatExpiry(inDays(0))).toBe("Expire aujourd'hui")
  })

  it('écrit « Expire demain »', () => {
    expect(formatExpiry(inDays(1))).toBe('Expire demain')
  })

  it('écrit « Expire dans X jours »', () => {
    expect(formatExpiry(inDays(5))).toBe('Expire dans 5 jours')
  })
})
