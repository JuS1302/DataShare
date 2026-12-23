/**
 * Appels à l'API des fichiers (routes /api/files).
 */
import { ApiError } from './api'

/** Fichier renvoyé par l'API (même format que FileResource côté Laravel). */
export type SharedFile = {
  id: string
  original_name: string
  mime_type: string
  size: number
  created_at: string
  expires_at: string
  is_expired: boolean
  is_protected: boolean
  download_url: string
}

/** Envoie un fichier à l'API et renvoie ses informations, dont le lien de téléchargement. */
export async function uploadFile(
  token: string,
  file: File,
  expirationDays: number,
  password: string,
): Promise<SharedFile> {
  // FormData = le « form-data » de Postman : il peut transporter un fichier
  const form = new FormData()
  form.append('file', file)
  form.append('expiration_days', String(expirationDays))
  if (password) form.append('password', password) //

  const response = await fetch('/api/files', {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    body: form,
  })

  // Si l'API répond une erreur (401, 422…), on la transforme en ApiError pour l'afficher à l'écran
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(response.status, data.message ?? 'Une erreur est survenue.', data.errors ?? {})
  }
  return data as SharedFile
}

/** Récupère la liste des fichiers de l'utilisateur connecté (historique). */
export async function listFiles(token: string): Promise<SharedFile[]> {
  const response = await fetch('/api/files', {
    method: 'GET',
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
  })

  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(response.status, body.message ?? 'Une erreur est survenue.', {})
  }
  return body.data as SharedFile[]
}

/** Supprime un fichier de l'utilisateur connecté. */
export async function deleteFile(token: string, id: string): Promise<void> {
  const response = await fetch(`/api/files/${id}`, {
    method: 'DELETE',
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
  })

  // 204 = réussi, sans contenu : rien à lire
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new ApiError(response.status, data.message ?? 'Une erreur est survenue.', {})
  }
}
