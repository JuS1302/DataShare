<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

return new class extends Migration
{
    /**
     * Crée la collection « files » et ses index.
     *
     * Les champs (original_name, size, token, expires_at…) sont écrits
     * par le modèle File ; la migration crée seulement la collection et ses index.
     */
    public function up(): void
    {
        Schema::create('files', function (Blueprint $collection) {
            // Le token du lien de téléchargement doit être unique
            $collection->unique('token');

            // Retrouver vite les fichiers d'un utilisateur (historique)
            $collection->index('user_id');

            // Retrouver vite les fichiers expirés (filtre de l'historique, future tâche planifiée)
            $collection->index('expires_at');
        });
    }

    /**
     * Supprime la collection « files » (et ses index).
     */
    public function down(): void
    {
        Schema::dropIfExists('files');
    }
};
