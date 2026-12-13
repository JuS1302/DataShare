/**
 * Appels à l'API d'authentification et lecture du JWT.
 */
import { postJson } from './api'

/** Utilisateur renvoyé par l'API (schéma « User » du contrat OpenAPI). */
export type User = {
  id: string
  first_name: string
  last_name: string
  email: string
  created_at: string
}

/** Données envoyées à l'inscription. */
export type RegisterData = {
  first_name: string
  last_name: string
  email: string
  password: string
  password_confirmation: string
}

/** Réponse de la connexion : le JWT et l'utilisateur. */
export type LoginResponse = {
  access_token: string
  token_type: string
  user: User
}

/** Crée un compte (POST /api/auth/register). */
export function register(data: RegisterData): Promise<User> {
  return postJson<User>('/auth/register', data)
}

/** Se connecte (POST /api/auth/login) et récupère le JWT. */
export function login(email: string, password: string): Promise<LoginResponse> {
  return postJson<LoginResponse>('/auth/login', { email, password })
}

/**
 * Lit la date d'expiration du JWT (champ « exp » du payload), en millisecondes.
 * Le payload est la 2ᵉ partie du token, encodée en base64url : on le décode, sans vérifier la signature
 * (c'est le rôle de l'API). Renvoie null si le token est illisible.
 */
export function getTokenExpiration(token: string): number | null {
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const { exp } = JSON.parse(json) as { exp?: number }
    return typeof exp === 'number' ? exp * 1000 : null
  } catch {
    return null
  }
}

/** Vrai si le JWT est expiré (ou illisible). */
export function isTokenExpired(token: string): boolean {
  const expiration = getTokenExpiration(token)
  return expiration === null || expiration <= Date.now()
}
