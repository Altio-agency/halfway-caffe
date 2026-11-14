const legal = {
  eyebrow: 'Legal', banner: "General template, provided for information only. It is not legal advice and must be reviewed by a qualified professional before publication.", updated: 'Last updated: {date}', inEnglish: 'This text is shown in English until it is translated and reviewed.', onThisPage: 'On this page', other: 'Other legal pages',
  prefs: { t: 'Cookies and storage', essential: 'Essential', essentialD: 'Language, bag, recent order and this choice. Always on.', analytics: 'Analytics', analyticsD: 'Privacy-friendly visit counts. Off until you accept.', maps: 'Maps', mapsD: 'Loads an interactive map from a third party. Off until you accept.', save: 'Save my choices', saved: 'Choices saved.', acceptAll: 'Accept all', rejectAll: 'Essential only' },
  req: {
    t: 'Ask about your data', lead: 'Tell us what you need. We confirm it is you by WhatsApp, then reply within 30 days.', kind: 'What would you like?', export: 'A copy of my data', del: 'Delete my data', fix: 'Correct my data', object: 'Stop using my data for the club',
    phone: 'Phone number used with halfway', email: 'Email (optional)', details: 'Details (optional)', send: 'Send request', ok: 'Request received. We will confirm by WhatsApp.', errPhone: 'Enter a valid Moroccan mobile number.',
  },
} as const;
export default legal;
