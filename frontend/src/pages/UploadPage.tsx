/**
 * Page « Ajouter un fichier » (US01) : choisir un fichier, l'envoyer, obtenir le lien.
 */
import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/api";
import { uploadFile, type SharedFile } from "../services/files";
import TextField from "../components/TextField";

/** Taille maximale d'un fichier : 1 Go, en octets (US01). */
const MAX_SIZE = 1024 * 1024 * 1024;

/** Écrit une taille de façon lisible : 2726297 octets → « 2,6 Mo ». */
function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}

/** Formulaire d'envoi, puis affichage du lien de téléchargement. */
export default function UploadPage() {
  const { token } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [expirationDays, setExpirationDays] = useState(7);
  const [result, setResult] = useState<SharedFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Page réservée aux utilisateurs connectés
  if (!token) return <Navigate to="/login" replace />;

  /** Envoie le fichier choisi à l'API, puis garde la réponse pour afficher le lien. */
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token || !file) return;

    // Fichier trop gros : on prévient tout de suite, sans appeler l'API
    if (file.size > MAX_SIZE) {
      // trous 1 et 2
      setError("La taille des fichiers est limitée à 1 Go"); // trou 3
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const uploaded = await uploadFile(token, file, expirationDays, password);
      setResult(uploaded);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de joindre le serveur.",
      );
    } finally {
      setLoading(false);
    }
  }
  /** Copie le lien de téléchargement dans le presse-papiers. */
  async function handleCopy() {
    if (!result) return;
    await navigator.clipboard.writeText(result.download_url);
    setCopied(true);
  }

  return (
    <AuthCard
      title="Ajouter un fichier"
      className={result ? "max-w-[544px] sm:px-8" : "max-w-[412px] sm:px-8"}
    >
      {result ? (
        <div className="flex flex-col gap-4">
          <p>
            Félicitations, ton fichier « {result.original_name} » est en ligne !
          </p>
          <a
            href={result.download_url}
            className="break-all text-ds-orange underline"
          >
            {result.download_url}
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="self-center rounded-lg border border-[#ffa569] px-3 py-2 leading-4 text-ds-orange hover:bg-[#ff812d21]"
          >
            {copied ? "Lien copié !" : "Copier le lien"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-ds-error">
              {error}
            </p>
          )}
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1 p-2">
              {file ? (
                <>
                  <p className="truncate font-inter">{file.name}</p>
                  <p className="text-sm">{formatSize(file.size)}</p>
                </>
              ) : (
                <p className="text-[#757575]">Aucun fichier choisi</p>
              )}
            </div>
            <label className="relative cursor-pointer rounded-lg border border-[#ffa569] px-3 py-2 leading-4 text-ds-orange focus-within:outline-2 focus-within:outline-ds-orange hover:bg-[#ff812d21]">
              {file ? "Changer" : "Choisir un fichier"}
              <input
                type="file"
                className="sr-only"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <TextField
            label="Mot de passe"
            type="password"
            autoComplete="new-password"
            placeholder="Optionnel"
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <label className="flex flex-col gap-2 text-[#1e1e1e]">
            Expiration
            <div className="relative">
              <select
                value={expirationDays}
                onChange={(event) =>
                  setExpirationDays(Number(event.target.value))
                }
                className="w-full appearance-none rounded-lg border border-ds-input bg-white py-3 pr-10 pl-4 leading-4 focus:outline-2 focus:outline-ds-orange"
              >
                {[7, 6, 5, 4, 3, 2, 1].map((days) => (
                  <option key={days} value={days}>
                    {days === 1 ? "Une journée" : `${days} jours`}
                  </option>
                ))}
              </select>
              {/* Chevron de la maquette, à la place de la flèche du navigateur */}
              <svg
                className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </label>
          <button
            type="submit"
            disabled={!file || loading}
            className="flex items-center gap-2 self-center rounded-lg border border-[#cd5e1480] bg-[#ff812d21] p-3 leading-4 text-ds-brown hover:bg-[#ff812d40] disabled:opacity-60"
          >
            {/* Icône « upload cloud » de la maquette */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="16 16 12 12 8 16" />
              <line x1="12" y1="12" x2="12" y2="21" />
              <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
            </svg>
            {loading ? "Envoi…" : "Téléverser"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
