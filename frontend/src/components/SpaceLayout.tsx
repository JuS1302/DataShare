/**
 * Mise en page de « Mon espace » (maquette Figma).
 * Ordinateur : menu fixe à gauche, en-tête avec « Ajouter des fichiers » et « Déconnexion ».
 * Mobile : en-tête avec le bouton menu (☰), l'initiale et le nom ; le menu s'ouvre par-dessus la page.
 */
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** Icône « log out » de la maquette (16 px). */
function LogOutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

/** Liens du menu, communs à l'ordinateur et au mobile. */
function MenuLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <NavLink
      to="/files"
      onClick={onNavigate}
      className="flex rounded-xl bg-[#ffffff66] px-4 py-2 leading-6 font-semibold text-[#803a00]"
    >
      Mes fichiers
    </NavLink>
  )
}

/** Menu + en-tête + contenu de la page (Outlet). */
export default function SpaceLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  // Menu mobile ouvert ou fermé
  const [menuOpen, setMenuOpen] = useState(false)

  /** Déconnecte l'utilisateur puis revient à l'accueil. */
  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen bg-[#fff7f7] md:bg-[#fff8f3]">
      {/* Ordinateur : menu fixe à gauche, sur le dégradé de la maquette */}
      <aside className="hidden w-[259px] shrink-0 flex-col border-r-2 border-[#62361a26] bg-linear-[154deg] from-ds-peach from-2% to-ds-coral to-98% md:flex">
        <Link to="/" className="flex h-[72px] items-center px-8 text-[32px] leading-10 font-bold text-white">
          DataShare
        </Link>
        <nav className="flex-1 p-6">
          <MenuLinks />
        </nav>
        <footer className="px-6 py-4 font-inter whitespace-nowrap text-[#f1e9e2]">
          Copyright DataShare<sup>©</sup> 2025
        </footer>
      </aside>

      {/* Mobile : menu par-dessus la page, avec un fond sombre derrière */}
      {menuOpen && (
        <div className="fixed inset-0 z-10 md:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-[#00000066]"
          />
          <aside className="relative flex h-full w-[295px] flex-col border-r-2 border-[#62361a26] bg-linear-[160deg] from-ds-peach from-2% to-ds-coral to-98% drop-shadow-[0_4px_16px_#00000040]">
            <div className="flex h-[72px] items-center gap-6 px-6 text-white">
              <button type="button" aria-label="Fermer le menu" onClick={() => setMenuOpen(false)}>
                {/* Icône ✕ de la maquette */}
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
              <Link to="/" className="text-[32px] leading-10 font-bold">
                DataShare
              </Link>
            </div>
            <nav className="flex flex-1 flex-col gap-4 p-6">
              <MenuLinks onNavigate={() => setMenuOpen(false)} />
              {/* Pas sur la maquette mobile : ajoutés pour pouvoir envoyer un fichier et se déconnecter */}
              <Link to="/upload" className="self-start rounded-lg bg-ds-dark px-3 py-2 leading-4 text-ds-light">
                Ajouter des fichiers
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 self-start rounded-lg bg-[#ffffff66] px-3 py-2 leading-4 text-[#803a00]"
              >
                <LogOutIcon />
                Déconnexion
              </button>
            </nav>
            <footer className="px-6 py-4 font-inter text-[#f1e9e2] [text-shadow:0_1px_2px_#00000040]">
              Copyright DataShare<sup>©</sup> 2025
            </footer>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Ordinateur : « Ajouter des fichiers » et « Déconnexion » */}
        <header className="hidden justify-end gap-2.5 border-b border-[#d8611c4a] bg-[#ffeee3] px-12 py-4 md:flex">
          <Link to="/upload" className="rounded-lg bg-ds-dark px-3 py-2 leading-4 text-ds-light hover:bg-black">
            Ajouter des fichiers
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-3 py-2 leading-4 text-ds-orange hover:bg-[#ff812d21]"
          >
            <LogOutIcon />
            Déconnexion
          </button>
        </header>

        {/* Mobile : bouton menu, initiale et nom */}
        <header className="flex items-center gap-2.5 border-b border-[#d8611c4a] bg-[#ffeee3] px-6 py-4 md:hidden">
          <button type="button" aria-label="Ouvrir le menu" onClick={() => setMenuOpen(true)} className="flex-1">
            {/* Icône ☰ de la maquette */}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          {user && (
            <div className="flex items-center gap-4">
              {/* Pas de photo dans la base : l'initiale du prénom à la place (avatar de la maquette) */}
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-linear-[160deg] from-ds-peach to-ds-coral font-semibold text-white"
              >
                {user.first_name.charAt(0).toUpperCase()}
              </span>
              <span className="leading-6 font-semibold text-black">
                {user.first_name} {user.last_name}
              </span>
            </div>
          )}
        </header>

        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
