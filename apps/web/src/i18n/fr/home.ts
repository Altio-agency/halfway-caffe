const home = {
  metaDescription: 'Commandez à l’avance chez halfway, bar à café de spécialité et sandwichs à Tanger. Choisissez une heure, passez, votre café est prêt. Paiement au retrait, sans carte.',
  hero: {
    eyebrow: 'Café de spécialité et sandwichs · Tanger',
    line1: 'Commandez d’avance.', line2: 'Récupérez en', mk: '8 minutes.',
    sub: 'Café torréfié à Tanger, sandwichs préparés à la commande. Commandez depuis votre téléphone, évitez la file, et trouvez tout prêt en arrivant.',
    cta1: 'Commander à emporter', cta2: 'Je suis à table',
    p1: 'Payer au retrait', p1d: 'Jamais de carte.', p2: 'Sans appli', p2d: 'Dans votre navigateur.', p3: 'Fait à la commande', p3d: 'Rien ne traîne sous une lampe.',
    chip: 'Au espresso aujourd’hui : Éthiopie Guji, lavé',
  },
  ticket: {
    label: 'Commande à emporter', ready: 'Prête dans', min: 'min', received: 'Reçue', preparing: 'En préparation', done: 'Prête', pay: 'Payer au retrait',
    wa: 'Nous vous écrivons sur WhatsApp quand c’est prêt', doneTitle: 'Prête', demo: 'Aperçu en direct',
  },
  facts: { slot: 'Prochain créneau', slotV: 'Environ 3 min', sand: 'Sandwich du jour', sandV: 'Poulet chermoula', roast: 'Torréfié', roastV: 'Mardi, lot 31', combo: 'Formule déjeuner', comboV: 'Économisez 10 MAD' },
  menu: {
    eyebrow: 'La carte · {day}', title: 'Aujourd’hui au', mk: 'bar.', note: 'Prix en MAD, TVA incluse. Allergènes et choix de lait sur chaque produit.',
    all: 'Tout', hideSold: 'Masquer les épuisés', seeFull: 'Voir toute la carte · {n} produits', period: 'En ce moment', periods: { morning: 'Matin', midday: 'Midi', evening: 'Soir' },
    empty: 'Rien pour le moment. Essayez un autre filtre.', options: 'Personnaliser', stock: 'Stock en direct',
    allergens: 'Allergènes', diet: { vegan: 'Végan', veg: 'Végétarien', gf: 'Sans gluten' },
    al: { gluten: 'Gluten', milk: 'Lait', egg: 'Œuf', nuts: 'Fruits à coque', sesame: 'Sésame', fish: 'Poisson', soy: 'Soja' },
    modal: { size: 'Taille', milk: 'Lait', extras: 'Suppléments', note: 'Note pour le barista', notePh: 'Bien chaud, sans sucre...', add: 'Ajouter au sac', total: 'Total', choose: 'Choisissez' },
    added: '{name} ajouté à votre sac',
  },
  lunch: {
    eyebrow: 'Déjeuner · {from} à {to}', t1: 'Des sandwichs faits', t2: 'à la commande,', mk: 'pas à l’attente.',
    text: 'Pain de la boulangerie d’à côté, garnitures préparées chaque matin. Commandez avant 12h00 et récupérez pendant votre pause.',
    combo: 'Formule : un sandwich + un café', comboSub: 'Économisez {n} MAD. Appliqué automatiquement.', comboBtn: 'Composer une formule',
    seats: '40 places', wifi: 'Wi-Fi rapide', table: 'Commande à table', cutoff: 'Limite 12h00', ready: '~8 min', pay: 'Payer au retrait', today: 'Sandwich du jour', cutoffTitle: 'Commandez avant 12h00',
  },
  ways: {
    eyebrow: 'Commandez à votre façon', t1: 'Trois façons d’entrer.', mk: 'Zéro file.', text: 'Commandez depuis votre téléphone, à table, ou par message. Même bar, même café, sans attente.',
    pickup: { t: 'À emporter', d: 'Commandez sur le site, choisissez un créneau, passez et récupérez.', cta: 'Commander à emporter', badge: 'Prêt en ~8 min' },
    table: { t: 'À votre table', d: 'Scannez le QR code de votre table, commandez, on vous l’apporte.', cta: 'Comment commander à table', badge: 'Apporté à table' },
    wa: { t: 'WhatsApp', d: 'Vous préférez discuter ? Envoyez votre commande par message, on confirme.', cta: 'Écrivez-nous sur WhatsApp', badge: 'Réponse en quelques minutes' },
  },
  club: {
    eyebrow: 'Le club halfway', t1: 'Une tasse sur huit', mk: 'est offerte.',
    p1: 'Sans appli, sans carte', p1d: 'Votre numéro est votre carte.', p2: 'Un tampon par tasse', p2d: 'Ajouté au retrait.', p3: '« Comme d’habitude » en un geste', p3d: 'Recommandez en une seconde.', p4: 'Pâtisserie d’anniversaire', p4d: 'Offerte, une fois par an.',
    phone: 'Votre numéro de téléphone', join: 'Rejoindre le club', note: 'Nous envoyons un code pour confirmer votre numéro. Jamais de spam.',
    card: 'club halfway', sample: 'Carte exemple', member: 'Membre', of: '{n} tampons sur 8', last: 'Dernières visites', lv1: 'Flat white · avoine', lv1d: 'Aujourd’hui, 08:32', lv2: 'Thé à la menthe', lv2d: 'Lun, 17:10', free: 'La prochaine est offerte', joined: 'Bienvenue au club. Votre carte est prête (démo).',
  },
  beans: {
    eyebrow: 'Torréfié à Tanger', t1: 'Des grains si frais', mk: 'qu’ils voyagent peu.',
    text: 'Nous torréfions deux fois par semaine sur une machine de 5 kg. Commandez en ligne, récupérez au café à l’heure de votre choix, ou faites-vous livrer à Tanger. Jamais de grains de plus de 21 jours.',
    batch: 'Lot {n} · torréfié il y a {d} jours', fresh: 'Encore environ {d} jours de saveur maximale', buy: 'Acheter 250 g · {price}', plan: 'Abonnement retrait : toutes les 2 semaines',
    fine: 'La date de torréfaction est imprimée sur chaque sachet. Paiement au retrait.', tags: { apricot: 'Abricot', cascara: 'Cascara', jasmine: 'Jasmin' }, origin: 'Éthiopie Guji',
  },
  visit: {
    eyebrow: 'Venir', t1: 'À mi-chemin de la', mk: 'Rue de la Liberté.', text: 'À sept minutes du Grand Socco. Cherchez la porte verte et l’odeur du pain frais.',
    hours: 'Horaires', today: 'Aujourd’hui', mon_thu: 'Lundi à jeudi', fri: 'Vendredi', sat_sun: 'Samedi et dimanche', lunchHours: 'Carte déjeuner, tous les jours',
    dir: 'Itinéraire', book: 'Réserver une table (6+)', map: 'Plan de halfway, Rue de la Liberté', open: 'Voir sur Google Maps', pin: 'halfway · ouvert jusqu’à {time}',
  },
  reviews: { t: 'Ce que disent les habitués', note: 'Avis d’exemple, à remplacer par de vrais avis avant le lancement.', sample: 'Avis d’exemple',
    q1: 'Je commande en marchant et c’est sur l’étagère quand j’arrive. La file n’existe plus pour moi.', q2: 'Le sandwich chermoula, c’est le meilleur déjeuner près du Socco. Formule avec un flat white, terminé.', q3: 'Cinq tampons en une semaine. La carte par numéro de téléphone est la seule que je n’ai jamais perdue.',
    a1: 'Exemple · habitué', a2: 'Exemple · pause déjeuner', a3: 'Exemple · membre du club' },
};
export default home;
