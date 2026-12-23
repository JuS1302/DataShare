import { describe, expect, it } from 'vitest'
import { formatSize } from './format'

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
