<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validation des données de connexion (POST /api/auth/login).
 */
class LoginRequest extends FormRequest
{
    /**
     * Tout le monde peut tenter de se connecter.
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
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ];
    }
}
