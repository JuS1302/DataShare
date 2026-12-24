# PERF.md — Performances de DataShare

Ce document présente le **test de charge** de l'API (k6), les **logs structurés** qui mesurent chaque
requête, l'**analyse** des résultats et les **pistes d'optimisation**.

## 1. Test de charge (k6)

**k6** simule plusieurs utilisateurs qui utilisent l'API en même temps, et mesure les temps de réponse.

### Ce qui est testé

Endpoint choisi : le **téléchargement par lien (US02)**. C'est le parcours le plus utilisé :
un fichier envoyé une fois peut être téléchargé par beaucoup de destinataires.

Script : `perf/k6-download.js`.

| Phase              | Ce que fait le script                                                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Avant (`setup`)    | connexion avec le compte de test, upload d'un fichier de **1 Mo** protégé par mot de passe                                                                      |
| Pendant            | chaque utilisateur virtuel, en boucle : ouvre le lien (`GET /api/download/{token}`), télécharge avec le mot de passe (`POST /api/download/{token}`), attend 1 s |
| Après (`teardown`) | suppression du fichier (rien ne reste dans la base)                                                                                                             |

**Charge :** montée à 10 utilisateurs simultanés en 10 s, 30 s à 10 utilisateurs, descente en 10 s (50 s en tout).

**Objectifs (seuils) :** 95 % des requêtes en moins de **1 s** (`p(95) < 1000 ms`), moins de **1 %** d'erreurs.

### Lancer le test

Depuis la racine du dépôt, l'API démarrée (`./vendor/bin/sail up -d`) et le compte de test créé par le seeder :

```bash
k6 run perf/k6-download.js
```

Installation de k6 sur macOS : `brew install k6`.

### Résultats (24/12/2026, en local : MacBook, Docker, serveur de développement)

| Mesure                            | Résultat                                                            | Objectif     |
| --------------------------------- | ------------------------------------------------------------------- | ------------ |
| Requêtes                          | 577 (11 par seconde)                                                | —            |
| Erreurs                           | **0 %** (0 sur 577)                                                 | < 1 % ✅     |
| Vérifications (`check`)           | **100 %** (862 sur 862), dont « 1 Mo reçu » à chaque téléchargement | —            |
| Temps de réponse moyen            | 216 ms                                                              | —            |
| Temps de réponse médian           | 386 ms                                                              | —            |
| **p95**                           | **422 ms**                                                          | < 1000 ms ✅ |
| Maximum                           | 828 ms                                                              | —            |
| Données envoyées aux utilisateurs | 301 Mo (5,8 Mo/s)                                                   | —            |

> **p95** : 95 % des requêtes ont été plus rapides que cette valeur. On le préfère à la moyenne,
> qui cache les requêtes lentes.

## 2. Logs structurés

Chaque requête API écrit **une ligne JSON** dans `backend/storage/logs/requests-AAAA-MM-JJ.log`
(un fichier par jour, gardé 14 jours). Exemple réel :

```json
{
  "message": "api_request",
  "context": {
    "method": "POST",
    "route": "api/download/{token}",
    "status": 200,
    "duration_ms": 381.4,
    "memory_mb": 11.0,
    "file_size": null,
    "user_id": null
  },
  "level_name": "INFO",
  "datetime": "2026-12-24T10:12:31+00:00"
}
```

| Champ             | Contenu                                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `method`, `route` | la route appelée ; le **modèle** de la route (`{token}`) et non l'URL réelle : le token secret d'un lien n'est jamais écrit |
| `status`          | le code HTTP (200, 401, 404…)                                                                                               |
| `duration_ms`     | le temps de traitement côté serveur                                                                                         |
| `memory_mb`       | la mémoire maximale utilisée par PHP                                                                                        |
| `file_size`       | la taille du fichier envoyé (upload), sinon `null`                                                                          |
| `user_id`         | l'utilisateur connecté, sinon `null` (route publique)                                                                       |

**Code :** middleware `app/Http/Middleware/LogApiRequest.php`, branché sur toutes les routes `/api`
(`bootstrap/app.php`) ; canal `requests` au format JSON (`config/logging.php`).

