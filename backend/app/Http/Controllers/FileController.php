<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use App\Http\Requests\StoreFileRequest;
use Illuminate\Support\Str;
use App\Http\Resources\FileResource;

/**
 * Gestion des fichiers de l'utilisateur connecté (routes /api/files).
 */
class FileController extends Controller
{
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
}
