/**
 * Contexte d'authentification : garde l'utilisateur connecté et son JWT,
 * et les rend disponibles dans toute l'application.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { isTokenExpired, login as apiLogin, type User } from '../services/auth'

const TOKEN_KEY = 'datashare_token'
const USER_KEY = 'datashare_user'

type AuthContextValue = {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Relit la session enregistrée dans le navigateur au démarrage.
 * Si le JWT est expiré (champ exp dépassé), la session est effacée.
 */
function readStoredSession(): { token: string | null; user: User | null } {
  const token = localStorage.getItem(TOKEN_KEY)
  const user = localStorage.getItem(USER_KEY)
  if (!token || !user || isTokenExpired(token)) {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    return { token: null, user: null }
  }
  return { token, user: JSON.parse(user) as User }
}

/** Fournit l'état de connexion à tous les composants enfants. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readStoredSession)

  /** Connecte l'utilisateur via l'API, puis enregistre le JWT et l'utilisateur dans le navigateur. */
  const login = useCallback(async (email: string, password: string) => {
    const { access_token, user } = await apiLogin(email, password)
    localStorage.setItem(TOKEN_KEY, access_token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    setSession({ token: access_token, user })
  }, [])

  /** Déconnecte : avec un JWT, il suffit d'oublier le token côté front. */
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setSession({ token: null, user: null })
  }, [])

  const value = useMemo(() => ({ ...session, login, logout }), [session, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/** Donne accès à l'état de connexion (à utiliser dans un composant sous AuthProvider). */
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth doit être utilisé dans AuthProvider')
  }
  return context
}
