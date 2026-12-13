<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use MongoDB\Laravel\Auth\User as Authenticatable;
use MongoDB\Laravel\Relations\HasMany;
use PHPOpenSourceSaver\JWTAuth\Contracts\JWTSubject;

/**
 * Utilisateur de DataShare, stocké dans la collection MongoDB « users ».
 * Il peut recevoir un JWT (interface JWTSubject).
 */
#[Fillable(['first_name', 'last_name', 'email', 'password'])]
#[Hidden(['password'])]
class User extends Authenticatable implements JWTSubject
{
    /** @use HasFactory<UserFactory> */
    use HasFactory;

    /**
     * Conversions automatiques des champs.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            // Le mot de passe est hashé automatiquement à l'enregistrement
            'password' => 'hashed',
        ];
    }

    /**
     * Les fichiers envoyés par cet utilisateur.
     */
    public function files(): HasMany
    {
        return $this->hasMany(File::class);
    }

    /**
     * Identifiant mis dans le JWT (champ « sub » du payload) : l'_id MongoDB de l'utilisateur.
     */
    public function getJWTIdentifier(): mixed
    {
        return $this->getKey();
    }

    /**
     * Informations supplémentaires à ajouter dans le payload du JWT (aucune pour l'instant).
     *
     * @return array<string, mixed>
     */
    public function getJWTCustomClaims(): array
    {
        return [];
    }
}
