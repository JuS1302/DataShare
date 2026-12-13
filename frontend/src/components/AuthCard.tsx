/**
 * Carte blanche centrée de la maquette (connexion, inscription) : titre + contenu.
 */
import type { ReactNode } from 'react'

/** Affiche une carte avec un titre et son contenu (formulaire). */
export default function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex w-full max-w-[640px] flex-col gap-6 rounded-2xl bg-white p-6 shadow-[0_0_12px_0_#00000040]">
      <h1 className="text-center text-[28px] leading-10 font-bold text-black">{title}</h1>
      {children}
    </section>
  )
}
