const shop = {
  menu: {
    eyebrow: 'La carte', t1: 'Aujourd’hui au', mk: 'bar.', lead: 'Tout est torréfié, cuit ou préparé ici. Allergènes et choix de lait sur chaque produit.',
    table: 'Vous commandez pour la table {n}. On vous l’apporte.', tableOff: 'Pas à table ? Commandez plutôt à emporter.',
    sideTitle: 'Votre sac', sideEmpty: 'Rien pour l’instant. Touchez Ajouter sur ce qui vous plaît.', sidePay: 'Vous payez au retrait. Jamais de carte.', allergy: 'Une allergie ? Notez-la et dites-le au barista. Nous vérifions chaque commande.',
  },
  lunch: {
    eyebrow: 'Déjeuner', t1: 'Des sandwichs faits', mk: 'à la commande.', lead: 'Commandez avant 12h00 et récupérez pendant votre pause. Les commandes du midi ferment à 12h00 et rouvrent pour demain.',
    cutoff: 'Commandez avant {time} pour aujourd’hui', closed: 'Les commandes de midi sont closes pour aujourd’hui. Vous pouvez commander pour demain au paiement.',
    builder: 'Composez votre formule', sandwich: 'Sandwich', coffee: 'Boisson', add: 'Ajouter la formule', save: 'Économisez {n} MAD', cooking: 'Préparé pendant que vous marchez',
    includes: 'Comprend un sandwich au choix et une boisson : café, thé ou boisson froide.', pick: 'Choisir',
  },
  checkout: {
    t1: 'Commande', sub: 'Aucun paiement sur le site. Choisissez une heure, puis payez au retrait.', empty: 'Votre sac est vide', emptyText: 'Ajoutez un article depuis la carte pour choisir une heure de retrait.', toMenu: 'Aller à la carte',
    s1: 'Comment le voulez-vous ?', pickup: 'À emporter', pickupD: 'Retrait au bar', delivery: 'Livraison', deliveryD: 'Paiement à la livraison, Tanger seulement', table: 'À table', tableD: 'On vous l’apporte',
    s2: 'Choisissez l’heure', s2d: 'Heure de retrait', s2del: 'Heure de livraison', today: 'Aujourd’hui', tomorrow: 'Demain', earliest: 'Dès {time}', full: 'Complet', slotsLeft: '{n} restantes', noSlots: 'Plus de créneaux aujourd’hui. Choisissez demain.',
    s3: 'Vos informations', name: 'Prénom', phone: 'Numéro WhatsApp', phoneHelp: 'Nous vous écrivons ici quand c’est prêt. Format : 06 12 34 56 78.', note: 'Note pour la cuisine', notePh: 'Allergies, sans oignon, très chaud...',
    tableNo: 'Numéro de table', tableHelp: 'Il figure sur l’autocollant QR.', zone: 'Zone de livraison', address: 'Adresse', addressPh: 'Rue, immeuble, étage, repère', club: 'Ajouter des tampons à ma carte club', clubHelp: 'Les tampons sont ajoutés au retrait.',
    s4: 'Comment payer', payPickup: 'Payer au retrait', payPickupD: 'Vous payez au comptoir en récupérant. Votre commande est gardée {n} minutes.', payCod: 'Paiement à la livraison', payCodD: 'Payez le livreur en espèces à l’arrivée.',
    noCard: 'Nous ne prenons jamais de paiement sur ce site et ne demandons jamais de carte.', promo: 'Code promo', promoApply: 'Appliquer', promoOk: 'Code appliqué : 10 % de réduction', promoBad: 'Ce code n’est pas valide', promoHint: 'Essayez HALFWAY10',
    sum: 'Récapitulatif', sub1: 'Sous-total', fee: 'Livraison', disc: 'Promo', vat: 'TVA incluse', total: 'À payer {when}', whenPickup: 'au retrait', whenCod: 'à la livraison', place: 'Valider la commande', placing: 'Validation',
    errName: 'Entrez votre prénom.', errPhone: 'Entrez un numéro mobile marocain valide.', errSlot: 'Choisissez une heure.', errTable: 'Entrez votre numéro de table.', errAddr: 'Entrez votre adresse de livraison.', errMin: 'Le minimum pour cette zone est de {n} MAD.', terms: 'En commandant, vous acceptez les', termsLink: 'conditions de vente',
    deliveryNote: 'Les frais de livraison se paient en espèces avec la commande.',
  },
  order: {
    eyebrow: 'Commande reçue', thanks: 'Merci, {name}.', sub: 'Votre commande est enregistrée. Passez au comptoir à {time} et payez au retrait. Nous vous écrivons sur WhatsApp dès que c’est prêt.', subDel: 'Votre commande est enregistrée. Le livreur arrive vers {time}. Payez en espèces à l’arrivée.',
    time: 'Heure de retrait', timeDel: 'Heure de livraison', code: 'Commande {code}', progress: 'Avancement', received: 'Reçue', preparing: 'En préparation', ready: 'Prête', out: 'En livraison',
    readyNow: 'Votre commande est prête. Venez la récupérer.', toPay: 'À payer', at: 'au comptoir', atDoor: 'au livreur', items: 'Votre commande',
    stamp: 'Cette commande ajoute un tampon à votre carte halfway. Vous le verrez au retrait.', help: 'Besoin d’aide ?', wa: 'Écrivez-nous sur WhatsApp', change: 'Modifier ou annuler', changeD: 'Vous pouvez annuler avant que la cuisine commence. Ensuite, écrivez-nous.',
    cancel: 'Annuler la commande', cancelled: 'Commande annulée (démo).', demo: 'Démo : le statut avance tout seul toutes les quelques secondes. Sur le site réel, c’est le tableau de cuisine qui le pilote.', another: 'Passer une autre commande', none: 'Nous n’avons pas trouvé cette commande sur cet appareil.', hold: 'Nous gardons votre commande {n} minutes après l’heure de retrait.',
  },
};
export default shop;
