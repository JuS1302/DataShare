/**
 * Icône de la maquette selon le type de fichier (image, audio, vidéo, autre).
 */
import fileIcon from '../assets/icons/file.svg'
import fileImageIcon from '../assets/icons/file-image.svg'
import fileMusicIcon from '../assets/icons/file-music.svg'
import fileVideoIcon from '../assets/icons/file-video.svg'

/** Choisit l'icône de la maquette selon le type du fichier (image, audio, vidéo, autre). */
export function iconFor(file: { original_name: string; mime_type: string }): string {
  // Le type envoyé par le navigateur est parfois générique (« application/octet-stream ») :
  // on regarde alors aussi l'extension du nom
  const extension = file.original_name.split('.').pop()?.toLowerCase() ?? ''
  if (file.mime_type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extension)) return fileImageIcon
  if (file.mime_type.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(extension)) return fileMusicIcon
  if (file.mime_type.startsWith('video/') || ['mp4', 'mov', 'avi', 'webm'].includes(extension)) return fileVideoIcon
  return fileIcon
}
