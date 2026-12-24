<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

/**
 * Logs structurés : écrit une ligne JSON par requête API dans storage/logs/requests-AAAA-MM-JJ.log.
 * Sert à mesurer les performances (durée, mémoire, taille des fichiers) et à analyser les erreurs.
 */
class LogApiRequest
{
    /**
     * Laisse passer la requête, puis note ce qui s'est passé (durée, code HTTP…).
     */
    public function handle(Request $request, Closure $next): Response
    {
        $start = microtime(true);

        $response = $next($request);

        Log::channel('requests')->info('api_request', [
            'method' => $request->method(),
            // Le modèle de la route (ex. api/download/{token}) et non l'URL réelle :
            // le token secret du lien n'est jamais écrit dans les logs
            'route' => $request->route()?->uri() ?? $request->path(),
            'status' => $response->getStatusCode(),
            'duration_ms' => round((microtime(true) - $start) * 1000, 1),
            'memory_mb' => round(memory_get_peak_usage(true) / 1024 / 1024, 1),
            // Taille du fichier envoyé (upload), sinon null
            'file_size' => $request->file('file')?->getSize(),
            // Utilisateur connecté (JWT), sinon null (route publique)
            'user_id' => auth('api')->id(),
        ]);

        return $response;
    }
}
