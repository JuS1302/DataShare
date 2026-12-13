/**
 * Petit client HTTP pour appeler l'API Laravel (toutes les routes commencent par /api).
 */

/** Erreurs de validation renvoyées par l'API (422) : la liste des messages par champ. */
export type FieldErrors = Record<string, string[]>

/** Erreur renvoyée quand l'API répond avec un code d'erreur (4xx, 5xx). */
export class ApiError extends Error {
  status: number
  fieldErrors: FieldErrors

  /**
   * @param status code HTTP (401, 422…)
   * @param message message général renvoyé par l'API
   * @param fieldErrors erreurs de validation par champ (422)
   */
  constructor(status: number, message: string, fieldErrors: FieldErrors = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/**
 * Envoie une requête JSON en POST à l'API et renvoie la réponse décodée.
 * Lève une ApiError si l'API répond avec une erreur, ou si le serveur est injoignable.
 */
export async function postJson<T>(path: string, body: unknown, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(`/api${path}`, { method: 'POST', headers, body: JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'Impossible de joindre le serveur. Réessaie dans un instant.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(response.status, data.message ?? 'Une erreur est survenue.', data.errors ?? {})
  }
  return data as T
}
