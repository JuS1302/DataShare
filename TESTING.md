# TESTING.md — Plan de tests de DataShare

Ce document décrit **ce qui est testé**, **comment**, et **comment lancer les tests**.
Les tests couvrent les 6 user stories du MVP : inscription (US03), connexion (US04), upload (US01),
téléchargement par lien (US02), historique (US05) et suppression (US06).

## 1. Stratégie : la pyramide des tests

| Niveau | Ce qu'on teste | Outil | Où | Nombre |
| --- | --- | --- | --- | --- |
| **Unitaire** | une fonction seule, sans route ni base | PHPUnit (back), Vitest (front) | `backend/tests/Unit`, `frontend/src/utils/*.test.ts` | 3 + 14 |
| **Intégration** | une route entière : validation → contrôleur → base → JSON | PHPUnit | `backend/tests/Feature` | 31 |
| **End-to-end (E2E)** | l'application complète dans un navigateur, comme un utilisateur | Cypress | `frontend/cypress/e2e` | 4 (3 parcours) |

Beaucoup de tests rapides en bas (unitaires, intégration), quelques parcours complets en haut (E2E),
plus lents mais au plus près de ce que vit l'utilisateur.

## 2. Plan de tests

| Fonctionnalité | US | Type de test | Critère d'acceptation |
| --- | --- | --- | --- |
| Inscription | US03 | Intégration, E2E | Compte créé (201), mot de passe hashé et jamais renvoyé ; email déjà pris ou données invalides → 422 |
| Connexion | US04 | Intégration, E2E | Bons identifiants → 200 + JWT ; mauvais mot de passe → 401 et message d'erreur à l'écran |
| Accès protégé | US04 | Intégration, E2E | Sans JWT ou avec un faux JWT → 401 ; déconnecté, `/upload` et `/files` → page de connexion |
| Upload | US01 | Intégration, E2E | Fichier enregistré sur le disque et en base (201), token de 32 caractères, 7 jours par défaut, lien affiché |
| Règles d'upload | US01 | Intégration | `.exe`, plus de 1 Go, durée hors 1-7 jours, mot de passe < 6 caractères → 422 ; sans JWT → 401 |
| Téléchargement : infos | US02 | Intégration | Lien valide → nom, type, taille, expiration (200), sans chemin ni mot de passe ; lien inconnu ou expiré → 404 + message clair |
| Téléchargement : fichier | US02 | Intégration, E2E | Bon mot de passe → le fichier avec son nom d'origine ; mot de passe absent ou faux → 403 ; destinataire sans compte |
| Historique | US05 | Intégration, E2E | Uniquement mes fichiers, du plus récent au plus ancien ; fichier expiré marqué `is_expired` |
| Suppression | US06 | Intégration, E2E | Mon fichier → supprimé du disque et de la base (204) ; fichier d'un autre → 403 ; inconnu → 404 |
| Statut expiré | US05 | Unitaire | `is_expired` vrai si la date est passée, faux si elle est à venir ou absente |
| Affichage | US05 | Unitaire | Taille lisible (« 2 Ko », « 2,6 Mo »), « Expire demain / dans X jours », icône selon le type du fichier |

## 3. Détail des tests

### Back-end (PHPUnit) — 36 tests, 103 vérifications

