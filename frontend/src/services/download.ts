/**
 * Appels à l'API du téléchargement (routes publiques /api/download/{token}) : pas besoin d'être connecté.
 */
import { ApiError } from './api'

/** Infos d'un fichier avant téléchargement (même format que DownloadController::show). */
export type DownloadInfo = {
  original_name: string
  mime_type: string
  size: number
  expires_at: string
  is_protected: boolean
}

/** Récupère les infos du fichier qui se cache derrière le token du lien. */
export async function getDownloadInfo(token: string): Promise<DownloadInfo> {
  const response = await fetch(`/api/download/${token}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  })

  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    // 404 : lien inconnu ou expiré, avec le message de l'API
    throw new ApiError(response.status, body.message ?? 'Une erreur est survenue.', {})
  }
  return body as DownloadInfo
}

/** Télécharge le fichier (avec son mot de passe s'il est protégé) et l'enregistre sur l'ordinateur. */
export async function downloadFile(token: string, password: string, fileName: string): Promise<void> {
  const response = await fetch(`/api/download/${token}`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  })

  if (!response.ok) {
    // 403 : mot de passe absent ou faux ; 404 : lien inconnu ou expiré
    const body = await response.json().catch(() => ({}))
    throw new ApiError(response.status, body.message ?? 'Une erreur est survenue.', {})
  }

  // Le contenu du fichier, reçu en entier
  const content = await response.blob() 

  // Astuce du navigateur pour enregistrer un fichier : un lien invisible qu'on « clique »
  const url = URL.createObjectURL(content)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
