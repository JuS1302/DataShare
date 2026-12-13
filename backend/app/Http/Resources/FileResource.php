<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Format JSON d'un fichier renvoyé par l'API (schémas UploadedFile et FileSummary du contrat).
 * On choisit exactement les champs envoyés : jamais le chemin sur le disque ni le mot de passe.
 */
class FileResource extends JsonResource
{
    /**
     * Pas d'enveloppe « data » autour de l'objet, pour coller au contrat.
     *
     * @var string|null
     */
    public static $wrap = null;

    /**
     * Transforme le fichier en tableau JSON.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->getKey(),
            'original_name' => $this->original_name,
            'mime_type' => $this->mime_type,
            'size' => $this->size,
            'created_at' => $this->created_at?->toIso8601String(),
            'expires_at' => $this->expires_at?->toIso8601String(),
            'is_expired' => $this->is_expired,
            // Vrai si un mot de passe protège le fichier (on n'envoie jamais le mot de passe lui-même)
            'is_protected' => $this->password !== null,
            // Lien vers la page de téléchargement du front
            'download_url' => 'http://localhost:5173/download/' . $this->token,
        ];
    }
}
