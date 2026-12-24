# SECURITY.md — Sécurité de DataShare

Ce document présente les **scans de sécurité** des dépendances, les **décisions** prises,
les **protections** intégrées à l'application et les **limites connues** du MVP.

## 1. Scans des dépendances

Les dépendances (paquets installés) peuvent contenir des failles connues. Deux outils les comparent
à une base de failles publiées :

| Partie | Outil | Commande (depuis) |
| --- | --- | --- |
| Front-end (React) | `npm audit` | `npm audit` (`frontend/`) |
| Back-end (Laravel) | `composer audit` | `./vendor/bin/sail composer audit` (`backend/`) |

### Historique des scans

| Date | Scan | Résultat | Décision |
| --- | --- | --- | --- |
| 13/12/2026 | `composer audit` | 7 alertes : 6 sur `laravel/framework` 13.45 (moyennes), 1 sur `guzzlehttp/guzzle` 8.6.2 (faible) | ✅ **Corrigées** : mise à jour vers Laravel 13.46 et Guzzle 8.7 → 0 alerte |
| 13/12/2026 | `npm audit` | 0 vulnérabilité | Rien à faire |
| 24/12/2026 | `npm audit` | **0 vulnérabilité** (paquets de l'application et de développement : Vite, Vitest, Cypress) | Rien à faire |
| 24/12/2026 | `composer audit` | **29 alertes sur 8 paquets** (9 hautes, 14 moyennes, 6 faibles), publiées depuis le 16/12 | ✅ **Corrigées** : mise à jour mineure → 0 alerte (détail ci-dessous) |

### Analyse du scan du 24/12/2026 (back-end)

| Paquet | Alertes (haute / moyenne / faible) | Utilisé par DataShare ? |
| --- | --- | --- |
| `symfony/http-foundation` | 3 / 4 / 1 | **Oui** : lecture des requêtes, dont l'**upload** (requêtes multipart) |
| `symfony/http-kernel` | 1 / 6 / 1 | Oui (traitement des requêtes) ; les failles visent surtout le cache HTTP, non utilisé |
| `symfony/routing` | 0 / 2 / 1 | Oui (routes) ; les cas visés (routes traduites, redirections) ne sont pas utilisés |
| `symfony/error-handler` | 0 / 1 / 0 | Oui (affichage des erreurs) |
| `symfony/mime`, `symfony/mailer` | 3 / 2 / 2 | Non : DataShare n'envoie pas d'emails |
| `guzzlehttp/guzzle` | 1 / 0 / 0 | Non : aucun appel HTTP sortant |
| `league/commonmark` | 0 / 1 / 0 | Non : pas de Markdown |

**Décision : tout corriger**, même les alertes qui ne nous concernent pas directement. Le correctif est
une **mise à jour mineure**, donc peu risquée : `laravel/framework` 13.46 → 13.49, Symfony 8.2.1 → 8.2.2,
Guzzle 8.7 → 8.8.1 (18 paquets, aucun ajouté ni supprimé).

```bash
./vendor/bin/sail composer update --with-all-dependencies laravel/framework guzzlehttp/guzzle league/commonmark "symfony/*"
```

**Vérification après la mise à jour :**
- `composer audit` → 0 alerte ;
- tests back (PHPUnit) → 35/35 ✅ ;
- tests end-to-end (Cypress) → 4/4 ✅.

Aucune alerte n'a donc été **acceptée** ni **ignorée**.

> Leçon : un projet sans alerte un jour peut en avoir 29 une semaine plus tard. Les scans sont à refaire
> régulièrement (voir `MAINTENANCE.md`).

## 2. Protections intégrées à l'application

| Risque | Protection | Où | Testé |
| --- | --- | --- | --- |
| Vol des mots de passe en base | Mots de passe **hashés et salés** (bcrypt), jamais stockés en clair ni renvoyés par l'API ; idem pour le mot de passe d'un fichier | modèles `User` et `File` (`casts` → `hashed`) | `AuthTest`, `FileTest` |
| Accès sans être connecté | **JWT** obligatoire sur `/api/files` (middleware `auth:api`) ; expiration au bout de 60 min (`exp` dans le token) | `routes/api.php`, `config/jwt.php` | `AuthTest`, `FileTest` (401) |
| Accès aux fichiers d'un autre | La liste ne contient que **ses** fichiers ; supprimer le fichier d'un autre → **403** | `FileController` | `FileTest` |
| Deviner un lien de téléchargement | **Token aléatoire de 32 caractères**, unique (index unique en base) | `FileController@store`, migration `files` | `FileTest` |
| Téléchargement d'un fichier protégé | Mot de passe vérifié avec `Hash::check` → **403** s'il est absent ou faux | `DownloadController` | `DownloadTest`, Cypress |
| Lien expiré | Téléchargement bloqué → **404** avec un message clair | `DownloadController` | `DownloadTest` |
| Mot de passe visible dans l'URL | Téléchargement en **POST** : le mot de passe voyage dans le corps de la requête, pas dans l'URL ni dans les logs | `routes/api.php` | — |
| Fichiers dangereux | Extensions refusées (`.exe`, `.bat`, `.sh`, `.js`…) ; taille max **1 Go** | `StoreFileRequest` | `FileTest` (422) |
| Données invalides | **Validation côté serveur** (Form Requests → 422) et côté client (formulaires React) | `app/Http/Requests`, pages React | `AuthTest`, `FileTest` |
| Fuite d'informations internes | Le chemin du fichier (`storage_path`) et les hash ne sont **jamais** renvoyés (Resources + `Hidden`) | `FileResource`, `UserResource` | `assertJsonMissingPath` |
| Accès direct aux fichiers | Fichiers rangés dans `storage/app/private`, sous un **nom aléatoire** : pas d'URL publique | `FileController@store` | — |
| Assignation de masse | Seuls les champs `Fillable` sont enregistrés : un champ en trop (`is_admin`…) est ignoré | modèles | testé à la main |
| Secrets dans Git | `.env` (`APP_KEY`, `JWT_SECRET`) ignoré par Git ; seul `.env.example` est versionné | `backend/.gitignore` | — |
| Accès au front protégé | `ProtectedRoute` : déconnecté → page de connexion | `frontend/src/components/ProtectedRoute.tsx` | Cypress |

## 3. Limites connues et améliorations prévues

| Limite | Risque | Amélioration |
| --- | --- | --- |
| Pas de limite au nombre d'essais (connexion, mot de passe d'un fichier) | Attaque par force brute | Middleware `throttle` de Laravel (ex. 5 essais par minute) |
| JWT stocké dans le `localStorage` du navigateur | Lisible par un script injecté (faille XSS) | Cookie `HttpOnly`, ou durée de vie plus courte avec un token de rafraîchissement |
| Type de fichier vérifié sur l'**extension** seulement | Un fichier renommé passe la vérification | Vérifier aussi le contenu réel (type MIME détecté par le serveur) |
| HTTPS et CORS non configurés (environnement local) | Échanges non chiffrés | En production : HTTPS obligatoire, CORS limité à l'adresse du front |
| `APP_DEBUG=true` en local | Détails techniques dans les erreurs | `APP_DEBUG=false` en production |
| Fichiers expirés conservés (décision du MVP) | Données gardées sans limite de temps | Tâche planifiée de suppression des fichiers expirés |
| Pas d'antivirus sur les fichiers envoyés | Partage d'un fichier infecté | Analyse antivirus à l'upload (ex. ClamAV) |
