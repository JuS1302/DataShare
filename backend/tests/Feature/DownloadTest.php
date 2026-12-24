<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Tests de l'US02 : infos d'un fichier avant téléchargement (GET /api/download/{token}).
 * Les tests utilisent la base « testing » (phpunit.xml), vidée avant chaque test (tests/TestCase.php).
 */
class DownloadTest extends TestCase
{
    /**
     * Un lien inconnu renvoie 404 avec le message du contrat.
     */
    public function test_un_lien_inconnu_renvoie_404(): void
    {
        // 1. Préparer : rien à préparer, aucun fichier n'a ce token

        // 2. Agir : appeler la route comme le ferait le front
        $response = $this->getJson('/api/download/token-qui-n-existe-pas');

        // 3. Vérifier : le code HTTP et le message
        $response->assertStatus(404);
        $response->assertJson(['message' => 'Fichier introuvable.']);
    }

    /**
     * Un lien valide renvoie les infos du fichier, sans le chemin ni le mot de passe.
     */
    public function test_un_lien_valide_renvoie_les_infos_du_fichier(): void
    {
        // 1. Préparer : un utilisateur et un de ses fichiers, protégé, qui expire dans 3 jours
        $user = User::factory()->create();
        $user->files()->create([
            'original_name' => 'photo.jpg',
            'mime_type' => 'image/jpeg',
            'size' => 2048,
            'storage_path' => 'files/photo.jpg',
            'token' => 'token-de-test',
            'password' => 'secret1',
            'expires_at' => now()->addDays(3),
        ]);

        // 2. Agir : sans être connecté (route publique)
        $response = $this->getJson('/api/download/token-de-test');

        // 3. Vérifier : 200, les bonnes infos, et rien de secret
        $response->assertStatus(200);
        $response->assertJson([
            'original_name' => 'photo.jpg',
            'mime_type' => 'image/jpeg',
            'size' => 2048,
            'is_protected' => true,
        ]);
        $response->assertJsonMissingPath('password');
        $response->assertJsonMissingPath('storage_path');
    }
        /**
     * Un lien expiré renvoie 404 avec un message clair (US02).
     */
    public function test_un_lien_expire_renvoie_404(): void
    {
        // 1. Préparer : un fichier dont la date d'expiration est PASSÉE
        $user = User::factory()->create();
        $user->files()->create([
            'original_name' => 'vieux.pdf',
            'mime_type' => 'application/pdf',
            'size' => 1000,
            'storage_path' => 'files/vieux.pdf',
            'token' => 'token-expire',
            'expires_at' => now()->subDays(1),
        ]);

        // 2. Agir
        $response = $this->getJson('/api/download/token-expire');

        // 3. Vérifier
        $response->assertStatus(404);
        $response->assertJson(['message' => "Ce fichier n'est plus disponible en téléchargement car il a expiré."]);
    }

    /**
     * Un mauvais mot de passe empêche le téléchargement (403).
     */
    public function test_un_mauvais_mot_de_passe_renvoie_403(): void
    {
        // 1. Préparer : un fichier protégé par « secret1 »
        $user = User::factory()->create();
        $user->files()->create([
            'original_name' => 'secret.pdf',
            'mime_type' => 'application/pdf',
            'size' => 1000,
            'storage_path' => 'files/secret.pdf',
            'token' => 'token-protege',
            'password' => 'secret1',
            'expires_at' => now()->addDays(3),
        ]);

        // 2. Agir : télécharger avec un FAUX mot de passe
        $response = $this->postJson('/api/download/token-protege', [
            'password' => 'faux-mot-de-passe',
        ]);

        // 3. Vérifier
        $response->assertStatus(403);
        $response->assertJson(['message' => "Mot de passe incorrect."]);
    }

    /**
     * Sans mot de passe, un fichier protégé ne se télécharge pas (403).
     */
    public function test_un_fichier_protege_sans_mot_de_passe_renvoie_403(): void
    {
        // 1. Préparer : un fichier protégé
        $this->createFile(['token' => 'token-protege', 'password' => 'secret1']);

        // 2. Agir : aucun mot de passe envoyé
        $response = $this->postJson('/api/download/token-protege');

        // 3. Vérifier
        $response->assertStatus(403);
    }

    /**
     * Le bon mot de passe donne le fichier, avec son nom d'origine (200).
     */
    public function test_le_bon_mot_de_passe_telecharge_le_fichier(): void
    {
        // 1. Préparer : un faux disque (rien n'est écrit dans storage/) avec un vrai contenu
        Storage::fake();
        Storage::put('files/abc.txt', 'contenu du fichier');
        $this->createFile([
            'original_name' => 'rapport.txt',
            'storage_path' => 'files/abc.txt',
            'token' => 'token-protege',
            'password' => 'secret1',
        ]);

        // 2. Agir
        $response = $this->postJson('/api/download/token-protege', ['password' => 'secret1']);

        // 3. Vérifier : 200, le bon nom de fichier, le bon contenu
        $response->assertStatus(200);
        $response->assertDownload('rapport.txt');
        $this->assertSame('contenu du fichier', $response->streamedContent());
    }

    /**
     * Un fichier non protégé se télécharge sans mot de passe (200).
     */
    public function test_un_fichier_sans_mot_de_passe_se_telecharge(): void
    {
        // 1. Préparer
        Storage::fake();
        Storage::put('files/libre.txt', 'libre');
        $this->createFile(['storage_path' => 'files/libre.txt', 'token' => 'token-libre']);

        // 2. Agir
        $response = $this->postJson('/api/download/token-libre');

        // 3. Vérifier
        $response->assertStatus(200);
        $response->assertDownload('photo.jpg');
    }

    /**
     * On ne peut pas télécharger un fichier expiré, même avec le bon mot de passe (404).
     */
    public function test_un_fichier_expire_ne_se_telecharge_pas(): void
    {
        // 1. Préparer
        $this->createFile([
            'token' => 'token-expire',
            'password' => 'secret1',
            'expires_at' => now()->subDays(1),
        ]);

        // 2. Agir
        $response = $this->postJson('/api/download/token-expire', ['password' => 'secret1']);

        // 3. Vérifier
        $response->assertStatus(404);
    }

    /**
     * Crée un fichier de test (outil pour les tests ci-dessus).
     * Les valeurs données dans $overrides remplacent celles par défaut.
     *
     * @param  array<string, mixed>  $overrides
     */
    public function test_un_mot_de_passe_qui_n_est_pas_du_texte_renvoie_422(): void
    {
        // 1. Préparer : un fichier protégé
        $this->createFile(['token' => 'token-protege', 'password' => 'secret1']);

        // 2. Agir : un mot de passe envoyé sous forme d'objet (tentative d'injection)
        $response = $this->postJson('/api/download/token-protege', ['password' => ['$ne' => null]]);

        // 3. Vérifier : refusé proprement (422), sans plantage
        $response->assertStatus(422);
    }

    private function createFile(array $overrides = []): void
    {
        $user = User::factory()->create();
        $user->files()->create(array_merge([
            'original_name' => 'photo.jpg',
            'mime_type' => 'image/jpeg',
            'size' => 2048,
            'storage_path' => 'files/photo.jpg',
            'token' => 'token-de-test',
            'expires_at' => now()->addDays(3),
        ], $overrides));
    }
}
