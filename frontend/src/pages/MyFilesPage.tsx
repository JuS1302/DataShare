/**
 * Page « Mes fichiers » (US05) : la liste des fichiers envoyés, avec leur statut.
 */
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/api";
import { deleteFile, listFiles, type SharedFile } from "../services/files";
import FileRow from "../components/FileRow";

// Les 3 onglets de la maquette
type Tab = "tous" | "actifs" | "expires";

// Les 3 onglets de la maquette
const TABS: { value: Tab; label: string }[] = [
  { value: "tous", label: "Tous" },
  { value: "actifs", label: "Actifs" },
  { value: "expires", label: "Expiré" },
];

/** Charge les fichiers de l'utilisateur connecté et les affiche. */
export default function MyFilesPage() {
  const { token } = useAuth();
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Onglet choisi : « Tous » par défaut, comme sur la maquette
  const [activeTab, setActiveTab] = useState<Tab>("tous");

  // Les fichiers à afficher selon l'onglet choisi
  const visibleFiles = files.filter((file) => {
    if (activeTab === "actifs") return !file.is_expired;
    if (activeTab === "expires") return file.is_expired;
    return true; // « Tous » : on garde tout
  });

  // Au chargement de la page : on demande la liste à l'API
  useEffect(() => {
    if (!token) return;
    listFiles(token)
      .then((list) => setFiles(list))
      .catch((err) =>
        setError(
          err instanceof ApiError
            ? err.message
            : "Impossible de joindre le serveur.",
        ),
      )
      .finally(() => setLoading(false));
  }, [token]);

  /** Demande confirmation, supprime le fichier dans l'API, puis le retire de la liste. */
  async function handleDelete(file: SharedFile) {
    if (!token) return;

    // 1. Confirmation obligatoire (US06)
    if (!window.confirm(`Supprimer « ${file.original_name} » ? C'est définitif.`))
      return;

    try {
      // 2. On demande à l'API de supprimer
      await deleteFile(token, file.id);

      // 3. On garde tous les fichiers SAUF celui qu'on vient de supprimer
      setFiles(files.filter((f) => f.id !== file.id));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de joindre le serveur.",
      );
    }
  }

  // Page réservée aux utilisateurs connectés
  if (!token) return <Navigate to="/login" replace />;

  return (
    <section className="flex w-full flex-col gap-6">
      <h1 className="text-[28px] leading-10 font-bold text-black">
        Mes fichiers
      </h1>

      {/* Onglets de la maquette. Pour l'instant « Tous » est toujours actif : le filtre sera codé à l'étape suivante */}
      <div className="flex w-full overflow-hidden rounded-3xl border border-[#d7630b33] bg-[#ffc19129] md:w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setActiveTab(tab.value)}
            className={
              tab.value === activeTab
                ? "flex-1 bg-linear-[171deg] from-ds-peach to-ds-coral px-4 py-2 leading-4 text-white md:flex-none md:bg-none md:bg-[#e77a6e]"
                : "flex-1 px-4 py-2 leading-4 text-black md:flex-none"
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && <p>Chargement…</p>}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-ds-error">
          {error}
        </p>
      )}
      {!loading && !error && files.length === 0 && (
        <p>Aucun fichier pour l'instant.</p>
      )}

      <ul className="flex flex-col gap-4">
        {visibleFiles.map((file) => (
          <FileRow key={file.id} file={file} onDelete={() => handleDelete(file)} />
        ))}
      </ul>
    </section>
  );
}
