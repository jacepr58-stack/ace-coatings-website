# Ace Coatings Sacramento website

The site for acecoatingssacramento.com. It is the Utah site (`../public`) with Sacramento details and the Sacramento crew's photos swapped in, plus Northern California city pages. Don't edit `sacramento/public` by hand: change the Utah site or `tools/`, then rebuild.

## Rebuild after any Utah site change

    python3 sacramento/tools/build_sacramento.py

Then commit `sacramento/`. The script stops with a clear message if a swap no longer matches the Utah page, or if any Utah or Nevada detail or the banned phrase is left in the output.

## What is different from Utah

- Contact: 279-348-2484 (Google profile number), info@acecoatingssacramento.com, serving Sacramento and Northern California. Instagram acecoatingssacramento.
- Photos: `public/img/sa-NN.jpg` (+ thumbnails in `public/img/t/`), 23 photos from the Sacramento set (Dec 2026), location data stripped. Captions and filters in `tools/gallery.json`. The four "how we build" crew photos are Utah crew shots.
- Reviews: left out for now (the Google profile has 1 review). To turn them on, fill `GOOGLE_CID`, `GOOGLE_RATING`, `GOOGLE_COUNT` in the build script and add reviews to `tools/reviews.json` as `["Name", "Text"]`.
- City pages: 41 cities in 7 areas (Sacramento, Placer, El Dorado, Yolo, East Bay and Tri-Valley, South Bay, Solano/Napa/San Joaquin) at `/locations/<city>-ca`, from `tools/cities.py`.
- `public/_redirects` sends the old GoHighLevel page addresses (/home, /court-resurfacing, /contact-us, /post/..., etc.) to the new pages.
- Not included: blog, Areas we serve map, analytics (`public/js/track.js` is an empty stub).
- Worker (`src/worker.js`) is generated from `../src/worker.js`; leads go to whatever `LEAD_WEBHOOK_URL` is set on the Sacramento Worker (the Sacramento GoHighLevel account).

## Cloudflare setup (one time)

1. Workers & Pages > Create > Import a repository > `ace-coatings-website`.
2. Project name `ace-coatings-sacramento`, Root directory `sacramento`, Build command empty, Deploy command `npx wrangler deploy`.
3. Settings > Variables and Secrets: `LEAD_WEBHOOK_URL` (Secret), the Sacramento GHL inbound webhook.
4. Move the domain's DNS to Cloudflare (copy MX/email records first), then Settings > Domains & Routes: add acecoatingssacramento.com and www.acecoatingssacramento.com.
