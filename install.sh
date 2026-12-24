#!/usr/bin/env bash
#
# Script d'installation et de déploiement local de DataShare.
# Il fait automatiquement les étapes du README : back-end (Laravel + MongoDB dans Docker) et front-end (React).
#
# Utilisation, depuis la racine du dépôt :
#   ./install.sh           installe ou met à jour le projet (sans effacer les données)
#   ./install.sh --fresh   efface la base et la remplit avec les données de test (demande confirmation)
#
# Le script peut être relancé sans risque : chaque étape déjà faite est sautée.

# Arrêter le script à la première erreur
set -euo pipefail

# Dossier du dépôt (là où se trouve ce script), pour pouvoir le lancer depuis n'importe où
ROOT="$(cd "$(dirname "$0")" && pwd)"
SAIL="./vendor/bin/sail"
FRESH=false
[ "${1:-}" = "--fresh" ] && FRESH=true

# Affiche le titre d'une étape
step() {
  echo ""
  echo "==> $1"
}

# Arrête le script avec un message d'erreur
fail() {
  echo "ERREUR : $1" >&2
  exit 1
}

# ---------------------------------------------------------------------------
step "1. Vérification des prérequis"
# ---------------------------------------------------------------------------
command -v docker >/dev/null || fail "Docker n'est pas installé (https://www.docker.com/products/docker-desktop/)."
docker info >/dev/null 2>&1 || fail "Docker Desktop n'est pas démarré."
command -v node >/dev/null || fail "Node.js n'est pas installé (version 20.19 ou plus récente)."
command -v npm >/dev/null || fail "npm n'est pas installé."
echo "Docker, Node.js $(node --version) et npm sont prêts."

# ---------------------------------------------------------------------------
step "2. Back-end : configuration (.env)"
# ---------------------------------------------------------------------------
cd "$ROOT/backend"
FIRST_INSTALL=false
if [ ! -f .env ]; then
  cp .env.example .env
  FIRST_INSTALL=true
  echo ".env créé à partir de .env.example."
else
  echo ".env existe déjà : on le garde."
fi

# ---------------------------------------------------------------------------
step "3. Back-end : dépendances PHP (Composer, dans un conteneur Docker)"
# ---------------------------------------------------------------------------
if [ ! -f vendor/bin/sail ]; then
  # L'extension MongoDB est présente dans le conteneur Sail, d'où l'option --ignore-platform-req
  docker run --rm -u "$(id -u):$(id -g)" -v "$(pwd):/app" -w /app composer:2 \
    composer install --ignore-platform-req=ext-mongodb
else
  echo "Dépendances déjà installées (dossier vendor)."
fi

# ---------------------------------------------------------------------------
step "4. Back-end : démarrage des conteneurs (PHP + MongoDB)"
# ---------------------------------------------------------------------------
$SAIL up -d

# Attendre que l'application et MongoDB répondent (30 essais, 2 secondes d'écart)
echo "Attente de MongoDB..."
tries=0
until $SAIL artisan migrate:status >/dev/null 2>&1; do
  tries=$((tries + 1))
  [ "$tries" -ge 30 ] && fail "MongoDB ne répond pas. Voir : $SAIL logs"
  sleep 2
done
echo "MongoDB répond."

# ---------------------------------------------------------------------------
step "5. Back-end : clés secrètes (APP_KEY et JWT_SECRET)"
# ---------------------------------------------------------------------------
# Les clés ne sont générées que si elles sont vides : relancer le script ne déconnecte personne
if grep -q "^APP_KEY=$" .env; then
  $SAIL artisan key:generate
else
  echo "APP_KEY existe déjà."
fi
if grep -q "^JWT_SECRET=$" .env || ! grep -q "^JWT_SECRET=" .env; then
  $SAIL artisan jwt:secret --force
else
  echo "JWT_SECRET existe déjà."
fi

# ---------------------------------------------------------------------------
step "6. Back-end : base de données (collections, index, données de test)"
# ---------------------------------------------------------------------------
if [ "$FRESH" = true ]; then
  read -r -p "Effacer TOUTES les données de la base et la remplir avec les données de test ? (o/N) " answer
  if [ "$answer" = "o" ]; then
    $SAIL artisan migrate:fresh --seed --force
  else
    echo "Base conservée."
    $SAIL artisan migrate --force
  fi
elif [ "$FIRST_INSTALL" = true ]; then
  # Première installation : base vide, on ajoute les données de test (compte test@example.com)
  $SAIL artisan migrate --seed --force
else
  # Installation existante : on applique seulement les nouvelles migrations, sans toucher aux données
  $SAIL artisan migrate --force
fi

# ---------------------------------------------------------------------------
step "7. Front-end : dépendances JavaScript (npm)"
# ---------------------------------------------------------------------------
cd "$ROOT/frontend"
# npm ci installe exactement les versions du package-lock.json
npm ci

# ---------------------------------------------------------------------------
step "Installation terminée"
# ---------------------------------------------------------------------------
echo "API : http://localhost:8000 (http://localhost:8000/up doit répondre 200)"
echo ""
echo "Pour lancer le front :"
echo "  cd frontend && npm run dev"
echo "puis ouvrir http://localhost:5173"
echo ""
echo "Compte de test (après une première installation ou --fresh) : test@example.com / password"
