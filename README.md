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
├── backend/    API Laravel (Sail + MongoDB)
├── frontend/   Application React + Vite
└── docs/       Architecture, modèle de données, contrat OpenAPI
```

## Documentation de conception

- Schéma d'architecture : [docs/architecture.png](docs/architecture.png)
- Modèle de données (diagramme de classes UML) : [docs/modele-donnees.png](docs/modele-donnees.png)
- Contrat d'interface OpenAPI : [docs/openapi.yaml](docs/openapi.yaml) (à ouvrir dans [Swagger Editor](https://editor.swagger.io/))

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

Écrans disponibles : accueil (`/`), connexion (`/login`), création de compte (`/register`).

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

Le développement est assisté par un copilote IA (Claude Code), sous ma supervision : chaque usage est tracé dans un journal (demande, résultat, ce que j'en ai fait, vérification). Conformément aux consignes, le code d'une seule User Story est confié à l'IA ; ses commits sont identifiés par `feat(ai)`.
