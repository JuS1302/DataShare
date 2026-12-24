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

## 3. Attaques web courantes (XSS, CSRF, injections)

### XSS (*Cross-Site Scripting*) : exécuter un script malveillant dans la page

| Protection | Détail |
| --- | --- |
| React échappe tout le texte affiché | Un nom de fichier comme `<script>…</script>` s'affiche comme du texte, il ne s'exécute pas. Le code n'utilise jamais `dangerouslySetInnerHTML`, `innerHTML` ni `eval` (vérifié dans `frontend/src`). |
| Fichiers envoyés en téléchargement, jamais affichés | `Storage::download` répond avec `Content-Disposition: attachment` : un fichier `.html` partagé est téléchargé, il n'est pas ouvert dans le site. Les `.js` sont refusés à l'upload. |
| Réserve | Le JWT est gardé dans le `localStorage` : en cas de faille XSS, un script pourrait le lire. Risque limité (échappement de React, JWT valable 60 min) ; amélioration prévue : cookie `HttpOnly` (voir § 4). |

### CSRF (*Cross-Site Request Forgery*) : faire agir le navigateur d'un utilisateur à son insu

| Protection | Détail |
| --- | --- |
| Pas de cookie de session | Un site pirate peut faire envoyer une requête par le navigateur de la victime, mais le navigateur n'y ajoute pas le JWT : il est dans l'en-tête `Authorization`, que seul le code du front DataShare ajoute. La requête arrive sans JWT → **401**. |
| API sans état | Les routes `/api` n'utilisent ni session ni cookie (groupe `api` de Laravel) : il n'y a rien à « voler » par CSRF. |
| À surveiller | Si le JWT passe un jour dans un cookie (amélioration XSS ci-dessus), il faudra ajouter une protection CSRF (cookie `SameSite`, jeton CSRF). |

### Injections : glisser une commande dans une donnée

| Type | Protection | Vérifié |
| --- | --- | --- |
| Injection NoSQL (MongoDB) | Les requêtes passent par l'ORM (Eloquent) avec des valeurs, jamais par du texte assemblé à la main ; les Form Requests exigent des **chaînes** (`string`). | Connexion avec `{"email": {"$ne": null}, "password": {"$ne": null}}` → **422** (refusé). Lien `/api/download/{"$ne":null}` → **404**. |
| Injection dans le mot de passe d'un fichier | Validation : le mot de passe doit être du texte (corrigé, voir ci-dessous). | `{"password": {"$ne": null}}` → **422** (refusé). |
| Chemin de fichier (*path traversal*) | Le fichier est rangé sous un **nom aléatoire** créé par Laravel (`store`) ; le nom d'origine n'est jamais utilisé comme chemin, seulement comme nom proposé au téléchargement. | — |
| Champs en trop (assignation de masse) | Seuls les champs `#[Fillable]` sont enregistrés. | `is_admin` envoyé à l'inscription → ignoré. |

**Anomalie trouvée et corrigée (24/12/2026)** : sur `POST /api/download/{token}`, un mot de passe envoyé sous forme
d'objet ou de liste (au lieu d'un texte) provoquait une **erreur 500**. Il n'y avait pas de faille (le fichier n'était pas
envoyé), mais la réponse n'était pas propre et, avec `APP_DEBUG=true`, elle affichait des détails techniques.
✅ Corrigé : le mot de passe est validé comme texte (`DownloadController`) → **422** ; test ajouté dans `DownloadTest`.

## 4. Limites connues et améliorations prévues

| Limite | Risque | Amélioration |
| --- | --- | --- |
| Pas de limite au nombre d'essais (connexion, mot de passe d'un fichier) | Attaque par force brute | Middleware `throttle` de Laravel (ex. 5 essais par minute) |
| JWT stocké dans le `localStorage` du navigateur | Lisible par un script injecté (faille XSS) | Cookie `HttpOnly`, ou durée de vie plus courte avec un token de rafraîchissement |
| Type de fichier vérifié sur l'**extension** seulement | Un fichier renommé passe la vérification | Vérifier aussi le contenu réel (type MIME détecté par le serveur) |
| HTTPS et CORS non configurés (environnement local) | Échanges non chiffrés | En production : HTTPS obligatoire, CORS limité à l'adresse du front |
| `APP_DEBUG=true` en local | Détails techniques dans les erreurs | `APP_DEBUG=false` en production |
| Fichiers expirés conservés (décision du MVP) | Données gardées sans limite de temps | Tâche planifiée de suppression des fichiers expirés |
| Pas d'antivirus sur les fichiers envoyés | Partage d'un fichier infecté | Analyse antivirus à l'upload (ex. ClamAV) |
