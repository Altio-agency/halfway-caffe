const common = {
  brand: 'halfway',
  nav: { menu: 'Menu', lunch: 'Lunch', club: 'Club', beans: 'Beans', visit: 'Visit', story: 'Our story', journal: 'Journal', faq: 'FAQ', cuppings: 'Cuppings', gift: 'Gift cards', book: 'Book a table', contact: 'Contact' },
  utility: { open: 'Open now', until: 'until {time}', pickup: 'Pickup ready in ~{n} min', address: '12 Rue de la Liberté, Tangier', closed: 'Closed now' },
  header: { clubSignIn: 'Club sign in', bag: 'Your bag', menuOpen: 'Open menu', menuClose: 'Close menu', skip: 'Skip to content', language: 'Language' },
  bag: { title: 'Your bag', empty: 'Your bag is empty.', emptyHint: 'Add a coffee or a sandwich to start.', subtotal: 'Subtotal', vat: 'VAT included', checkout: 'Choose pickup time', remove: 'Remove', continue: 'Keep browsing', payNote: 'You pay when you collect. We never ask for a card.', close: 'Close bag', qty: 'Quantity', items: '{n} items', item: '1 item' },
  ui: { add: 'Add', added: 'Added', notify: 'Notify me', soldOut: 'Sold out', left: '{n} left', new: 'New', today: 'Today only', seeAll: 'See all', learnMore: 'Learn more', send: 'Send', join: 'Join', back: 'Back', next: 'Next', confirm: 'Confirm', cancel: 'Cancel', close: 'Close', mad: 'MAD', min: 'min', from: 'from', free: 'Free', required: 'Required', optional: 'optional', demo: 'Demo mode: nothing is sent or saved on a server yet.', backTop: 'Back to top', loading: 'Loading', yes: 'Yes', no: 'No' },
  footer: {
    blurb: 'Specialty coffee and sandwiches, halfway between two continents. Roasted in Tangier.',
    newsletter: 'Your email address',
    newsletterBtn: 'Join the list',
    newsletterNote: 'One email a week at most: the new batch and what is on at the bar.',
    visit: 'Visit', explore: 'Explore', company: 'Company', legal: 'Legal',
    hours: 'Mon to Thu 07:30 to 22:00', hours2: 'Fri to Sun until 23:00', nextRoast: 'Next roast', nextRoastValue: 'Tue 07:00, batch 32',
    concept: 'Concept case study. Built with Altio.', rights: '© 2026 halfway.', payPickup: 'Pay at pickup', payCod: 'Cash on delivery',
    ourStory: 'Our story', journal: 'Journal', jobs: 'Jobs', press: 'Press', wholesale: 'Wholesale', faq: 'FAQ', contact: 'Visit and contact', cuppings: 'Cuppings', giftCards: 'Gift cards', club: 'The halfway club',
    privacy: 'Privacy policy', terms: 'Terms of use', sale: 'Terms of sale', cookies: 'Cookie policy', allergens: 'Allergens and food safety', a11y: 'Accessibility', legalNotice: 'Legal notice', choices: 'Your privacy choices',
  },
  consent: { title: 'Cookies, kept simple', text: 'We only use what the site needs to work. Optional analytics and the map stay off unless you say yes.', accept: 'Accept all', essential: 'Essential only', prefs: 'Choose' },
  days: { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' },
  seo: { siteName: 'halfway · specialty coffee and sandwiches, Tangier' },
} as const;
export default common;
