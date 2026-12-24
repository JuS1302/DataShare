/**
 * Configuration de Cypress (tests end-to-end).
 * Le front (npm run dev) et l'API (sail up) doivent tourner avant de lancer les tests.
 */
import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    // Adresse du front : cy.visit('/login') ouvre http://localhost:5173/login
    baseUrl: 'http://localhost:5173',
    // Les scénarios sont rangés dans cypress/e2e et finissent par .cy.ts
    specPattern: 'cypress/e2e/**/*.cy.ts',
    // Pas de fichier de commandes partagées pour l'instant
    supportFile: false,
    // Pas de vidéo ni de capture automatique (on garde le dépôt léger)
    video: false,
    screenshotOnRunFailure: false,
  },
})
