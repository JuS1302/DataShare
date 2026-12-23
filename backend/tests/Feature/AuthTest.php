<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Tests de l'authentification : inscription (US03), connexion (US04), route /api/me.
 */
class AuthTest extends TestCase
{
    /**
     * Données d'inscription valides (outil pour les tests).
     *
     * @return array<string, string>
     */
    private function validRegistration(): array
    {
        return [
            'first_name' => 'Julie',
            'last_name' => 'Simon',
            'email' => 'julie@example.com',
            'password' => 'motdepasse123',
            'password_confirmation' => 'motdepasse123',
        ];
    }

    // ---------- US03 : inscription ----------

    /**
     * Une inscription valide crée le compte (201), avec un mot de passe hashé.
     */
    public function test_inscription_valide(): void
    {
        $response = $this->postJson('/api/auth/register', $this->validRegistration());

        $response->assertStatus(201);
        $response->assertJson(['first_name' => 'Julie', 'email' => 'julie@example.com']);
        $response->assertJsonMissingPath('password');

        $user = User::where('email', 'julie@example.com')->first();
        $this->assertNotNull($user);
        $this->assertNotSame('motdepasse123', $user->password); // hashé, pas en clair
        $this->assertTrue(Hash::check('motdepasse123', $user->password));
    }

    /**
     * Un email déjà utilisé est refusé (422).
     */
    public function test_inscription_avec_un_email_deja_pris(): void
    {
        User::factory()->create(['email' => 'julie@example.com']);

        $response = $this->postJson('/api/auth/register', $this->validRegistration());

        $response->assertStatus(422);
        $response->assertJsonValidationErrors('email');
    }

    /**
     * Données invalides : champs manquants, email mal écrit, mot de passe trop court ou non confirmé (422).
     */
    public function test_inscription_avec_des_donnees_invalides(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'email' => 'pas-un-email',
            'password' => 'court',
            'password_confirmation' => 'different',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['first_name', 'last_name', 'email', 'password']);
        $this->assertSame(0, User::count());
    }

    // ---------- US04 : connexion ----------

    /**
     * Les bons identifiants renvoient un JWT (200).
     */
    public function test_connexion_valide_renvoie_un_jwt(): void
    {
        User::factory()->create(['email' => 'julie@example.com', 'password' => 'motdepasse123']);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'julie@example.com',
            'password' => 'motdepasse123',
        ]);

        $response->assertStatus(200);
        $response->assertJsonStructure(['access_token', 'token_type', 'user' => ['id', 'email']]);
        $response->assertJson(['token_type' => 'bearer']);
        // Un JWT = 3 parties séparées par des points
        $this->assertCount(3, explode('.', $response->json('access_token')));
    }

    /**
     * Un mauvais mot de passe renvoie 401.
     */
    public function test_connexion_avec_un_mauvais_mot_de_passe(): void
    {
        User::factory()->create(['email' => 'julie@example.com', 'password' => 'motdepasse123']);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'julie@example.com',
            'password' => 'faux',
        ]);

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Identifiants invalides.']);
    }

    /**
     * Sans email ni mot de passe : erreur de validation (422).
     */
    public function test_connexion_sans_donnees_renvoie_422(): void
    {
        $response = $this->postJson('/api/auth/login', []);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['email', 'password']);
    }

    // ---------- Le JWT donne accès aux routes protégées ----------

    /**
     * Le JWT reçu à la connexion ouvre /api/me ; sans JWT : 401.
     */
    public function test_le_jwt_donne_acces_a_mon_profil(): void
    {
        User::factory()->create(['email' => 'julie@example.com', 'password' => 'motdepasse123']);
        $jwt = $this->postJson('/api/auth/login', [
            'email' => 'julie@example.com',
            'password' => 'motdepasse123',
        ])->json('access_token');

        // Avec le JWT dans l'en-tête Authorization
        $this->withHeader('Authorization', 'Bearer ' . $jwt)
            ->getJson('/api/me')
            ->assertStatus(200)
            ->assertJson(['email' => 'julie@example.com']);
    }

    /**
     * Sans JWT, ou avec un faux JWT, /api/me renvoie 401.
     */
    public function test_sans_jwt_valide_l_acces_est_refuse(): void
    {
        $this->getJson('/api/me')->assertStatus(401);

        $this->withHeader('Authorization', 'Bearer faux.jwt.token')
            ->getJson('/api/me')
            ->assertStatus(401);
    }
}
