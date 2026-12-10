# Ace Coatings North Carolina website

The site for acecoatingsnc.com. It is the Utah site (`../public`) with North Carolina details swapped in, plus North Carolina city pages. Don't edit `nc/public` by hand: change the Utah site or `tools/`, then rebuild.

## Rebuild after any Utah site change

    python3 nc/tools/build_nc.py

Then commit `nc/`. The script stops with a clear message if a swap no longer matches the Utah page, or if any Utah, Nevada or Sacramento detail or the banned phrase is left in the output.

## What is different from Utah

- Contact: 910-616-1709 (Google profile number), info@acecoatingsnceast.com (acecoatingsnc.com has no email), based in Wilmington, serving all of North Carolina. Instagram acecoatings.nc.
- Reviews: Google profile "Ace Coatings North Carolina" (5.0, 26 reviews, Dec 2026). 19 of them in `tools/reviews.json`; left out one with the banned phrase, a few one-liners, and owner-reply or family-name ones.
- Photos: `public/img/nc-NN.jpg` (+ thumbnails in `public/img/t/`), 7 photos from Matt's set (Dec 2026), location data stripped. Captions and filters in `tools/gallery.json`. Two photos in that zip (IMG_5168 and the Aug 22, 2025 drone shot) show Utah mountains and were left out. The "how we build" dig/pour/mix photos are Utah crew shots.
- City pages: 41 cities in 8 areas (Wilmington and the Cape Fear coast, Crystal Coast, eastern NC, the Triangle, Sandhills, Charlotte, the Triad, Asheville and the mountains) at `/locations/<city>-nc`, from `tools/cities.py`.
- `public/_redirects` sends the old GoHighLevel page addresses (/home, /court-resurfacing, /contact-us, /post/..., etc.) to the new pages, in case acecoatingsnceast.com is later pointed here.
- Not included: blog, Areas we serve map, analytics (`public/js/track.js` is an empty stub).
- Worker (`src/worker.js`) is generated from `../src/worker.js`; leads go to whatever `LEAD_WEBHOOK_URL` is set on the NC Worker (the NC East GoHighLevel account).

## Cloudflare setup (one time)

1. Workers & Pages > Create > Import a repository > `ace-coatings-website`.
2. Project name `ace-coatings-nc`, Root directory `nc`, Build command empty, Deploy command `npx wrangler deploy`.
3. Settings > Variables and Secrets: `LEAD_WEBHOOK_URL` (Secret), the NC East GHL inbound webhook.
4. Move acecoatingsnc.com's DNS to Cloudflare (it has no email records today), delete the GoDaddy parking records, then Settings > Domains & Routes: add acecoatingsnc.com and www.acecoatingsnc.com.