| Fichier | Tests | Contenu |
| --- | --- | --- |
| `tests/Feature/AuthTest.php` | 8 | inscription (201, 422), connexion (200 + JWT, 401, 422), `/api/me` avec et sans JWT |
| `tests/Feature/FileTest.php` | 14 | upload (201, durée, mot de passe hashé, 401, 422), liste (mes fichiers seulement, ordre, expirés), suppression (204, 403, 404, 401) |
| `tests/Feature/DownloadTest.php` | 9 | infos (200, 404 inconnu ou expiré), téléchargement (200 avec le bon contenu, 403 sans ou avec un faux mot de passe, 404 si expiré, 422 si le mot de passe n'est pas du texte) |
| `tests/Unit/FileTest.php` | 3 | `is_expired` |
| `ExampleTest.php` (Unit + Feature) | 2 | exemples fournis par Laravel |

Les tests utilisent une **base séparée `testing`** (voir `phpunit.xml`), vidée avant chaque test (`tests/TestCase.php`) :
ils ne touchent jamais la vraie base `datashare`. Le disque est remplacé par un faux (`Storage::fake()`).

> `RefreshDatabase`, l'outil habituel de Laravel, ne fonctionne pas avec MongoDB (il utilise des transactions) :
> `TestCase.php` vide donc les collections lui-même, et refuse de tourner sur une autre base que `testing`.

### Front-end, tests unitaires (Vitest) — 14 tests

| Fichier | Tests | Contenu |
| --- | --- | --- |
| `src/utils/format.test.ts` | 10 | `formatSize`, `daysUntil`, `formatExpiry` |
| `src/utils/fileIcon.test.ts` | 4 | `iconFor`, dont un **test de non-régression** : un `.jpg` envoyé avec le type générique `application/octet-stream` doit garder l'icône image |

### End-to-end (Cypress) — 3 parcours, 4 tests

| Fichier | Parcours |
| --- | --- |
| `cypress/e2e/auth.cy.ts` | Inscription → message de succès → connexion → « Mon espace » ; mauvais mot de passe → erreur |
| `cypress/e2e/files.cy.ts` | Connexion → upload → lien affiché → le fichier apparaît dans « Mes fichiers » → suppression avec confirmation → il disparaît |
| `cypress/e2e/download.cy.ts` | Upload protégé par mot de passe → destinataire sans compte ouvre le lien → bouton grisé → mauvais mot de passe → erreur → bon mot de passe → fichier reçu avec le bon contenu |

Les tests E2E passent par la vraie application et la base `datashare` :
- les parcours 2 et 3 utilisent le compte de test du seeder et **suppriment leurs fichiers** à la fin ;
- le parcours 1 crée un compte `cypress-<horodatage>@example.com` à chaque lancement.

## 4. Lancer les tests

Prérequis : l'installation du README (Docker Desktop, `sail up`, `npm install`).

| Tests | Commande (depuis) |
| --- | --- |
| Back : tous les tests | `./vendor/bin/sail artisan test` (`backend/`) |
| Back : avec la couverture | `./vendor/bin/sail artisan test --coverage` (`backend/`) |
| Back : un seul fichier | `./vendor/bin/sail artisan test --filter DownloadTest` (`backend/`) |
| Front : tests unitaires | `npm test` (`frontend/`) |
| Front : avec la couverture | `npm run test:coverage` (`frontend/`) |
| E2E : dans le terminal | `npm run cy:run` (`frontend/`) |
| E2E : navigateur visible | `npm run cy:open` (`frontend/`), puis « E2E Testing » |

Pour les tests E2E, l'API (`./vendor/bin/sail up -d`) **et** le front (`npm run dev`) doivent tourner,
avec le compte de test créé par le seeder (`test@example.com` / `password`).

## 5. Résultats et couverture

| Suite | Résultat | Couverture |
| --- | --- | --- |
| Back (PHPUnit) | 36 tests ✅ | **99,2 %** des lignes |
| Front, unitaires (Vitest) | 14 tests ✅ | 94 % des lignes de `src/utils` |
| E2E (Cypress) | 4 tests ✅ | — |

**Seuil de 70 % : atteint sur le back (99,2 %).** Seule ligne non couverte : la relation `user()` du modèle `File`.

![Couverture du back](docs/tests/couverture-back.png)

**Choix pour le front :** la couverture Vitest ne mesure que les fichiers testés unitairement (`src/utils`).
Les pages et composants React sont couverts par les **parcours E2E** (Cypress), qui les utilisent réellement
dans un navigateur. Tester chaque composant isolément (avec Testing Library) serait une évolution possible
après le MVP.

## 6. Anomalies détectées et corrigées

| Anomalie | Comment elle a été trouvée | Correction | Test qui la surveille |
| --- | --- | --- | --- |
| Un `.jpg` envoyé avec le type générique `application/octet-stream` s'affichait avec l'icône par défaut | Constatée dans l'écran « Mes fichiers » pendant son développement (23/12) | Icône choisie aussi d'après l'extension du fichier | `fileIcon.test.ts` : test de non-régression ajouté ensuite |
| Un mot de passe envoyé sous forme d'objet (`{"$ne": null}`) au téléchargement faisait planter l'API (erreur 500) | Essai d'injection pendant l'analyse de sécurité (`SECURITY.md`) | Validation : le mot de passe doit être du texte → 422 | `DownloadTest` : `test_un_mot_de_passe_qui_n_est_pas_du_texte_renvoie_422` |
| Un visiteur sans JWT était redirigé vers une page de connexion inexistante au lieu de recevoir 401 | Revue du code de l'IA (`REVUE-IA.md`) | L'API répond 401 en JSON | `AuthTest` : `test_sans_jwt_valide_l_acces_est_refuse` |

## 7. Limites et évolutions

- Les tests E2E dépendent de la base de développement : une base dédiée aux tests E2E éviterait les comptes `cypress-…`.
- Pas encore d'intégration continue : les tests pourraient être lancés automatiquement à chaque push (GitHub Actions).
- Pas de tests de composants React isolés (voir ci-dessus).
- La performance est testée à part : voir `PERF.md`.
