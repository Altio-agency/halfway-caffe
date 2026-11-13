const shop = {
  menu: {
    eyebrow: 'The menu', t1: 'Today at the', mk: 'bar.', lead: 'Everything is roasted, baked or prepped here. Allergens and milk options on every item.',
    table: 'You are ordering for table {n}. We bring it to you.', tableOff: 'Not at a table? Order for pickup instead.',
    sideTitle: 'Your bag', sideEmpty: 'Nothing yet. Tap Add on anything you like.', sidePay: 'Pay when you collect. No card, ever.', allergy: 'Allergy? Add it in the note and tell the barista. We check every order.',
  },
  lunch: {
    eyebrow: 'Lunch', t1: 'Sandwiches made', mk: 'to order.', lead: 'Order before 12:00 and pick it up on your break. Same-day lunch orders close at 12:00 and reopen for tomorrow.',
    cutoff: 'Order before {time} for pickup today', closed: 'Lunch orders for today are closed. You can order for tomorrow at checkout.',
    builder: 'Build your lunch combo', sandwich: 'Sandwich', coffee: 'Coffee', add: 'Add combo', save: 'Saves {n} MAD', cooking: 'Made while you walk over',
    includes: 'Includes any sandwich and any coffee, tea or cold drink.', pick: 'Choose',
  },
  checkout: {
    t1: 'Checkout', sub: 'No payment on the website. Choose a time, then pay when you collect.', empty: 'Your bag is empty', emptyText: 'Add something from the menu to choose a pickup time.', toMenu: 'Go to the menu',
    s1: 'How would you like it?', pickup: 'Pickup', pickupD: 'Collect at the bar', delivery: 'Delivery', deliveryD: 'Cash on delivery, Tangier only', table: 'At table', tableD: 'We bring it over',
    s2: 'Choose your time', s2d: 'Pickup time', s2del: 'Delivery time', today: 'Today', tomorrow: 'Tomorrow', earliest: 'Earliest {time}', full: 'Full', slotsLeft: '{n} left', noSlots: 'No more slots today. Choose tomorrow.',
    s3: 'Your details', name: 'First name', phone: 'WhatsApp number', phoneHelp: "We message you here when it is ready. Format: 06 12 34 56 78.", note: 'Note for the kitchen', notePh: 'Allergies, no onions, extra hot...',
    tableNo: 'Table number', tableHelp: 'It is on the QR sticker.', zone: 'Delivery zone', address: 'Address', addressPh: 'Street, building, floor, landmark', club: 'Add stamps to my club card', clubHelp: 'Stamps are added when you collect.',
    s4: 'How you pay', payPickup: 'Pay when you collect', payPickupD: 'You pay at the counter when you pick up. Your order is held for {n} minutes.', payCod: 'Cash on delivery', payCodD: 'Pay the courier in cash when it arrives.',
    noCard: 'We never take payment on this website and never ask for card details.', promo: 'Promo code', promoApply: 'Apply', promoOk: 'Code applied: 10% off', promoBad: 'That code is not valid', promoHint: 'Try HALFWAY10',
    sum: 'Order summary', sub1: 'Subtotal', fee: 'Delivery', disc: 'Promo', vat: 'VAT included', total: 'To pay {when}', whenPickup: 'at pickup', whenCod: 'on delivery', place: 'Place order', placing: 'Placing order',
    errName: 'Please enter your first name.', errPhone: 'Enter a valid Moroccan mobile number.', errSlot: 'Please choose a time.', errTable: 'Enter your table number.', errAddr: 'Enter your delivery address.', errMin: 'Minimum order for this zone is {n} MAD.', terms: 'By ordering you accept the', termsLink: 'terms of sale',
    deliveryNote: 'Delivery fee is paid in cash with your order.',
  },
  order: {
    eyebrow: 'Order received', thanks: 'Thank you, {name}.', sub: 'Your order is in. Come to the counter at {time} and pay when you collect. We will WhatsApp you the moment it is ready.', subDel: 'Your order is in. The courier arrives around {time}. Pay in cash when it arrives.',
    time: 'Pickup time', timeDel: 'Delivery time', code: 'Order {code}', progress: 'Progress', received: 'Received', preparing: 'Preparing', ready: 'Ready', out: 'Out for delivery',
    readyNow: 'Your order is ready. Come and collect it.', toPay: 'To pay', at: 'at the counter', atDoor: 'to the courier', items: 'Your order',
    stamp: 'This order earns a stamp on your halfway card. You will see it when you collect.', help: 'Need something?', wa: 'Message us on WhatsApp', change: 'Change or cancel', changeD: 'You can cancel until the kitchen starts. After that, message us.',
    cancel: 'Cancel order', cancelled: 'Order cancelled (demo).', demo: 'Demo: the status moves on its own every few seconds. In the live site the kitchen board controls it.', another: 'Place another order', none: 'We could not find that order on this device.', hold: 'We hold your order for {n} minutes after the pickup time.',
  },
} as const;
export default shop;
