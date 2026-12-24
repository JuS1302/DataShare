/**
 * Parcours 1 (US03 + US04) : créer un compte, puis se connecter avec.
 * Un email différent à chaque lancement : sinon « email déjà utilisé » la 2e fois.
 */
describe('Inscription puis connexion', () => {
  it('crée un compte et se connecte avec', () => {
    const email = `cypress-${Date.now()}@example.com`
    const password = 'motdepasse123'

    // 1. Inscription : on remplit le formulaire comme un utilisateur
    cy.visit('/register')
    cy.get('input[placeholder="Saisissez votre prénom..."]').type('Cypress')
    cy.get('input[placeholder="Saisissez votre nom..."]').type('Test')
    cy.get('input[placeholder="Saisissez votre email..."]').type(email)
    cy.get('input[placeholder="Saisissez votre mot de passe..."]').type(password)
    cy.get('input[placeholder="Saisissez-le à nouveau"]').type(password)
    cy.contains('button', 'Créer mon compte').click()

    // 2. Vérifier : on arrive sur la connexion, avec le message de succès
    cy.location('pathname').should('eq', '/login')
    cy.contains('Compte créé ! Tu peux maintenant te connecter.')

    // 3. Connexion avec le compte qu'on vient de créer
    cy.get('input[placeholder="Saisissez votre email..."]').type(email)
    cy.get('input[placeholder="Saisissez votre mot de passe..."]').type(password)
    cy.contains('button', 'Connexion').click()

    // 4. Vérifier : retour à l'accueil, connectée (« Mon espace » remplace « Se connecter »)
    cy.location('pathname').should('eq', '/')
    cy.contains('Mon espace')
    cy.contains('Se connecter').should('not.exist')
  })

  it('refuse un mauvais mot de passe', () => {
    cy.visit('/login')
    cy.get('input[placeholder="Saisissez votre email..."]').type('test@example.com')
    cy.get('input[placeholder="Saisissez votre mot de passe..."]').type('mauvais-mot-de-passe')
    cy.contains('button', 'Connexion').click()

    // On reste sur la page, avec un message d'erreur
    cy.location('pathname').should('eq', '/login')
    cy.get('[role="alert"]').should('be.visible')
  })
})
