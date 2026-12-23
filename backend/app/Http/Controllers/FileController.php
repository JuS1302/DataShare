<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use App\Models\File;
use App\Http\Requests\StoreFileRequest;
use Illuminate\Support\Str;
use App\Http\Resources\FileResource;

/**
 * Gestion des fichiers de l'utilisateur connecté (routes /api/files).
 */
class FileController extends Controller
{
    /**
     * Liste les fichiers de l'utilisateur connecté, du plus récent au plus ancien (GET /api/files).
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        // Seulement SES fichiers, jamais ceux des autres
        $files = $request->user()->files()->latest()->get();

        return FileResource::collection($files);
    }

    /**
     * Téléverse un fichier (POST /api/files).
     */
    public function store(StoreFileRequest $request): JsonResponse
    {
        // Le fichier envoyé
        $uploaded = $request->file('file');

        // 1. Le ranger sur le disque, sous un nom aléatoire, dans le dossier « files »
        $path = $uploaded->store('files');

        // 2. La durée choisie, ou 7 jours par défaut
        $days = (int) ($request->validated('expiration_days') ?? 7);

        // 3. Créer le document File, relié à l'utilisateur connecté
        $file = $request->user()->files()->create([
            'original_name' => $uploaded->getClientOriginalName(),
            'mime_type' => $uploaded->getMimeType(),
            'size' => $uploaded->getSize(),
            'storage_path' => $path,
            'token' => Str::random(32),
            'password' => $request->validated('password'),
            'expires_at' => now()->addDays($days),
        ]);

        return (new FileResource($file))
          ->response()
          ->setStatusCode(201);
    }

    /**
     * Supprime définitivement un de ses fichiers (DELETE /api/files/{id}).
     */
    public function destroy(Request $request, string $id): Response
    {
        $file = File::find($id);

        // 404 : le fichier n'existe pas (ou plus)
        abort_if($file === null, 404, 'Fichier introuvable.');

        // 403 : le fichier appartient à quelqu'un d'autre
        abort_if($file->user_id !== $request->user()->id, 403, 'Vous ne pouvez supprimer que vos propres fichiers.');

        // Le fichier sur le disque d'abord, puis ses informations dans MongoDB
        Storage::delete($file->storage_path);
        $file->delete();

        return response()->noContent();
    }
}
