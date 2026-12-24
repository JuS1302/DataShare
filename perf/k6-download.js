// Test de charge k6 : téléchargement d'un fichier par lien (US02), parcours le plus utilisé.
// Lancer depuis la racine du dépôt (API démarrée) : k6 run perf/k6-download.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const API = 'http://localhost:8000/api';
const PASSWORD = 'secret1';

// Charge : monte à 10 utilisateurs en 10 s, reste à 10 pendant 30 s, redescend en 10 s
export const options = {
  stages: [
    { duration: '10s', target: 10 },
    { duration: '30s', target: 10 },
    { duration: '10s', target: 0 },
  ],
  // Objectifs : 95 % des requêtes en moins de 1 s, moins de 1 % d'erreurs
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed: ['rate<0.01'],
  },
};

// Contenu du fichier de test : 1 Mo
const content = 'x'.repeat(1024 * 1024);

/**
 * Avant le test (une seule fois) : connexion avec le compte de test et upload d'un fichier protégé.
 * Renvoie le JWT, l'id et le token du lien aux utilisateurs virtuels.
 */
export function setup() {
  const login = http.post(`${API}/auth/login`, JSON.stringify({ email: 'test@example.com', password: 'password' }), {
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  });
  const jwt = login.json('access_token');

  const upload = http.post(
    `${API}/files`,
    { file: http.file(content, 'k6-perf.txt', 'text/plain'), expiration_days: '1', password: PASSWORD },
    { headers: { Authorization: `Bearer ${jwt}`, Accept: 'application/json' } },
  );
  check(upload, { 'upload : 201': (r) => r.status === 201 });

  // Le token du lien est la fin de download_url (http://localhost:5173/download/<token>)
  return { jwt, id: upload.json('id'), token: upload.json('download_url').split('/').pop() };
}

/**
 * Ce que fait chaque utilisateur virtuel, en boucle : ouvrir le lien, puis télécharger avec le mot de passe.
 */
export default function (data) {
  const info = http.get(`${API}/download/${data.token}`, {
    headers: { Accept: 'application/json' },
    tags: { etape: 'infos' },
  });
  check(info, { 'infos : 200': (r) => r.status === 200 });

  const file = http.post(`${API}/download/${data.token}`, JSON.stringify({ password: PASSWORD }), {
    headers: { 'Content-Type': 'application/json' },
    tags: { etape: 'telechargement' },
  });
  check(file, {
    'téléchargement : 200': (r) => r.status === 200,
    'téléchargement : 1 Mo reçu': (r) => r.body.length === content.length,
  });

  sleep(1); // un vrai utilisateur ne clique pas en continu
}

/**
 * Après le test : suppression du fichier, pour ne rien laisser dans la base.
 */
export function teardown(data) {
  http.del(`${API}/files/${data.id}`, null, { headers: { Authorization: `Bearer ${data.jwt}`, Accept: 'application/json' } });
}
