# DataShare

Prototype (MVP) d'une plateforme de **transfert sécurisé de fichiers** pour les freelances et les petites entreprises : un utilisateur connecté dépose un fichier et obtient un **lien de téléchargement temporaire** à partager.

Projet réalisé dans le cadre de la formation OpenClassrooms « Pilotez le développement d'une solution informatique ».

## Stack technique

| Brique | Technologie |
| --- | --- |
| Front-end | React + TypeScript (Vite), React Router, Tailwind CSS |
| Back-end | Laravel (API REST, PHP) |
| Base de données | MongoDB (package `mongodb/laravel-mongodb`) |
| Stockage des fichiers | Système de fichiers local (`backend/storage`) |
| Environnement | Docker via Laravel Sail |

## Organisation du dépôt

```
DataShare/
├── backend/          API Laravel (Sail + MongoDB)
├── frontend/         Application React + Vite (tests Vitest et Cypress)
├── perf/             Script du test de charge k6
├── docs/             Architecture, modèle de données, contrat OpenAPI,
│                     documentation technique, collection Postman, capture de couverture
├── TESTING.md        Plan de tests et résultats
├── SECURITY.md       Scans de sécurité et protections
├── PERF.md           Test de charge et logs structurés
├── MAINTENANCE.md    Mise à jour des dépendances
└── REVUE-IA.md       Revue du code écrit par l'IA
```

## Documentation de conception

- Schéma d'architecture : [docs/architecture.png](docs/architecture.png)
- Modèle de données (diagramme de classes UML) : [docs/modele-donnees.png](docs/modele-donnees.png)
- Contrat d'interface OpenAPI : [docs/openapi.yaml](docs/openapi.yaml) (à ouvrir dans [Swagger Editor](https://editor.swagger.io/))
- Collection Postman pour essayer l'API : [docs/postman](docs/postman)
- Documentation technique complète : [docs/Documentation-technique-DataShare.odt](docs/Documentation-technique-DataShare.odt)

## Qualité

| Document | Contenu |
| --- | --- |
| [TESTING.md](TESTING.md) | Plan de tests, tests unitaires, d'intégration et end-to-end, couverture (99,2 % du back) |
| [SECURITY.md](SECURITY.md) | Scans `composer audit` et `npm audit`, décisions, protections de l'application, limites connues |
| [PERF.md](PERF.md) | Test de charge k6 sur le téléchargement, logs structurés JSON, poids du front |
| [MAINTENANCE.md](MAINTENANCE.md) | Procédure et fréquence des mises à jour, correction de bugs |
| [REVUE-IA.md](REVUE-IA.md) | Revue technique du code écrit par l'IA (US authentification) : méthode, grille, anomalies corrigées, bilan |

## Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) démarré
- [Node.js](https://nodejs.org/) 20.19 ou plus récent, avec npm
- Git

Pas besoin d'installer PHP, Composer ni MongoDB : ils tournent dans les conteneurs Docker.

## Installation

### 1. Cloner le dépôt

```bash
git clone https://github.com/JuS1302/DataShare.git
cd DataShare
```

### 2. Back-end (Laravel + MongoDB)

```bash
cd backend

# Copier la configuration d'exemple
cp .env.example .env

# Installer les dépendances PHP avec Composer, dans un conteneur Docker
# (l'extension MongoDB est présente dans le conteneur Sail, d'où l'option --ignore-platform-req)
docker run --rm -u "$(id -u):$(id -g)" -v "$(pwd):/app" -w /app composer:2 \
  composer install --ignore-platform-req=ext-mongodb

# Démarrer les conteneurs (PHP + MongoDB)
./vendor/bin/sail up -d

# Générer la clé de l'application et la clé secrète des JWT
./vendor/bin/sail artisan key:generate
./vendor/bin/sail artisan jwt:secret

# Configurer la base MongoDB : collections et index
./vendor/bin/sail artisan migrate
```

L'API répond sur http://localhost:8000 (la route http://localhost:8000/up renvoie 200 si tout va bien).

La taille maximale d'un fichier (1 Go) est réglée dans `backend/docker/php.ini`, chargé automatiquement par le conteneur (voir `compose.yaml`) : rien à faire.

### Script de configuration de la base

Le script est composé de migrations Laravel, dans `backend/database/migrations/`. Avec MongoDB, elles créent les collections et leurs index (les champs sont écrits par les modèles) :

| Collection | Index |
| --- | --- |
| `users` | `email` (unique) |
| `files` | `token` (unique), `user_id`, `expires_at` |

Pour repartir d'une base vide : `./vendor/bin/sail artisan migrate:fresh` (efface toutes les données).

Pour repartir d'une base remplie de données de test : `./vendor/bin/sail artisan migrate:fresh --seed`. Cette commande efface les données, puis crée 10 utilisateurs fictifs et un compte fixe pour se connecter en développement (`test@example.com` / `password`).

### 3. Front-end (React)

```bash
cd frontend
npm install
npm run dev
```

L'application s'ouvre sur http://localhost:5173. En développement, Vite transmet les appels `/api` à l'API Laravel (proxy configuré dans `frontend/vite.config.ts`) : le back doit donc être démarré.

| Écran | Adresse | Accès |
| --- | --- | --- |
| Accueil | `/` | public |
| Connexion | `/login` | public |
| Création de compte | `/register` | public |
| Téléversement d'un fichier | `/upload` | connecté |
| Mes fichiers (historique) | `/files` | connecté |
| Téléchargement par lien | `/download/<token>` | public (le lien suffit) |

Un visiteur non connecté qui ouvre `/upload` ou `/files` est renvoyé vers la page de connexion.

## Guide d'utilisation

1. **Créer un compte** : « Se connecter » → « Créer un compte », puis prénom, nom, email et mot de passe (8 caractères minimum, à saisir deux fois).
2. **Se connecter** avec cet email et ce mot de passe. En développement, le compte `test@example.com` / `password` existe après `migrate:fresh --seed`.
3. **Téléverser un fichier** (1 Go maximum ; `.exe`, `.bat`, `.sh`… refusés) :
   - choisir la durée de validité du lien (1 à 7 jours, 7 par défaut) ;
   - ajouter un mot de passe si besoin (6 caractères minimum) ;
   - cliquer sur « Téléverser » : le **lien de téléchargement** s'affiche, à copier et à partager.
4. **Partager le lien** : le destinataire l'ouvre **sans compte**, voit le nom, la taille et la date d'expiration du fichier, saisit le mot de passe s'il y en a un, puis télécharge.
5. **Consulter « Mes fichiers »** : tous ses fichiers, du plus récent au plus ancien, avec les onglets Tous / Actifs / Expiré. Un fichier expiré reste affiché, mais son lien ne fonctionne plus.
6. **Supprimer un fichier** depuis « Mes fichiers » (avec confirmation) : il est effacé du disque et de la base, et son lien ne fonctionne plus.

## Tests

Le détail (plan de tests, résultats) est dans [TESTING.md](TESTING.md).

| Tests | Commande | Depuis |
| --- | --- | --- |
| Back : tests unitaires et d'intégration (PHPUnit) | `./vendor/bin/sail artisan test` | `backend/` |
| Back : avec la couverture | `./vendor/bin/sail artisan test --coverage` | `backend/` |
| Front : tests unitaires (Vitest) | `npm test` | `frontend/` |
| End-to-end (Cypress), dans le terminal | `npm run cy:run` | `frontend/` |
| End-to-end (Cypress), navigateur visible | `npm run cy:open` | `frontend/` |
| Test de charge (k6) | `k6 run perf/k6-download.js` | racine |

Les tests PHPUnit utilisent une base séparée (`testing`) : ils ne touchent pas aux données de `datashare`.
Les tests Cypress et k6 demandent que l'API et le front soient démarrés, avec le compte de test (`migrate:fresh --seed`).

## Utilisation au quotidien

| Action | Commande (depuis `backend/`) |
| --- | --- |
| Démarrer le back | `./vendor/bin/sail up -d` |
| Arrêter le back | `./vendor/bin/sail stop` |
| Lancer une commande Artisan | `./vendor/bin/sail artisan <commande>` |
| Lancer une commande Composer | `./vendor/bin/sail composer <commande>` |
| Voir l'état des migrations | `./vendor/bin/sail artisan migrate:status` |

Le front se lance avec `npm run dev` depuis `frontend/`.

## Variables d'environnement principales (`backend/.env`)

| Variable | Valeur | Rôle |
| --- | --- | --- |
| `APP_PORT` | `8000` | Port de l'API sur la machine |
| `DB_CONNECTION` | `mongodb` | Connexion utilisée par Laravel |
| `MONGODB_URI` | `mongodb://mongodb:27017` | Adresse de MongoDB (nom du conteneur) |
| `MONGODB_DATABASE` | `datashare` | Nom de la base |
| `VITE_PORT` | `5174` | Port Vite interne de Laravel, pour laisser le 5173 au front |
| `JWT_SECRET` | générée par `jwt:secret` | Clé secrète qui signe les JWT (jamais versionnée) |
| `JWT_TTL` | `60` | Durée de validité d'un JWT, en minutes (champ `exp` du token) |

## Comment le socle a été créé

Historique des actions réalisées pour initialiser le projet (étape « socle technique ») :

**Dépôt Git et GitHub**
- `git init -b main` : création du dépôt local
- `.gitignore` : fichiers à ne pas partager (`.env`, `vendor/`, `node_modules/`…)
- 3 commits conventionnels : `docs`, `chore(backend)`, `chore(frontend)`
- `gh repo create DataShare --public --push` : création du dépôt GitHub et envoi des commits

**Back-end Laravel + MongoDB dans Docker**
- `composer create-project laravel/laravel backend`, lancé dans un conteneur Docker
- `composer require laravel/sail --dev` : ajout de Sail
- `php artisan sail:install --with=mongodb` : création de `compose.yaml` (conteneurs PHP + MongoDB)
- `.env` : nom DataShare, port 8000, base `datashare`
- `sail up -d` : démarrage des conteneurs
- `sail composer require mongodb/laravel-mongodb` : connexion de Laravel à MongoDB
- `config/database.php` : ajout de la connexion `mongodb`
- Vérification : l'API répond sur `localhost:8000` et MongoDB répond au « ping »

**Front-end React**
- `npm create vite@latest frontend -- --template react-ts` : création du projet React + TypeScript
- `npm install` : installation des dépendances
- `npm run build` : vérification que le projet compile

## Utilisation de l'IA

Le développement est assisté par un copilote IA (Claude Code), sous ma supervision : chaque usage est tracé dans un journal (demande, résultat, ce que j'en ai fait, vérification). Conformément aux consignes, le code d'une seule User Story est confié à l'IA : **l'authentification** (US03 Inscription et US04 Connexion). Ses commits sont identifiés par `feat(ai)` et `fix(ai)`. Ma revue de ce code est détaillée dans [REVUE-IA.md](REVUE-IA.md).
