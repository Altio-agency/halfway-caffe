const beans = {
  eyebrow: 'Roasted and sold here', t1: 'Beans this fresh', mk: "don't travel far.",
  lead: 'Roasted twice a week on a 5 kg roaster. Collect at the cafe at a time you choose, or have it delivered in Tangier. Pay when you collect.',
  filter: { all: 'All', filter: 'Filter', espresso: 'Espresso' }, batch: 'Batch {n}', roasted: 'Roasted {d} days ago', from: 'from {price}', reserve: 'Reserve', peak: '{d} days of peak flavour left', thisWeek: 'This week',
  notes: 'Tasting notes', open: 'Open',
  plan: {
    eyebrow: 'Pickup plan', t: 'Fresh beans, held for you', d: 'Pick a coffee and a rhythm. We roast, bag and hold it. Collect it on your day and pay then. Pause or cancel by message, any time.',
    every: 'Every', w1: 'week', w2: '2 weeks', w4: 'month', collect: 'Collection day', cta: 'Start a pickup plan', note: 'No payment now. Your first bag is ready on the next collection day.',
    done: 'Plan saved (demo). We will confirm by WhatsApp.', pick: 'Choose your coffee',
  },
  delivery: { t: 'Pickup and delivery', pick: 'Collect at the cafe', pickD: 'Free. Ready in 15 minutes at the bar.', del: 'Delivery in Tangier', delD: 'From {fee}. Cash on delivery. Not available outside our zones.', none: 'No shipping outside Tangier and no international orders for now.' },
  promise: { t: 'Our freshness promise', d: 'The roast date is printed on every bag. We never sell beans older than 21 days. If a bag disappoints, bring it back and we swap it.' },
  d: {
    back: 'All beans', origin: 'Origin', farm: 'Producer', altitude: 'Altitude', process: 'Process', variety: 'Variety', roast: 'Roast', best: 'Best for',
    grind: 'Grind', size: 'Bag size', how: 'How you get it', collectAt: 'Collect at the cafe', deliverTo: 'Delivery in Tangier', when: 'Collection day and time', today: 'Today after {time}', qty: 'Quantity',
    reserveBtn: 'Add to bag', total: 'Total', fresh: 'Freshness', brew: 'Brew guide', dose: 'Dose', water: 'Water', time: 'Time', temp: 'Temperature', filterGuide: 'V60 filter', espGuide: 'Espresso',
    returns: 'Pickup and returns', returnsText: 'Reserve online, collect at the cafe, pay at the counter. Your bag is held for 48 hours. If it is not right, bring it back within 7 days.', more: 'More from the roaster',
    roastLevels: { 1: 'Light', 2: 'Medium-light', 3: 'Medium', 4: 'Medium-dark', 5: 'Dark' },
    use: { espresso: 'Espresso', filter: 'Filter' }, added: '{name} added to your bag',
  },
  c: {
    eyebrow: 'Cuppings and classes', t1: 'Come taste', mk: 'with us.', lead: 'Small groups, real coffee, no jargon. Every cupping is capped so everyone gets a seat at the table. Club members get first pick.',
    calendar: 'Calendar', seats: '{n} seats left', full: 'Full', waiting: 'Join the waiting list', reserve: 'Reserve', min: '{n} min', guests: '{n} guests', up: 'Up to {n} guests', lang: 'Languages',
    free: 'Pay on arrival', price: '{price} per person', detailBack: 'All events',
    book: 'Book your seats', date: 'Date', guestsL: 'Guests', name: 'Full name', phone: 'WhatsApp number', total: 'To pay on arrival', confirm: 'Reserve {n} seats', wl: 'Join the waiting list',
    what: 'What happens', good: 'Good to know', cancelT: 'Cancellation', cancelD: 'Free cancellation up to 48 hours before. Inside 48 hours your seat is held, and you can pass it to a friend.',
    ok: 'Seats reserved (demo). We will confirm by WhatsApp.', okWl: 'You are on the waiting list (demo).', ics: 'Add to calendar',
    errName: 'Enter your full name.', errPhone: 'Enter a valid Moroccan mobile number.', pay: 'Pay when you arrive. No card, ever.',
  },
} as const;
export default beans;
