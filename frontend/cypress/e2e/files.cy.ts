/**
 * Parcours 2 (US01, US05, US06) : se connecter, envoyer un fichier,
 * le retrouver dans « Mes fichiers », puis le supprimer.
 */
describe('Upload puis suppression', () => {
  it('envoie un fichier, le voit dans Mes fichiers, puis le supprime', () => {
    // Un nom différent à chaque lancement, pour le retrouver sans confusion
    const fileName = `cypress-${Date.now()}.txt`

    // 1. Connexion avec le compte de test
    cy.visit('/login')
    cy.get('input[placeholder="Saisissez votre email..."]').type('test@example.com')
    cy.get('input[placeholder="Saisissez votre mot de passe..."]').type('password')
    cy.contains('button', 'Connexion').click()
    cy.location('pathname').should('eq', '/')

    // 2. Upload d'un petit fichier texte fabriqué dans le test
    cy.visit('/upload')
    cy.get('input[type="file"]').selectFile(
      { contents: Cypress.Buffer.from('Bonjour DataShare'), fileName },
      { force: true },
    )
    cy.contains('button', 'Téléverser').click()
    cy.contains(`Félicitations, ton fichier « ${fileName} » est en ligne !`)
    cy.contains('a', '/download/') // le lien de téléchargement est affiché

    // 3. Le fichier apparaît dans « Mes fichiers »
    cy.visit('/files')
    cy.contains('li', fileName).should('be.visible')

    // 4. Suppression : on répond « OK » à la fenêtre de confirmation
    cy.on('window:confirm', () => true)
    cy.contains('li', fileName).within(() => {
      cy.contains('button', 'Supprimer').click()
    })
    cy.contains('li', fileName).should('not.exist')
  })
})
