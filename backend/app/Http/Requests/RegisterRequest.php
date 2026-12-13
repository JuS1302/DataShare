<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validation des données d'inscription (POST /api/auth/register).
 * Si une règle échoue, Laravel répond automatiquement 422 avec la liste des erreurs.
 */
class RegisterRequest extends FormRequest
{
    /**
     * Tout le monde peut créer un compte.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Règles de validation de chaque champ.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            // Email au bon format et pas déjà utilisé dans la collection users
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            // 8 caractères minimum, et identique au champ password_confirmation
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ];
    }
}
