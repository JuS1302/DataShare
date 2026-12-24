# MAINTENANCE.md — Maintenir DataShare

Ce document explique comment **garder DataShare à jour et en bon état** : mise à jour des dépendances,
correction d'un bug, et tâches régulières.

## 1. Comprendre les numéros de version

Les paquets suivent la convention **SemVer** : `MAJEUR.MINEUR.CORRECTIF` (ex. Laravel `13.49.0`).

| Type de mise à jour | Exemple | Contenu | Risque |
| --- | --- | --- | --- |
| **Correctif** (patch) | `8.2.1` → `8.2.2` | corrections de bugs et de failles | très faible |
| **Mineure** (minor) | `13.46` → `13.49` | nouvelles fonctions, compatibles avec l'existant | faible |
| **Majeure** (major) | `12.5` → `13.5` | changements qui peuvent **casser** le code existant | élevé : lire le guide de migration |

Dans `package.json` et `composer.json`, le `^` (ex. `"react": "^19.3.1"`) autorise les mises à jour
mineures et correctifs, mais **pas** les majeures ; le `~` (ex. `"typescript": "~7.0.2"`) n'autorise que les correctifs. Les fichiers `package-lock.json` et `composer.lock`
gardent les **versions exactes** installées : ils sont versionnés pour que tout le monde ait les mêmes.

## 2. Procédure de mise à jour des dépendances

### Étape 1 — Repérer les failles et les paquets périmés

| Partie | Failles | Paquets périmés | Depuis |
| --- | --- | --- | --- |
| Back-end | `./vendor/bin/sail composer audit` | `./vendor/bin/sail composer outdated --direct` | `backend/` |
| Front-end | `npm audit` | `npm outdated` | `frontend/` |

### Étape 2 — Mettre à jour sur une branche dédiée

```bash
git switch -c chore/mise-a-jour-dependances
```

| Partie | Correctifs et mineures | Une majeure (au cas par cas) |
| --- | --- | --- |
| Back-end | `./vendor/bin/sail composer update` | modifier la version dans `composer.json`, puis `./vendor/bin/sail composer update <paquet>` |
| Front-end | `npm update` | `npm install <paquet>@latest` |

Pour une version **majeure** : lire d'abord les notes de version (*changelog*) et le guide de migration,
et mettre à jour **un paquet à la fois**.

### Étape 3 — Vérifier que rien n'est cassé

Les tests sont le filet de sécurité de chaque mise à jour (voir `TESTING.md`) :

1. tests back : `./vendor/bin/sail artisan test` (35 tests) ;
2. tests unitaires du front : `npm test` (14 tests) ;
3. TypeScript et lint : `npm run build` et `npm run lint` ;
4. tests end-to-end : `npm run cy:run` (4 tests, front et API démarrés) ;
5. refaire les scans : `composer audit` et `npm audit` → 0 alerte attendue ;
6. un tour rapide dans le navigateur : connexion, upload, téléchargement.

### Étape 4 — Valider ou revenir en arrière

- **Tout est vert** : commit (`fix(deps): …` pour une faille, `chore(deps): …` sinon), push, puis fusion dans `main`.
- **Un test échoue** : corriger le code si la cause est claire ; sinon revenir en arrière :

```bash
git restore backend/composer.lock frontend/package-lock.json   # remet les anciennes versions dans les fichiers lock
./vendor/bin/sail composer install            # réinstalle les anciennes versions (back)
npm ci                                        # réinstalle les anciennes versions (front)
```

### Exemple réel (24/12/2026)

`composer audit` a signalé **29 alertes** (Symfony, Guzzle, CommonMark). Une mise à jour **mineure**
(Laravel 13.46 → 13.49, Symfony 8.2.1 → 8.2.2) les a corrigées ; les 35 tests back et les 4 tests E2E
sont restés verts → commit `fix(deps): mise à jour de Laravel et Symfony (29 alertes de sécurité)`.
Détail dans `SECURITY.md`.

## 3. Fréquence

| Quand | Quoi |
| --- | --- |
| **Dès qu'une faille est publiée** (haute ou critique) | correctif immédiat, avec la procédure ci-dessus |
| **Chaque semaine** | `composer audit` et `npm audit` |
| **Chaque mois** | correctifs et mineures (`composer update`, `npm update`) |
| **Chaque trimestre** | étudier les versions majeures (PHPUnit 13, TypeScript 7.1…) et les planifier |
| **Chaque année** | vérifier le support de PHP, Node et MongoDB (fin de vie des versions) |

Automatisation possible : **Dependabot** (GitHub) propose une pull request à chaque nouvelle version ou faille,
et une **intégration continue** (GitHub Actions) lancerait les tests sur chacune.

## 4. Risques et précautions

| Risque | Précaution |
| --- | --- |
| Une mise à jour casse une fonction | Tests automatiques (back 99 % de couverture, parcours E2E) avant tout commit |
| Une version majeure change le fonctionnement | Lire le guide de migration, une majeure à la fois, sur une branche |
| Deux paquets deviennent incompatibles | `composer update --with-all-dependencies` ; sinon garder l'ancienne version et noter pourquoi |
| Différences entre machines | Fichiers `.lock` versionnés ; PHP et MongoDB fixés par Docker (Sail) |
| Paquet abandonné par ses auteurs | Surveiller l'activité des dépendances principales ; prévoir une alternative |
| Mise à jour de la base (MongoDB) | Sauvegarde (`mongodump`) avant, et nouvelles migrations testées sur une base vide |

## 5. Corriger un bug

1. **Reproduire** le bug et noter les étapes.
2. **Écrire un test qui échoue** à cause du bug (il prouve le problème).
3. **Corriger** le code, sur une branche `fix/…`.
4. **Relancer tous les tests** : le nouveau test passe, les autres restent verts.
5. **Commit** `fix: …`, puis push.

Le test reste ensuite comme **test de non-régression** : si le bug revient un jour, il échoue.
Exemple : l'icône d'un `.jpg` envoyé avec le type générique `application/octet-stream`
(test dans `frontend/src/utils/fileIcon.test.ts`).

## 6. Autres tâches de maintenance

| Tâche | Comment |
| --- | --- |
| Fichiers expirés (conservés dans le MVP) | Surveiller la place disque (`storage/app/private/files`) ; évolution prévue : tâche planifiée de suppression |
| Sauvegardes | `mongodump` pour la base, copie du dossier `storage/app/private` pour les fichiers |
| Logs | Lire `backend/storage/logs/laravel.log` en cas d'erreur ; voir `PERF.md` pour les logs structurés |
| Secrets | Ne jamais versionner `.env` ; changer `JWT_SECRET` (`sail artisan jwt:secret`) en cas de fuite : tous les JWT deviennent invalides |

## 7. État des dépendances au 24/12/2026

Failles : **0** (`composer audit` et `npm audit`).

Mises à jour disponibles, non urgentes (aucune faille) :

| Partie | Correctifs / mineures | Majeures (à planifier) |
| --- | --- | --- |
| Back-end | `mongodb/laravel-mongodb` 5.13, `laravel/sail` 1.72, `laravel/pint` 1.33 | `phpunit/phpunit` 12 → 13 |
| Front-end | `vite` 8.4.6, `react-router-dom` 7.18.8, `@vitejs/plugin-react` 6.4, `oxlint` 1.99, `typescript` 7.1 (*) | `@vitest/coverage-v8` 4 → 5 (avec `vitest` 5) |

(*) TypeScript est fixé avec `~7.0.2` (le `~` n'autorise que les correctifs) : passer à 7.1 demande de modifier `package.json`.
