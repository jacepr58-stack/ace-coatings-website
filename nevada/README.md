# Ace Coatings Nevada website

The site for acecoatingsnevada.com. It is the Utah site (`../public`) with Nevada details, Nevada photos and the Ace Coatings South Google reviews swapped in. Don't edit `nevada/public` by hand: change the Utah site or `tools/`, then rebuild.

## Rebuild after any Utah site change

    python3 nevada/tools/build_nevada.py

Then commit `nevada/`. The script stops with a clear message if a swap no longer matches the Utah page, or if any Utah detail (Utah, Spanish Fork, 385 number, acecoatingsutah.com) or the banned phrase is left in the output.

## What is different from Utah

- Contact: 801-735-7841, info@acecoatingssouth.com, serving all of Nevada. Instagram ace_coatings_south_and_nevada.
- Photos: `public/img/nv-NN.jpg` (+ thumbnails in `public/img/t/`), from the Nevada photo set (Dec 2026). Captions and filters in `tools/gallery.json`. Location data (EXIF/GPS) was stripped. The Michigan "M" and Jordan logo courts were left out (trademarks). The four "how we build" crew photos and two service photos are Utah crew shots.
- Reviews: `tools/reviews.json`, from the Ace Coatings South Google profile (5.0, 17 reviews). Left out: two that use the banned phrase and four rating-only reviews.
- Not included yet: blog, city pages, Areas we serve map, analytics (`public/js/track.js` is an empty stub).
- Worker (`src/worker.js`) is generated from `../src/worker.js`; leads go to whatever `LEAD_WEBHOOK_URL` is set on the Nevada Worker.

## Cloudflare setup (one time)

1. Workers & Pages > Create > Import a repository > `ace-coatings-website`.
2. Project name `ace-coatings-nevada`, Root directory `nevada`, Build command empty, Deploy command `npx wrangler deploy`.
3. Settings > Variables and Secrets: `LEAD_WEBHOOK_URL` (Secret) for the CRM that should get Nevada leads.
4. Settings > Domains & Routes: add acecoatingsnevada.com and www.acecoatingsnevada.com.
