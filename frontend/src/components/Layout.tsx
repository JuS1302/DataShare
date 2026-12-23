/**
 * Mise en page commune à tous les écrans (maquette Figma) :
 * fond en dégradé, en-tête avec le logo et « Se connecter » ou « Mon espace », pied de page.
 */
import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** En-tête + contenu de la page (Outlet) + pied de page. */
export default function Layout() {
  const { user } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-linear-[175deg] from-ds-peach from-2% to-ds-coral to-98%">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-end gap-2.5 p-4">
        <Link to="/" className="flex-1 text-[32px] leading-10 font-bold text-black">
          DataShare
        </Link>
        {user ? (
          // Bouton « Mon espace » de la maquette : mène à la liste de mes fichiers
          <Link to="/files" className="rounded-lg bg-ds-dark p-3 leading-4 text-ds-light hover:bg-black">
            Mon espace
          </Link>
        ) : (
          <Link to="/login" className="rounded-lg bg-ds-dark p-3 leading-4 text-ds-light hover:bg-black">
            Se connecter
          </Link>
        )}
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <Outlet />
      </main>

      <footer className="mx-auto w-full max-w-7xl p-4 font-inter text-white">
        Copyright DataShare<sup>©</sup> 2025
      </footer>
    </div>
  )
}
