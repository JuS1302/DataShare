<?php

namespace Tests;

use App\Models\File;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

/**
 * Base de tous les tests : vide la base de test avant chaque test.
 */
abstract class TestCase extends BaseTestCase
{
    /**
     * Avant chaque test : on vide les collections, pour que chaque test parte de zéro.
     * (RefreshDatabase utilise des transactions, qui plantent avec MongoDB.)
     */
    protected function setUp(): void
    {
        parent::setUp();

        // Sécurité : on ne vide JAMAIS une autre base que « testing » (voir phpunit.xml)
        $database = config('database.connections.mongodb.database');
        if ($database !== 'testing') {
            throw new RuntimeException("Les tests doivent utiliser la base « testing », pas « {$database} ».");
        }

        User::truncate();
        File::truncate();
    }
}
