<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * Fabrique de faux utilisateurs, pour les tests et le développement.
 *
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * Mot de passe hashé une seule fois, puis réutilisé (le hash est lent).
     */
    protected static ?string $password;

    /**
     * Valeurs par défaut d'un faux utilisateur.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'email' => fake()->unique()->safeEmail(),
            'password' => static::$password ??= Hash::make('password'),
        ];
    }
}
