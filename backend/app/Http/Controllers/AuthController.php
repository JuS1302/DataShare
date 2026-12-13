<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;

/**
 * Inscription et connexion des utilisateurs (routes /api/auth/...).
 */
class AuthController extends Controller
{
    /**
     * Crée un compte (POST /api/auth/register).
     * Les données sont déjà validées par RegisterRequest ; le mot de passe est hashé par le modèle User.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create($request->validated());

        return (new UserResource($user))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Connecte un utilisateur et renvoie un JWT (POST /api/auth/login).
     * La date d'expiration n'est pas renvoyée à part : elle est dans le token (champ exp).
     */
    public function login(LoginRequest $request): JsonResponse
    {
        // attempt() vérifie l'email et le mot de passe ; il renvoie un JWT, ou false si c'est faux
        $token = auth('api')->attempt($request->validated());

        if (! $token) {
            return response()->json(['message' => 'Identifiants invalides.'], 401);
        }

        return response()->json([
            'access_token' => $token,
            'token_type' => 'bearer',
            'user' => new UserResource(auth('api')->user()),
        ]);
    }
}