**Pourquoi du JSON plutôt qu'une phrase ?** Chaque information est dans un champ : on peut trier, filtrer
et calculer (temps moyen par route, requêtes de plus de 1 s, taux d'erreurs), à la main ou avec un outil
d'analyse de logs.

## 3. Analyse

Les logs structurés du test donnent le temps **côté serveur** de chaque étape :

| Route                                              | Requêtes | Moyenne    | p95    | Mémoire |
| -------------------------------------------------- | -------- | ---------- | ------ | ------- |
| `GET /api/download/{token}` (infos du fichier)     | 287      | **4 ms**   | 7 ms   | 4 Mo    |
| `POST /api/download/{token}` (téléchargement 1 Mo) | 287      | **385 ms** | 400 ms | 11 Mo   |
| `POST /api/files` (upload 1 Mo, une fois)          | 1        | 426 ms     | —      | 11 Mo   |
| `POST /api/auth/login` (une fois)                  | 1        | 482 ms     | —      | 2 Mo    |

**Ce qu'on en conclut :**

1. **Les objectifs sont atteints** : p95 de 422 ms pour 1 s visée, aucune erreur, chaque fichier reçu en entier.
2. **Le temps du téléchargement vient presque entièrement de la vérification du mot de passe.**
   `Hash::check` (bcrypt, coût 12) prend **≈ 364 ms** à lui seul (mesuré à part), sur 385 ms.
   La lecture du fichier et l'envoi ne coûtent que quelques millisecondes, comme le montre la route d'infos (4 ms).
   C'est **voulu** : bcrypt est lent exprès, pour qu'un attaquant ne puisse pas essayer des millions de mots de passe.
   La connexion (`login`) a le même coût pour la même raison.
3. **La mémoire reste faible (11 Mo pour un fichier de 1 Mo)** : le fichier est envoyé **en flux** (_streaming_),
   sans être chargé en entier en mémoire. Un fichier de 1 Go ne demanderait pas 1 Go de mémoire.
4. **Le serveur tient 10 utilisateurs simultanés** sans erreur ni ralentissement notable (maximum 828 ms).

**Limites du test :**

- en local, avec le serveur de **développement** de Laravel (`php artisan serve`), pas un serveur de production ;
- un seul fichier de 1 Mo, et 10 utilisateurs : une montée à 50 ou 100 utilisateurs et des fichiers plus gros
  (100 Mo, 1 Go) seraient les prochains tests ;
- l'upload n'est mesuré qu'une fois (dans le `setup`).

## 4. Pistes d'optimisation

| Piste                                                       | Gain attendu                                                        | Contrepartie                                |
| ----------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------- |
| Serveur de production (Nginx + PHP-FPM, ou Laravel Octane)  | plus de requêtes traitées en parallèle                              | configuration à prévoir pour le déploiement |
| Garder bcrypt, mais limiter le nombre d'essais (`throttle`) | protège contre la force brute **et** contre la surcharge du serveur | — (voir `SECURITY.md`)                      |
| Index sur `token` (déjà en place, index unique)             | recherche du fichier rapide, même avec beaucoup de fichiers         | —                                           |
| Stockage objet (S3) et liens de téléchargement signés       | le serveur PHP n'envoie plus les gros fichiers lui-même             | service externe, coût                       |
| Suppression des fichiers expirés                            | moins de place disque utilisée                                      | évolution prévue après le MVP               |

## 5. Front-end

Poids de l'application React construite (`npm run build`) :

| Fichier        | Taille | Compressé (gzip) |
| -------------- | ------ | ---------------- |
| JavaScript     | 290 Ko | **90 Ko**        |
| CSS (Tailwind) | 18 Ko  | **4,6 Ko**       |
| HTML           | 0,9 Ko | 0,5 Ko           |

Moins de **100 Ko** compressés au total : le chargement est rapide, même sur une connexion lente.
Tailwind ne garde que les classes réellement utilisées, ce qui explique le faible poids du CSS.
