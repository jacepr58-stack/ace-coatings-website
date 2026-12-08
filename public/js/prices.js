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
  // How thickness moves you inside the concrete range above (0 = bottom of range, 1 = top).
  // ASSUMPTION until Jace confirms: 4 in sits in the lower part, 6 in in the upper part.
  thickness: { 4: [0, 0.6], 5: [0.2, 0.8], 6: [0.4, 1] },

  coating: [3.60, 4.25],     // per sq ft, acrylic coating (new build or resurface)
  cushion: null,             // cushion system add-on, per sq ft
  extraColor: [600, 600],    // each paint color past the standard 2
  hoop: [2800, 2800],        // each, installed
  net: [750, 750],           // each pickleball or tennis net
  light: { 1: [1700, 1700], 2: [1900, 1900], 3: [2100, 2100] }, // per pole: single, double, triple
  fence: [56, 62],           // per linear foot, depends on height
  walkGate: [600, 600],      // each 4 ft walk gate
  doubleGate: null,          // each 10 ft double drive gate
  basketball: { basic: [400, 400], middle: [800, 800], top: [1000, 1000] }, // per half court
  logo: null,
  games: null,               // four square, hopscotch, shuffleboard
  turf: null,                // per sq ft of turf around the court
  walkway: null,             // per foot of 4 ft wide concrete walkway
  bench: null,               // each
  drainage: null,
  round: 100,                // round totals to the nearest $100
};
