<?php

namespace Tests\Unit;

use App\Models\File;
use Tests\TestCase;

/**
 * Tests unitaires du modèle File : le statut calculé is_expired.
 */
class FileTest extends TestCase
{
    /**
     * Un fichier qui expire demain n'est pas expiré.
     */
    public function test_un_fichier_qui_expire_demain_n_est_pas_expire(): void
    {
        // 1. Préparer : un fichier en mémoire (pas en base)
        $file = new File(['expires_at' => now()->addDays(1)]);

        // 2 et 3. Agir et vérifier : is_expired doit être faux
        $this->assertFalse($file->is_expired);
    }

    /**
     * Un fichier dont la date est passée est expiré.
     */
    public function test_un_fichier_dont_la_date_est_passee_est_expire(): void
    {
        $file = new File(['expires_at' => now()->subDays(1)]);

        $this->assertTrue($file->is_expired);
    }

    /**
     * Sans date d'expiration, le fichier n'est pas expiré.
     */
    public function test_un_fichier_sans_date_n_est_pas_expire(): void
    {
        $file = new File(['expires_at' => null]);

        $this->assertFalse($file->is_expired);
    }
}
