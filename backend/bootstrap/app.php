<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Pas de page de connexion web (elle est dans le front React) : un visiteur non connecté
        // n'est pas redirigé, l'API répond simplement 401 en JSON.
        $middleware->redirectGuestsTo(fn () => null);

        // Logs structurés : une ligne JSON par requête API (durée, code HTTP, taille du fichier)
        $middleware->api(append: [\App\Http\Middleware\LogApiRequest::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
