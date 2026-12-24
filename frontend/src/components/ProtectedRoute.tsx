/**
 * Protège les routes réservées aux utilisateurs connectés.
 * Placé autour de ces routes dans App.tsx : la vérification n'est écrite qu'ici.
 */
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** Pas connectée → page de connexion ; connectée → la page demandée. */
export default function ProtectedRoute() {
  const { token } = useAuth()

  if (!token) return <Navigate to="/login" replace />

  return <Outlet />
}
