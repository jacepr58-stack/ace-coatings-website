/* Ace Coatings court designer: customer-facing price ranges.
   Every price is [low, high] in dollars. Change a number here and the whole designer updates.
   null = we don't show a price for it yet; the designer says "priced at your site visit".
   Source: Jace, 2026-12-08. */
window.ACE_PRICES = {
  // Concrete slab, per square foot (includes the full build: excavation, compaction, base, vapor barrier, steel, pour)
  concrete: {
    reinforced: [9.50, 12.00],
    pt: [13.00, 16.00],
  },
  ptThick: 6,               // post-tension is always 6 in, so its price doesn't change with thickness
  // The reinforced range above is for a 4 in slab. Each extra inch adds this per sq ft
  // (Jace: 4 in to 5 in adds about $1,600 on an 1,800 sq ft pad, so about $0.89/sq ft per inch).
  perInch: 1600 / 1800,

  coating: [2.90, 4.00],     // per sq ft, acrylic coating (new build or resurface)
  cushion: [12.00, 14.00],   // per sq ft, Cushion X court system (used instead of the acrylic coating)
  extraColor: [600, 600],    // each paint color past the standard 2
  hoop: [2800, 2800],        // each, installed
  net: [750, 750],           // each tennis net
  // Pickleball net choices (per court). In-ground price from Jace; portable prices are Dominator's
  // own list prices on dominatorhoop.com (checked 2026-12-08).
  pbNets: {
    inground: { name: 'In-ground posts and net', note: 'Dominator posts set in the slab. Our standard.', price: [750, 750] },
    pro: { name: 'Dominator Pro portable', note: 'Portable net on wheels you can roll off the court.', price: [1199, 1199] },
    promax: { name: 'Dominator Pro Max portable', note: 'The top Dominator rolling portable net, built heavier than the Pro.', price: [1999, 1999] },
  },
  light: { 1: [1700, 1700], 2: [1900, 1900], 3: [2100, 2100] }, // per pole: single, double, triple
  fence: [56, 62],           // per linear foot, depends on height
  walkGate: [600, 600],      // each 4 ft walk gate
  doubleGate: [600, 600],    // each 10 ft double drive gate
  basketball: { basic: [400, 400], middle: [800, 800], top: [1000, 1000] }, // per half court
  logo: [700, 700],          // starting price; bigger logos cost more
  games: [600, 600],         // each: four square, hopscotch, shuffleboard
  // Shade structures (Sun Vault Shades). No prices yet (Jace, 2026-12-17): the designer says shade is priced
  // after an in-person walkthrough. To show a range later, set e.g. xhip: [40000, 50000].
  shade: { xhip: null, ultra: null, canthip: null, thip: null, umbrella: null, tpanel: null, cantsail: null },
  round: 100,                // round totals to the nearest $100
};
