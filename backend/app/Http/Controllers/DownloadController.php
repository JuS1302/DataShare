<?php

namespace App\Http\Controllers;

use App\Models\File;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Téléchargement public d'un fichier via son lien (routes /api/download/{token}).
 * Pas besoin d'être connecté : c'est le token secret du lien qui donne l'accès.
 */
class DownloadController extends Controller
{
    /**
     * Infos du fichier avant téléchargement (GET /api/download/{token}).
     */
    public function show(string $token): JsonResponse
    {
        $file = $this->findAvailableFile($token);

        // Seulement les infos utiles : jamais le chemin sur le disque ni le mot de passe
        return response()->json([
            'original_name' => $file->original_name,
            'mime_type' => $file->mime_type,
            'size' => $file->size,
            'expires_at' => $file->expires_at->toIso8601String(),
            'is_protected' => $file->password !== null,
        ]);
    }

    /**
     * Télécharge le fichier, avec le mot de passe s'il est protégé (POST /api/download/{token}).
     */
    public function download(Request $request, string $token): StreamedResponse
    {
        // Le mot de passe doit être du texte : sinon 422 (et pas une erreur 500)
        $request->validate(['password' => ['nullable', 'string']]);

        $file = $this->findAvailableFile($token);

        // Fichier protégé : on compare le mot de passe tapé avec celui enregistré (hashé)
        if ($file->password !== null) {
            $typedPassword = (string) $request->input('password', '');
            abort_if(! Hash::check($typedPassword, $file->password), 403, 'Mot de passe incorrect.');
        }

        // Envoie le fichier, avec son nom d'origine
        return Storage::download($file->storage_path, $file->original_name); 
    }

    /**
     * Cherche le fichier du lien : 404 si le lien est inconnu ou expiré.
     */
    private function findAvailableFile(string $token): File
    {
        $file = File::where('token', $token)->first();

        abort_if($file === null, 404, 'Fichier introuvable.');
        abort_if($file->is_expired, 404, "Ce fichier n'est plus disponible en téléchargement car il a expiré.");

        return $file;
    }
}
