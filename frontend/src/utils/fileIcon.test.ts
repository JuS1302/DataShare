import { describe, expect, it } from 'vitest'
import { iconFor } from './fileIcon'
import fileIcon from '../assets/icons/file.svg'
import fileImageIcon from '../assets/icons/file-image.svg'
import fileMusicIcon from '../assets/icons/file-music.svg'

// Tests unitaires de iconFor : l'icône de la maquette selon le type du fichier
describe('iconFor', () => {
  it('reconnaît une image par son type MIME', () => {
    expect(iconFor({ original_name: 'capture.png', mime_type: 'image/png' })).toBe(fileImageIcon)
  })

  // Non-régression : le bug du .jpg affiché avec l'icône par défaut
  it('reconnaît une image par son extension si le type est générique', () => {
    expect(iconFor({ original_name: 'photo.jpg', mime_type: 'application/octet-stream' })).toBe(fileImageIcon)
  })

  it('reconnaît un fichier audio', () => {
    expect(iconFor({ original_name: 'chanson.mp3', mime_type: 'audio/mpeg' })).toBe(fileMusicIcon)
  })

  it("met l'icône par défaut pour les autres fichiers", () => {
    expect(iconFor({ original_name: 'rapport.pdf', mime_type: 'application/pdf' })).toBe(fileIcon)
  })
})
