/**
 * Parcours 3 (US01 + US02) : un fichier protégé est envoyé,
 * puis téléchargé par un destinataire SANS compte, grâce au lien et au mot de passe.
 */
describe('Téléchargement par lien', () => {
  it('refuse un mauvais mot de passe, puis télécharge avec le bon', () => {
    const fileName = `cypress-${Date.now()}.txt`
    const content = 'Contenu secret'

    // 1. Julie se connecte et envoie un fichier protégé par « secret1 »
    cy.visit('/login')
    cy.get('input[placeholder="Saisissez votre email..."]').type('test@example.com')
    cy.get('input[placeholder="Saisissez votre mot de passe..."]').type('password')
    cy.contains('button', 'Connexion').click()
    cy.location('pathname').should('eq', '/')

    cy.visit('/upload')
    cy.get('input[type="file"]').selectFile(
      { contents: Cypress.Buffer.from(content), fileName },
      { force: true },
    )
    cy.get('input[placeholder="Optionnel"]').type('secret1')
    cy.contains('button', 'Téléverser').click()

    // On garde l'adresse du lien sous le nom « lien »
    cy.contains('a', '/download/').invoke('attr', 'href').as('lien')

    // 2. Paul n'a pas de compte : on efface la connexion de Julie
    cy.clearLocalStorage()

    // 3. Paul ouvre le lien : il voit le nom du fichier, et le bouton est grisé
    cy.get('@lien').then((url) => cy.visit(String(url)))
    cy.contains(fileName)
    cy.contains('button', 'Télécharger').should('be.disabled')

    // 4. Mauvais mot de passe → message d'erreur
    cy.get('input[placeholder="Saisissez le mot de passe..."]').type('faux-mot-de-passe')
    cy.contains('button', 'Télécharger').click()
    cy.contains('Mot de passe incorrect.')

    // 5. Bon mot de passe → le fichier est téléchargé, avec le bon contenu
    cy.get('input[placeholder="Saisissez le mot de passe..."]').clear().type('secret1')
    cy.contains('button', 'Télécharger').click()
    cy.readFile(`cypress/downloads/${fileName}`).should('eq', content)

    // 6. Nettoyage : on supprime le fichier de test directement par l'API
    //    (cy.request envoie une requête HTTP, sans passer par les écrans)
    cy.request('POST', '/api/auth/login', { email: 'test@example.com', password: 'password' })
      .its('body.access_token')
      .then((jwt) => {
        const headers = { Authorization: `Bearer ${jwt}`, Accept: 'application/json' }
        cy.request({ url: '/api/files', headers })
          .its('body.data')
          .then((files: { id: string; original_name: string }[]) => {
            const uploaded = files.find((file) => file.original_name === fileName)
            cy.request({ method: 'DELETE', url: `/api/files/${uploaded?.id}`, headers })
              .its('status')
              .should('eq', 204)
          })
      })
  })
})
