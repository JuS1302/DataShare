/**
 * Carte blanche centrée de la maquette (connexion, inscription, upload) : titre + contenu.
 */
import type { ReactNode } from 'react'

/** Affiche une carte avec un titre et son contenu ; className règle la largeur. */
export default function AuthCard({
  title,
  children,
  className = 'max-w-[640px]',
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`flex w-full flex-col gap-6 rounded-2xl bg-white p-6 shadow-[0_0_12px_0_#00000040] ${className}`}>
      <h1 className="text-center text-[28px] leading-10 font-bold text-black">{title}</h1>
      {children}
    </section>
  )
}
