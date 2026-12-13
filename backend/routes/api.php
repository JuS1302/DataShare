<?php

use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

/*
| Routes de l'API REST de DataShare.
| Laravel ajoute automatiquement le préfixe /api devant chaque route de ce fichier.
*/

// Authentification (publique : pas besoin de JWT)
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);
