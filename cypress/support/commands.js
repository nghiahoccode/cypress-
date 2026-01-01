// cypress/support/commands.js

Cypress.Commands.add('setUser', (user) => {
  cy.window().then(win => {
    if (user) win.localStorage.setItem('currentUser', JSON.stringify(user))
    else win.localStorage.removeItem('currentUser')
  })
})

Cypress.Commands.add('setCart', (items) => {
  cy.window().then(win => {
    if (items) win.localStorage.setItem('cart', JSON.stringify(items))
    else win.localStorage.removeItem('cart')
  })
})

Cypress.Commands.add('clearOrders', () => {
  cy.window().then(win => win.localStorage.removeItem('orders'))
})

Cypress.Commands.add('getOrders', () => {
  return cy.window().then(win => JSON.parse(win.localStorage.getItem('orders') || '[]'))
})
