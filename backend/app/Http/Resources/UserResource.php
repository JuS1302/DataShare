<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Format JSON d'un utilisateur renvoyé par l'API (schéma « User » du contrat OpenAPI).
 * On choisit exactement les champs envoyés : jamais le mot de passe.
 */
class UserResource extends JsonResource
{
    /**
     * Aucune enveloppe « data » autour de l'objet, pour coller au contrat.
     *
     * @var string|null
     */
    public static $wrap = null;

    /**
     * Transforme l'utilisateur en tableau JSON.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->getKey(),
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'email' => $this->email,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
