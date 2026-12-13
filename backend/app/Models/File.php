<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Casts\Attribute;
use MongoDB\Laravel\Eloquent\Model;
use MongoDB\Laravel\Relations\BelongsTo;

/**
 * Fichier envoyé par un utilisateur, stocké dans la collection MongoDB « files ».
 * Le fichier lui-même est sur le disque (storage_path) ; ce document contient ses métadonnées.
 */
#[Fillable([
    'user_id',
    'original_name',
    'mime_type',
    'size',
    'storage_path',
    'token',
    'password',
    'expires_at',
])]
#[Hidden(['storage_path', 'password'])]
class File extends Model
{
    /**
     * Champ calculé ajouté automatiquement au JSON renvoyé par l'API.
     *
     * @var list<string>
     */
    protected $appends = ['is_expired'];

    /**
     * Conversions automatiques des champs.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
            'expires_at' => 'datetime',
            // Le mot de passe optionnel du fichier est hashé à l'enregistrement
            'password' => 'hashed',
        ];
    }

    /**
     * Le propriétaire du fichier.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Statut calculé (jamais stocké) : vrai si la date d'expiration est dépassée.
     */
    protected function isExpired(): Attribute
    {
        return Attribute::get(fn (): bool => $this->expires_at !== null && $this->expires_at->isPast());
    }
}
