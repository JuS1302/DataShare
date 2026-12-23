<?php

use App\Http\Controllers\AuthController;
use App\Http\Resources\UserResource;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\FileController;

/*
| Routes de l'API REST de DataShare.
| Laravel ajoute automatiquement le préfixe /api devant chaque route de ce fichier.
*/

// Authentification (publique : pas besoin de JWT)
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);

// Routes protégées : il faut un JWT valide (en-tête Authorization: Bearer <token>), sinon 401
Route::middleware('auth:api')->group(function () {
    // Renvoie l'utilisateur connecté (sert à vérifier que le JWT fonctionne)
    Route::get('/me', fn () => new UserResource(auth('api')->user()));
    // Les fichiers de l'utilisateur connecté : liste, envoi, suppression
    Route::get('/files', [FileController::class, 'index']);
    Route::post('/files', [FileController::class, 'store']);
    Route::delete('/files/{id}', [FileController::class, 'destroy']);
});
