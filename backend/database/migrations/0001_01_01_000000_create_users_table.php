<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

return new class extends Migration
{
    /**
     * Crée la collection « users » et son index unique sur l'email.
     *
     * Avec MongoDB, il n'y a pas de colonnes à déclarer : les champs
     * (first_name, last_name, email, password, created_at…) sont écrits
     * par le modèle User. La migration crée seulement la collection et ses index.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $collection) {
            // Deux comptes ne peuvent pas avoir le même email
            $collection->unique('email');
        });
    }

    /**
     * Supprime la collection « users » (et ses index).
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
