/**
 * Une ligne de la liste « Mes fichiers », à l'identique de la maquette Figma :
 * icône du type de fichier, nom, expiration, cadenas si protégé, boutons « Supprimer » et « Accéder ».
 * Sur mobile, les deux boutons sont rangés dans un petit menu (⋮).
 */
import { useState } from 'react'
import type { SharedFile } from '../services/files'
import { formatDate, formatExpiry, formatSize } from '../utils/format'
import fileIcon from '../assets/icons/file.svg'
import fileImageIcon from '../assets/icons/file-image.svg'
import fileMusicIcon from '../assets/icons/file-music.svg'
import fileVideoIcon from '../assets/icons/file-video.svg'

/** Choisit l'icône de la maquette selon le type du fichier (image, audio, vidéo, autre). */
function iconFor(file: SharedFile): string {
  // Le type envoyé par le navigateur est parfois générique (« application/octet-stream ») :
  // on regarde alors aussi l'extension du nom
  const extension = file.original_name.split('.').pop()?.toLowerCase() ?? ''
  if (file.mime_type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extension)) return fileImageIcon
  if (file.mime_type.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(extension)) return fileMusicIcon
  if (file.mime_type.startsWith('video/') || ['mp4', 'mov', 'avi', 'webm'].includes(extension)) return fileVideoIcon
  return fileIcon
}

/** Icône cadenas (fichier protégé par mot de passe). */
function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Protégé par mot de passe" className="shrink-0">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}

/** Icône corbeille du bouton « Supprimer ». */
function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  )
}

/** Icône flèche du bouton « Accéder ». */
function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  )
}

// Style des boutons secondaires de la maquette (bordure orange, texte orange)
const secondaryButton =
  'flex items-center justify-center gap-2 rounded-lg border border-[#ffa569] px-3 py-2 leading-4 whitespace-nowrap text-ds-orange hover:bg-[#ff812d21]'

type FileRowProps = {
  file: SharedFile
  /** Appelée au clic sur « Supprimer » (branchée à l'étape Supprimer). */
  onDelete?: () => void
}

/** Affiche un fichier de l'historique. */
export default function FileRow({ file, onDelete }: FileRowProps) {
  // Menu ⋮ ouvert ou fermé (mobile)
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <li className="flex items-center gap-4 rounded-lg border border-[#d7630b33] bg-[#ffc1910d] px-4 py-2">
      <img src={iconFor(file)} alt="" width={24} height={24} className="shrink-0" />

      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <p className="truncate leading-6 font-semibold text-black">{file.original_name}</p>
        <p className="text-sm leading-4">
          {file.is_expired ? (
            <span className="text-[#c62020]">Expiré</span>
          ) : (
            <span className="text-black">{formatExpiry(file.expires_at)}</span>
          )}
          {/* Ajout par rapport à la maquette (décision notée dans Notion) : taille et date d'envoi */}
          <span className="hidden text-[#00000080] md:inline">
            {' '}
            · {formatSize(file.size)} · envoyé le {formatDate(file.created_at)}
          </span>
        </p>
      </div>

      {file.is_expired ? (
        <>
          {/* Ordinateur : message à la place des boutons ; mobile : seulement le cadenas */}
          <p className="hidden text-sm leading-4 whitespace-nowrap text-[#00000080] md:block">
            Ce fichier a expiré, il n'est plus téléchargeable
          </p>
          {file.is_protected && (
            <span className="md:hidden">
              <LockIcon />
            </span>
          )}
        </>
      ) : (
        <div className="flex shrink-0 items-center gap-3 md:gap-2">
          {file.is_protected && <LockIcon />}

          {/* Ordinateur : les deux boutons */}
          <button type="button" onClick={onDelete} className={`${secondaryButton} hidden md:flex`}>
            <TrashIcon />
            Supprimer
          </button>
          <a href={file.download_url} className={`${secondaryButton} hidden md:flex`}>
            Accéder
            <ArrowIcon />
          </a>

          {/* Mobile : bouton ⋮ qui ouvre un petit menu avec les deux actions */}
          <div className="relative md:hidden">
            <button
              type="button"
              aria-label="Actions"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex rounded-lg border border-[#ffa569] p-2 text-ds-orange"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="1" />
                <circle cx="12" cy="5" r="1" />
                <circle cx="12" cy="19" r="1" />
              </svg>
            </button>
            {menuOpen && (
              <div className="absolute top-full right-0 z-10 mt-2 flex flex-col gap-2 rounded-lg border border-[#d7630b33] bg-white p-2 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onDelete?.()
                  }}
                  className={secondaryButton}
                >
                  <TrashIcon />
                  Supprimer
                </button>
                <a href={file.download_url} className={secondaryButton}>
                  Accéder
                  <ArrowIcon />
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </li>
  )
}
