/**
 * Page de téléchargement (US02), ouverte par le lien partagé : /download/:token.
 * Publique : pas besoin d'être connecté, c'est le token du lien qui donne l'accès.
 */
import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import TextField from '../components/TextField'
import { ApiError } from '../services/api'
import { downloadFile, getDownloadInfo, type DownloadInfo } from '../services/download'
import { iconFor } from '../utils/fileIcon'
import { daysUntil, formatSize } from '../utils/format'

/** Encadré coloré de la maquette (« Callout ») : info en bleu, alerte en orange, erreur en rouge. */
function Callout({ type, children }: { type: 'info' | 'warning' | 'error'; children: string }) {
  const styles = {
    info: 'border-[#b1c9f5] bg-[#e2ecff] text-[#2a3f72]',
    warning: 'border-[#e6cbb5] bg-[#fff5ed] text-[#aa642b]',
    error: 'border-[#e8a6a6] bg-[#ffe2e2] text-[#9c3333]',
  }
  return (
    <p role={type === 'error' ? 'alert' : undefined} className={`flex w-full items-center gap-2 rounded-lg border p-2 text-sm leading-4 ${styles[type]}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
        {type === 'info' && (
          <>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </>
        )}
        {type === 'warning' && (
          <>
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </>
        )}
        {type === 'error' && (
          <>
            <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </>
        )}
      </svg>
      {children}
    </p>
  )
}

/** Phrase de l'encadré d'expiration, comme sur la maquette. */
function expiryMessage(isoDate: string): string {
  const daysLeft = daysUntil(isoDate)
  if (daysLeft <= 0) return "Ce fichier expirera aujourd'hui."
  if (daysLeft === 1) return 'Ce fichier expirera demain.'
  return `Ce fichier expirera dans ${daysLeft} jours.`
}

/** Affiche les infos du fichier et le bouton « Télécharger » (avec le mot de passe si besoin). */
export default function DownloadPage() {
  // Le token est la fin de l'adresse : /download/<token>
  const { token = '' } = useParams()

  const [info, setInfo] = useState<DownloadInfo | null>(null)
  const [password, setPassword] = useState('')
  // Erreur du lien (inconnu ou expiré) : on n'affiche que le message
  const [linkError, setLinkError] = useState<string | null>(null)
  // Erreur du téléchargement (mot de passe faux…) : affichée sous le champ
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // À l'ouverture de la page : on demande les infos du fichier à l'API
  useEffect(() => {
    getDownloadInfo(token)
      .then((data) => setInfo(data))
      .catch((err) => setLinkError(err instanceof ApiError ? err.message : 'Impossible de joindre le serveur.'))
  }, [token])

  /** Envoie le mot de passe à l'API et enregistre le fichier reçu. */
  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!info) return
    setDownloadError(null)
    setLoading(true)
    try {
      await downloadFile(token, password, info.original_name)
    } catch (err) {
      setDownloadError(err instanceof ApiError ? err.message : 'Impossible de joindre le serveur.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Télécharger un fichier">
      {linkError && <Callout type="error">{linkError}</Callout>}

      {!info && !linkError && <p className="text-center">Chargement…</p>}

      {info && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            {/* Le fichier : icône, nom, taille */}
            <div className="flex items-center gap-4 p-2">
              <img src={iconFor(info)} alt="" width={24} height={24} className="shrink-0" />
              <div className="flex min-w-0 flex-col justify-center text-black">
                <p className="truncate font-inter leading-6">{info.original_name}</p>
                <p className="text-sm leading-4">{formatSize(info.size)}</p>
              </div>
            </div>

            {/* Bleu si plusieurs jours restants, orange si c'est demain ou aujourd'hui */}
            <Callout type={daysUntil(info.expires_at) <= 1 ? 'warning' : 'info'}>{expiryMessage(info.expires_at)}</Callout>

            {/* Le champ mot de passe n'apparaît que si le fichier est protégé */}
            {info.is_protected && (
              <TextField
                label="Mot de passe"
                type="password"
                placeholder="Saisissez le mot de passe..."
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={downloadError ?? undefined}
              />
            )}
            {!info.is_protected && downloadError && <Callout type="error">{downloadError}</Callout>}
          </div>

          {/* Grisé tant que le mot de passe d'un fichier protégé n'est pas saisi */}
          <button
            type="submit"
            disabled={loading || (info.is_protected && password === '')} 
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#cd5e1480] bg-[#ff812d21] p-3 leading-4 text-ds-brown hover:bg-[#ff812d40] disabled:border-[#b7a79c33] disabled:bg-[#b7a79c33] disabled:text-[#aea49b]"
          >
            {/* Icône « download cloud » de la maquette */}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="8 17 12 21 16 17" />
              <line x1="12" y1="12" x2="12" y2="21" />
              <path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29" />
            </svg>
            {loading ? 'Téléchargement…' : 'Télécharger'}
          </button>
        </form>
      )}
    </AuthCard>
  )
}
