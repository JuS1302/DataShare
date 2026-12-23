<?php

namespace Tests\Feature;

use App\Models\File;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Tests des routes /api/files : upload (US01), historique (US05), suppression (US06).
 * Storage::fake() remplace le disque par un faux : aucun fichier n'est écrit dans storage/.
 */
class FileTest extends TestCase
{
    /**
     * Avant chaque test : un faux disque.
     */
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake();
    }

    // ---------- US01 : upload ----------

    /**
     * Un fichier envoyé est rangé sur le disque et enregistré (201), 7 jours par défaut.
     */
    public function test_upload_d_un_fichier(): void
    {
        // 1. Préparer : un utilisateur connecté et un faux fichier de 100 Ko
        $user = User::factory()->create();
        $upload = UploadedFile::fake()->create('rapport.pdf', 100, 'application/pdf');

        // 2. Agir : actingAs(..., 'api') = « connecté avec un JWT »
        $response = $this->actingAs($user, 'api')->postJson('/api/files', ['file' => $upload]);

        // 3. Vérifier : la réponse, le document en base, le fichier sur le disque
        $response->assertStatus(201);
        $response->assertJson([
            'original_name' => 'rapport.pdf',
            'size' => 100 * 1024,
            'is_expired' => false,
            'is_protected' => false,
        ]);
        $response->assertJsonMissingPath('storage_path');
        $response->assertJsonMissingPath('password');

        $file = File::first();
        $this->assertSame($user->id, $file->user_id);
        $this->assertSame(32, strlen($file->token));
        $this->assertSame(7, (int) round(now()->diffInDays($file->expires_at)));
        Storage::assertExists($file->storage_path);
    }

    /**
     * La durée et le mot de passe choisis sont pris en compte ; le mot de passe est hashé.
     */
    public function test_upload_avec_duree_et_mot_de_passe(): void
    {
        $user = User::factory()->create();
        $upload = UploadedFile::fake()->create('photo.jpg', 10);

        $response = $this->actingAs($user, 'api')->postJson('/api/files', [
            'file' => $upload,
            'expiration_days' => 3,
            'password' => 'secret1',
        ]);

        $response->assertStatus(201);
        $response->assertJson(['is_protected' => true]);

        $file = File::first();
        $this->assertSame(3, (int) round(now()->diffInDays($file->expires_at)));
        $this->assertNotSame('secret1', $file->password); // jamais en clair en base
    }

    /**
     * Sans JWT, impossible d'envoyer un fichier (401).
     */
    public function test_upload_sans_etre_connecte_renvoie_401(): void
    {
        $upload = UploadedFile::fake()->create('rapport.pdf', 10);

        $response = $this->postJson('/api/files', ['file' => $upload]);

        $response->assertStatus(401);
        $this->assertSame(0, File::count());
    }

    /**
     * Sans fichier : erreur de validation (422).
     */
    public function test_upload_sans_fichier_renvoie_422(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'api')->postJson('/api/files', []);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors('file');
    }

    /**
     * Une extension dangereuse (.exe) est refusée (422).
     */
    public function test_upload_d_un_exe_est_refuse(): void
    {
        $user = User::factory()->create();
        $upload = UploadedFile::fake()->create('virus.exe', 10);

        $response = $this->actingAs($user, 'api')->postJson('/api/files', ['file' => $upload]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['file' => 'Ce type de fichier est interdit.']);
        $this->assertSame(0, File::count());
    }

    /**
     * Un fichier de plus de 1 Go est refusé (422).
     */
    public function test_upload_de_plus_de_1_go_est_refuse(): void
    {
        $user = User::factory()->create();
        // 1 Go + 1 Ko (taille en Ko) : le faux fichier ne prend pas vraiment cette place
        $upload = UploadedFile::fake()->create('enorme.zip', 1048577);

        $response = $this->actingAs($user, 'api')->postJson('/api/files', ['file' => $upload]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors('file');
    }

    /**
     * Une durée hors de 1 à 7 jours, ou un mot de passe trop court, sont refusés (422).
     */
    public function test_upload_avec_duree_ou_mot_de_passe_invalide_renvoie_422(): void
    {
        $user = User::factory()->create();
        $upload = UploadedFile::fake()->create('rapport.pdf', 10);

        $response = $this->actingAs($user, 'api')->postJson('/api/files', [
            'file' => $upload,
            'expiration_days' => 8,
            'password' => '123',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['expiration_days', 'password']);
    }

    // ---------- US05 : historique ----------

    /**
     * La liste ne contient que MES fichiers, du plus récent au plus ancien.
     */
    public function test_la_liste_ne_contient_que_mes_fichiers(): void
    {
        // 1. Préparer : 2 fichiers à moi, 1 à quelqu'un d'autre
        $me = User::factory()->create();
        $other = User::factory()->create();
        $this->createFileFor($me, ['original_name' => 'ancien.pdf', 'token' => 'a'])
            ->forceFill(['created_at' => now()->subDay()])->save();
        $this->createFileFor($me, ['original_name' => 'recent.pdf', 'token' => 'b']);
        $this->createFileFor($other, ['original_name' => 'pas-a-moi.pdf', 'token' => 'c']);

        // 2. Agir
        $response = $this->actingAs($me, 'api')->getJson('/api/files');

        // 3. Vérifier : 2 fichiers, le plus récent d'abord
        $response->assertStatus(200);
        $response->assertJsonCount(2, 'data');
        $response->assertJsonPath('data.0.original_name', 'recent.pdf');
        $response->assertJsonPath('data.1.original_name', 'ancien.pdf');
        $response->assertJsonMissing(['original_name' => 'pas-a-moi.pdf']);
    }

    /**
     * Un fichier expiré reste dans la liste, avec is_expired à true.
     */
    public function test_un_fichier_expire_est_marque_dans_la_liste(): void
    {
        $me = User::factory()->create();
        $this->createFileFor($me, ['expires_at' => now()->subDay()]);

        $response = $this->actingAs($me, 'api')->getJson('/api/files');

        $response->assertStatus(200);
        $response->assertJsonPath('data.0.is_expired', true);
    }

    /**
     * Sans JWT, pas de liste (401).
     */
    public function test_la_liste_sans_etre_connecte_renvoie_401(): void
    {
        $this->getJson('/api/files')->assertStatus(401);
    }

    // ---------- US06 : suppression ----------

    /**
     * Je supprime mon fichier : il disparaît du disque ET de la base (204).
     */
    public function test_je_supprime_mon_fichier(): void
    {
        // 1. Préparer : un vrai contenu sur le faux disque
        $me = User::factory()->create();
        Storage::put('files/a-supprimer.pdf', 'contenu');
        $file = $this->createFileFor($me, ['storage_path' => 'files/a-supprimer.pdf']);

        // 2. Agir
        $response = $this->actingAs($me, 'api')->deleteJson('/api/files/' . $file->id);

        // 3. Vérifier
        $response->assertStatus(204);
        $this->assertNull(File::find($file->id));
        Storage::assertMissing('files/a-supprimer.pdf');
    }

    /**
     * Je ne peux pas supprimer le fichier de quelqu'un d'autre (403) : il reste en place.
     */
    public function test_je_ne_peux_pas_supprimer_le_fichier_d_un_autre(): void
    {
        $me = User::factory()->create();
        $other = User::factory()->create();
        Storage::put('files/a-lui.pdf', 'contenu');
        $file = $this->createFileFor($other, ['storage_path' => 'files/a-lui.pdf']);

        $response = $this->actingAs($me, 'api')->deleteJson('/api/files/' . $file->id);

        $response->assertStatus(403);
        $response->assertJson(['message' => 'Vous ne pouvez supprimer que vos propres fichiers.']);
        $this->assertNotNull(File::find($file->id));
        Storage::assertExists('files/a-lui.pdf');
    }

    /**
     * Supprimer un fichier qui n'existe pas renvoie 404.
     */
    public function test_supprimer_un_fichier_inconnu_renvoie_404(): void
    {
        $me = User::factory()->create();

        // Un identifiant MongoDB valide, mais qui n'existe pas
        $response = $this->actingAs($me, 'api')->deleteJson('/api/files/000000000000000000000000');

        $response->assertStatus(404);
    }

    /**
     * Sans JWT, impossible de supprimer (401).
     */
    public function test_supprimer_sans_etre_connecte_renvoie_401(): void
    {
        $owner = User::factory()->create();
        $file = $this->createFileFor($owner);

        $this->deleteJson('/api/files/' . $file->id)->assertStatus(401);
        $this->assertNotNull(File::find($file->id));
    }

    /**
     * Crée un fichier pour un utilisateur (outil pour les tests ci-dessus).
     *
     * @param  array<string, mixed>  $overrides
     */
    private function createFileFor(User $user, array $overrides = []): File
    {
        return $user->files()->create(array_merge([
            'original_name' => 'document.pdf',
            'mime_type' => 'application/pdf',
            'size' => 1000,
            'storage_path' => 'files/document.pdf',
            'token' => 'token-' . uniqid(),
            'expires_at' => now()->addDays(3),
        ], $overrides));
    }
}
