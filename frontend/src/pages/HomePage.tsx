/**
 * Page d'accueil de la maquette : « Tu veux partager un fichier ? ».
 * Le bouton d'upload mène à la page d'envoi, ou à la connexion si on n'est pas connecté.
 */
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** Accueil : message + bouton rond d'upload. */
export default function HomePage() {
  const { user } = useAuth()

  return (
    <div className="flex flex-col items-center gap-6 px-6 text-center">
      <p className="text-[30px] leading-10 font-light text-black">Tu veux partager un fichier ?</p>
      <div className="rounded-full bg-[#2f190d26] p-6">
        <Link
          to={user ? '/upload' : '/login'}
          aria-label="Téléverser un fichier"
          className="flex rounded-full bg-[#100218] p-6 text-white"
        >
          {/* Icône « upload cloud » (style Feather), 48 × 48 comme sur la maquette */}
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="16 16 12 12 8 16" />
            <line x1="12" y1="12" x2="12" y2="21" />
            <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
            <polyline points="16 16 12 12 8 16" />
          </svg>
        </Link>
      </div>
    </div>
  )
}
