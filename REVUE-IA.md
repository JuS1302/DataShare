# REVUE-IA.md — Revue technique du code écrit par l'IA

Ce rapport présente **ma revue** du code produit par le copilote IA (Claude Code) : ce qui a été relu,
comment, ce qui a été trouvé et corrigé, et mon bilan.

## 1. Périmètre

Conformément aux consignes, une seule User Story a été confiée à l'IA : **l'authentification**
(US03 Inscription et US04 Connexion). Le reste du code (US01, US02, US05, US06) est écrit par moi.

| Commit | Date | Contenu | Fichiers principaux |
| --- | --- | --- | --- |
| `957af33` feat(ai) | 13/12/2026 | Installation et configuration du JWT | `config/jwt.php`, `config/auth.php`, `.env.example` |
| `6fbb72b` feat(ai) | 13/12/2026 | Modèles User et File pour MongoDB | `app/Models/User.php`, `app/Models/File.php` |
| `bf1464b` feat(ai) | 13/12/2026 | Inscription et connexion par l'API | `AuthController.php`, `RegisterRequest.php`, `LoginRequest.php`, `UserResource.php`, `routes/api.php` |
| `87fd470` feat(ai) | 13/12/2026 | Pages Inscription et Connexion du front | `RegisterPage.tsx`, `LoginPage.tsx`, `AuthContext.tsx`, `services/api.ts`, `services/auth.ts`, `AuthCard.tsx`, `TextField.tsx`, `Layout.tsx` |
| `abd156d` fix(ai) | 13/12/2026 | Correction après revue : 401 au lieu d'une redirection | `bootstrap/app.php` |

Les commits de l'IA sont identifiables par leur préfixe `feat(ai)` / `fix(ai)` et la mention « (IA) ».

## 2. Méthode de revue

1. **Relecture fichier par fichier**, en demandant à l'IA d'expliquer chaque partie (rôle du fichier, choix du paquet JWT, champs `exp` et `sub` du token, `create` et `attempt`).
2. **Vérification du comportement** avec de vraies requêtes HTTP : inscription (201), email déjà pris (422), données invalides (422), connexion (200 + JWT), mauvais mot de passe (401), champ en trop (`is_admin`) ignoré, accès sans JWT (401).
3. **Contrôle de la sécurité et de la cohérence** avec le reste du projet : mots de passe, données renvoyées, secrets, style du code ; puis ajout de tests automatiques pour figer ce comportement.

Chaque étape est tracée dans le Journal de l'IA (Notion) : ma demande, ce que l'IA a produit,
ce que j'en ai fait et comment je l'ai vérifié.

## 3. Grille de revue

| Critère | Constat | Verdict |
| --- | --- | --- |
| Mots de passe | Hashés et salés avec bcrypt (cast `hashed` du modèle `User`) ; jamais renvoyés par l'API (`#[Hidden]`, `UserResource`) | ✅ |
| Validation des données | `RegisterRequest` : prénom, nom, email au bon format et unique, mot de passe de 8 caractères minimum et confirmé ; erreurs 422 avec un message par champ | ✅ |
| Assignation de masse | Seuls les champs `#[Fillable]` sont enregistrés : un champ en trop (`is_admin`) est ignoré | ✅ |
| JWT | Guard `api` avec le driver `jwt` ; clé secrète dans `.env` (jamais versionnée) ; durée de validité 60 min (`JWT_TTL`) | ✅ |
| Réponses de l'API | Un visiteur sans JWT était **redirigé** vers une page de connexion web qui n'existe pas, au lieu de recevoir une erreur 401 en JSON | ❌ corrigé (`abd156d`) |
| Stockage du JWT côté front | Le JWT est gardé dans le `localStorage` du navigateur : simple, mais lisible par un script en cas de faille XSS | ⚠️ accepté pour le MVP (voir `SECURITY.md`) |
| Organisation du code front | Appels à l'API isolés dans `services/`, état de connexion partagé par un contexte React (`AuthContext`), composants réutilisables (`AuthCard`, `TextField`) | ✅ |
| Gestion des erreurs côté front | Erreurs de l'API transformées en messages lisibles ; erreurs de validation affichées sous chaque champ ; message si l'API ne répond pas | ✅ |
| Lisibilité | Code commenté (chaque fonction), noms clairs, en accord avec les conventions de Laravel et de React | ✅ |
| Tests | Code vérifié à la main à la livraison (requêtes HTTP réelles), puis couvert par 8 tests d'intégration (`AuthTest.php`) et un parcours Cypress (`auth.cy.ts`) | ✅ |

Légende : ✅ conforme · ⚠️ accepté avec une réserve · ❌ corrigé

## 4. Anomalies trouvées et corrections

| Anomalie | Impact | Correction | Commit |
| --- | --- | --- | --- |
| Redirection d'un visiteur non connecté vers une route `login` inexistante | Erreur « route login introuvable » au lieu d'une réponse 401 claire pour le front | `redirectGuestsTo(fn () => null)` : l'API répond 401 en JSON | `abd156d` fix(ai) |
| Espace après le `!` dans `if (! $token)` | Style différent du reste du projet | Style harmonisé : `if (!$token)` | `fb192c0` style |
| Vérification de connexion à répéter dans chaque page protégée | Code dupliqué, risque d'oubli sur une nouvelle page | Composant `ProtectedRoute` qui protège toutes les pages d'un coup | `d66cd0c` refactor |

## 5. Bilan

**Ce que l'IA a bien fait :** un code structuré selon les conventions de Laravel et de React (validation séparée, ressources JSON, services, contexte), sécurisé sur l'essentiel (bcrypt, champs masqués, `Fillable`) et commenté, livré rapidement.

**Ce que j'ai dû surveiller :** les cas propres à une API utilisée par un front séparé (la redirection au lieu d'un 401), et la cohérence de style avec le reste du projet.

**Ce que je ferais différemment :** préciser dès la demande que l'API doit toujours répondre en JSON.

**Conclusion :** le code de l'US authentification est validé après revue et corrections. Il est couvert
par 8 tests d'intégration et un parcours end-to-end, tous verts. La réserve restante (JWT dans le
`localStorage`) est documentée dans `SECURITY.md`, avec l'amélioration prévue.
