<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validation de l'upload d'un fichier (POST /api/files).
 * Si une règle échoue, Laravel répond automatiquement 422 avec la liste des erreurs.
 */
class StoreFileRequest extends FormRequest
{
    /**
     * Seuls les utilisateurs connectés arrivent ici (route protégée) : on autorise.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Règles de validation de l'upload (US01).
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            // Le fichier : obligatoire, 1 Go maximum (la taille s'écrit en kilo-octets)
            'file' => ['required', 'file', 'max:1048576', function ($attribute, $value, $fail) {
                // Extensions interdites pour des raisons de sécurité
                $forbidden = ['exe', 'bat', 'cmd', 'sh', 'msi', 'com', 'scr', 'js', 'vbs', 'ps1'];
                if (in_array(strtolower($value->getClientOriginalExtension()), $forbidden)) {
                    $fail('Ce type de fichier est interdit.');
                }
            }],
            // Durée de conservation : facultative, nombre entier entre 1 et 7 jours
            'expiration_days' => ['nullable', 'integer', 'min:1', 'max:7'],
            // Mot de passe : facultatif ; s'il est donné, au moins 6 caractères
            'password' => ['nullable', 'string', 'min:6'],
        ];
    }
}
