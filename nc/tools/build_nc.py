#!/usr/bin/env python3
"""Build the Ace Coatings North Carolina site from the Utah site.

Same approach as nevada/tools/build_nevada.py: the Utah site in ../../public is
the source of truth for design and features. This script copies it into
nc/public, swaps in the North Carolina contact details, photos
(nc/public/img/nc-*.jpg, captions in gallery.json) and Google reviews
(reviews.json), and leaves out the Utah-only pages (blog, Areas we serve map).
City pages come from cities.py.

Run from the repo root after any change to the Utah site:
    python3 nc/tools/build_nc.py
Then commit nc/.

Every swap must match, so if the Utah page changes in a way that breaks one,
the build stops and says which. It also refuses to build if any Utah detail or
the banned phrase is left in the output.

The build prints a warning for anything still a placeholder (NC photos).
"""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "public"
SA = ROOT / "nc"
OUT = SA / "public"
TOOLS = SA / "tools"

# ---- Territory details --------------------------------------------------------
BRAND = "Ace Coatings North Carolina"
DOMAIN = "acecoatingsnc.com"   # new domain, Jace 2026-12-10 (old GHL site: acecoatingsnceast.com)
PHONE = "910-616-1709"                 # Google profile + acecoatingsnceast.com
EMAIL = "info@acecoatingsnceast.com"  # acecoatingsnc.com has no email
INSTAGRAM = "https://www.instagram.com/acecoatings.nc/"
GOOGLE_CID = "14139165988381090581"  # "Ace Coatings North Carolina" Google profile
GOOGLE_RATING = "5.0"
GOOGLE_COUNT = "26"  # Dec 10, 2026
PROJECTS = "300"  # same as Nevada: 300+ since they are part of ADG
WORKER_NAME = "ace-coatings-nc"

PLACEHOLDERS = {
    "Google profile / reviews": not GOOGLE_CID,
    "NC photos (using Utah photos)": not any((OUT / "img").glob("nc-*.jpg")) if (OUT / "img").exists() else True,
}

PHONE_TEL = "+1" + PHONE.replace("-", "")
HAS_REVIEWS = bool(GOOGLE_CID) and bool(json.loads((TOOLS / "reviews.json").read_text(encoding="utf-8")))
HAS_PHOTOS = not PLACEHOLDERS["NC photos (using Utah photos)"]

BANNED = re.compile(r"sports?[\s\-]+courts?", re.I)
LEFTOVERS = re.compile(r"utah|spanish fork|385-269|3852690060|acecoatingsutah|lehi|84043|/locations/[\w-]*-ut\b|/blog/|nevada|sacramento|california|-ca\b", re.I)

# Utah photos that stay (crew and equipment shots, no location in them).
KEEP_IMG = ["logo-icon.png", "logo-icon-white.png", "dsc02066.jpg", "dsc02072.jpg",
            "dsc02093.jpg", "dsc02126.jpg", "dsc02132.jpg"]

COMMON = [
    ("info@acecoatingsutah.com", EMAIL),
    ("acecoatingsutah.com", DOMAIN),
    ("tel:+13852690060", f"tel:{PHONE_TEL}"),
    ("+1-385-269-0060", "+1-" + PHONE),
    ("385-269-0060", PHONE),
    ("<small>UTAH</small>", "<small>NC</small>"),
    ("the repair that holds up to Utah winters.", "the repair that holds up to humid summers and heavy rain."),
    ("Spanish Fork, Utah", "Serving North Carolina"),
    ("for pickleball, tennis, and basketball across Utah.", "for pickleball, tennis, and basketball across North Carolina."),
    ('<li><a href="/locations/">Areas we serve</a></li>', '<li><a href="/locations/">Cities we serve</a></li>'),
    ('<li><a href="/blog/">Blog</a></li>', ""),
    ('<a href="/blog/">Blog</a>', ""),
]
if INSTAGRAM:
    COMMON.append(("https://www.instagram.com/acecoatings/", INSTAGRAM))
else:
    COMMON.append(('<li><a href="https://www.instagram.com/acecoatings/" rel="noopener">Instagram</a></li>', ""))
if GOOGLE_CID:
    COMMON.append(("4819366538087417373", GOOGLE_CID))
else:
    COMMON += [('<li><a href="#reviews">Reviews</a></li>', ""), ('<li><a href="/#reviews">Reviews</a></li>', ""),
               ('<a href="#reviews">Reviews</a>', ""), ('<a href="/#reviews">Reviews</a>', "")]
DROPDOWN = re.compile(r'<div class="dd"><a href="(/?)#work" class="dd-top".*?</div></div>')

INDEX = [
    ("<title>Pickleball, Tennis &amp; Basketball Court Construction in Utah | Ace Coatings</title>",
     f"<title>Pickleball, Tennis &amp; Basketball Court Construction in North Carolina | {BRAND}</title>"),
    ("multi-use courts across Utah. Based in Spanish Fork. Free estimates:",
     "multi-use courts across North Carolina. Based in Wilmington. Free estimates:"),
    ("Ace Coatings Utah | Professional Court Construction", f"{BRAND} | Professional Court Construction"),
    ("multi-use courts across Utah. Free estimates.", "multi-use courts across North Carolina. Free estimates."),
    ('"name":"Ace Coatings",', f'"name":"{BRAND}",'),
    ('"address":{"@type":"PostalAddress","addressLocality":"Spanish Fork","addressRegion":"UT","addressCountry":"US"},"areaServed":"Utah"',
      '"address":{"@type":"PostalAddress","addressLocality":"Wilmington","addressRegion":"NC","addressCountry":"US"},'
     '"areaServed":{"@type":"AdministrativeArea","name":"North Carolina"}'),
    ("for backyards, schools, churches, and HOAs across Utah. Based in Spanish Fork.",
     "for backyards, schools, churches, and HOAs across North Carolina. Based in Wilmington."),
    ('<b data-count="300" data-suffix="+">300+</b>', f'<b data-count="{PROJECTS}" data-suffix="+">{PROJECTS}+</b>'),
    ("keeps the court from heaving through Utah freeze and thaw.",
     "keeps the court from cracking as the ground shifts through wet winters and hot, humid summers."),
    ("Real photos from our Utah crews.", "Real photos from our crews."),
    ("<h2>Recent Utah courts.</h2>", "<h2>Recent courts.</h2>" if not HAS_PHOTOS else "<h2>Recent North Carolina courts.</h2>"),
    ('      <button class="chip" aria-pressed="false" data-f="build">Behind the scenes</button>\n', ""),
    ("<b>Based</b><span>Spanish Fork, serving all of Utah</span>", "<b>Based</b><span>Wilmington, serving all of North Carolina</span>"),
    ('placeholder="e.g. Lehi or 84043"', 'placeholder="e.g. Raleigh or 28405"'),
    ("// City pages link here with ?city=Lehi so", "// Links can add ?city=Raleigh so"),
]
if HAS_REVIEWS:
    INDEX += [
        ("<b>4.9</b><span>Google rating</span>", f"<b>{GOOGLE_RATING}</b><span>Google rating</span>"),
        ("<h2>What Utah homeowners say.</h2>", "<h2>What our customers say.</h2>"),
        ('<b>4.9</b><span class="stars" aria-hidden="true">★★★★★</span><small>85 reviews on Google</small>',
         f'<b>{GOOGLE_RATING}</b><span class="stars" aria-hidden="true">★★★★★</span><small>{GOOGLE_COUNT} reviews on Google</small>'),
    ]
else:
    INDEX += [
        ('<div class="stat"><b>4.9</b><span>Google rating</span></div>',
         '<div class="stat"><b>Free</b><span>On-site estimates</span></div>'),
        ("moreReviews(9);$('#moreRev').onclick=()=>moreReviews(12);", ""),
    ]

# Photo slots on the homepage: Utah image -> (NC image, alt). Fill in once
# the NC photos are in nc/public/img/nc-NN.jpg.
PHOTO_SLOTS = {
    "/img/ig-1-full-build-navy.jpg": ("/img/nc-02.jpg", "Freshly lined tennis and pickleball court in blue and green"),  # share image
    "/img/dsc02132.jpg": ("/img/nc-06.jpg", "Crew rolling color coats on an indoor court"),                        # resurfacing card
    "/img/ig-3-gray-on-gray.jpg": ("/img/nc-03.jpg", "Indoor pickleball courts in navy and light blue"),           # coating card
    "/img/air-14.jpg": ("/img/nc-01.jpg", "Green and blue tennis court with pickleball lines"),                     # signature card
    "/img/dsc02126.jpg": ("/img/nc-04.jpg", "Row of indoor pickleball courts with new nets"),                       # Stripe and play step
}
OG_IMAGE = "/img/ig-1-full-build-navy.jpg"

WORKER = [
    ("acecoatingsutah\\.com", DOMAIN.replace(".", "\\.")),
    ("ace-coatings-website\\.jacepr58", WORKER_NAME + "\\.jacepr58"),
    ("ace-coatings-website", WORKER_NAME),
]

# Old GoHighLevel page addresses on acecoatingsnceast.com -> the new site (if that domain is pointed here) (301 keeps Google rankings).
# The 6 old blog posts point at the Wilmington city page until they are moved over.
REDIRECTS = """# Old GoHighLevel page addresses -> the new site (301 keeps Google rankings).
/home                  /                          301
/court-surfacing       /#services                 301
/court-construction    /#services                 301
/court-resurfacing     /#services                 301
/about                 /#process                  301
/contact-us            /#estimate                 301
/privacy-and-policy    /privacy                   301
/privacy-policy        /privacy                   301
/blogs                 /locations/                301
/post/*                /locations/wilmington-nc   301
"""

TRACK_STUB = f"""/* Analytics and ad tags for {DOMAIN}.
   Not set up yet: the other territories' GA4, Google Ads and Meta pixel IDs are NOT used here,
   so NC visits never land in their reports. When NC gets its own IDs, copy
   ../../public/js/track.js and change the IDs and the hostname check. */
"""

WRANGLER = f"""{{
  // Cloudflare Workers config for the North Carolina site ({DOMAIN}).
  // In Cloudflare, this Worker is imported from the same GitHub repo with Root directory = nc.
  "$schema": "../node_modules/wrangler/config-schema.json",
  "name": "{WORKER_NAME}",
  "main": "src/worker.js",
  "compatibility_date": "2025-06-01",
  "assets": {{
    "directory": "./public",
    "binding": "ASSETS",
    "run_worker_first": ["/api/*"]
  }},
  "observability": {{ "enabled": true }},
  // Branch builds run `npx wrangler preview`, which needs this block (it can stay empty).
  "previews": {{}}
}}
"""


def swap(text, pairs, name):
    for old, new in pairs:
        if text.count(old) == 0:
            raise SystemExit(f"[{name}] text not found, update build_nc.py: {old[:90]!r}")
        text = text.replace(old, new)
    return text


def common(text, name, required=False):
    for old, new in COMMON:
        text = text.replace(old, new)
    text, n = DROPDOWN.subn(lambda m: f'<a href="{m.group(1)}#work">Our work</a>', text)
    if required and n != 1:
        raise SystemExit(f"[{name}] expected one Our work dropdown, found {n}")
    return text


def js_array(rows):
    return "[\n" + ",\n".join(" " + json.dumps(r, ensure_ascii=False) for r in rows) + "]"


def photos(text):
    for old, (new, alt) in PHOTO_SLOTS.items():
        if not HAS_PHOTOS:
            break
        text = re.sub(re.escape(f'src="{old}" alt="') + r'[^"]*"', f'src="{new}" alt="{alt}"', text)
        text = text.replace(f'content="https://acecoatingsutah.com{old}"', f'content="https://acecoatingsutah.com{new}"')
    return text


def build_index(gallery, reviews):
    t = (SRC / "index.html").read_text(encoding="utf-8")
    t = swap(t, INDEX, "index")
    if not HAS_REVIEWS:
        t, n = re.subn(r"<!-- REVIEWS -->.*?(?=<!-- ESTIMATE -->)", "", t, count=1, flags=re.S)
        if n != 1:
            raise SystemExit("[index] reviews section not found")
    t = photos(t)
    if HAS_PHOTOS and not any("air" in g[2].split() for g in gallery):
        t = swap(t, [('      <button class="chip" aria-pressed="false" data-f="air">From above</button>\n', "")], "index")
    t, n = re.subn(r"const G=\[.*?\]\];", lambda m: "const G=" + js_array(gallery) + ";", t, count=1, flags=re.S)
    if n != 1:
        raise SystemExit("[index] gallery array not found")
    t, n = re.subn(r"const REV=\[.*?\]\];", lambda m: "const REV=" + js_array(reviews) + ";", t, count=1, flags=re.S)
    if n != 1:
        raise SystemExit("[index] reviews array not found")
    return common(t, "index", required=True)


def check(path, text):
    if BANNED.search(text):
        raise SystemExit(f"Banned phrase in {path}: {BANNED.search(text).group(0)!r}")
    m = LEFTOVERS.search(text)
    if m:
        i = m.start()
        raise SystemExit(f"Other-territory detail left in {path}: ...{text[max(0, i - 60):i + 60]!r}...")


def write(rel, text):
    p = OUT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    check(rel, text)
    p.write_text(text, encoding="utf-8")


def main():
    # Clear everything we generate, but keep the NC photos.
    for p in OUT.iterdir() if OUT.exists() else []:
        if p.name == "img":
            for q in p.iterdir():
                if q.is_dir() and q.name == "t":
                    for r in q.iterdir():
                        if not r.name.startswith("nc-"):
                            r.unlink()
                    continue
                if not q.name.startswith("nc-"):
                    shutil.rmtree(q) if q.is_dir() else q.unlink()
        else:
            shutil.rmtree(p) if p.is_dir() else p.unlink()
    OUT.mkdir(parents=True, exist_ok=True)

    gallery = json.loads((TOOLS / "gallery.json").read_text(encoding="utf-8"))
    reviews = json.loads((TOOLS / "reviews.json").read_text(encoding="utf-8")) if HAS_REVIEWS else []

    write("index.html", build_index(gallery, reviews))
    d = photos((SRC / "designer.html").read_text(encoding="utf-8"))
    write("designer.html", common(d, "designer", required=True))
    pr = common(photos((SRC / "privacy.html").read_text(encoding="utf-8")), "privacy", required=True)
    pr = swap(pr, [("Effective November 23, 2026", "Effective December 10, 2026"),
                   ("Ace Coatings, Serving North Carolina<br>", f"{BRAND}<br>")], "privacy")
    write("privacy.html", pr)
    sys.path.insert(0, str(TOOLS))
    import cities
    og = PHOTO_SLOTS[OG_IMAGE][0] if HAS_PHOTOS else OG_IMAGE
    city_urls = cities.build(write, pr, f"https://{DOMAIN}", PHONE, PHONE_TEL, gallery, reviews,
                             GOOGLE_RATING, GOOGLE_COUNT, og)

    shutil.copytree(SRC / "css", OUT / "css", ignore=shutil.ignore_patterns("court-map.css"))
    for f in (SRC / "js").rglob("*"):
        rel = f.relative_to(SRC)
        if f.is_dir() or f.name in ("court-map.js", "track.js"):
            continue
        if f.suffix == ".js" and "vendor" not in rel.parts:
            write(str(rel), common(f.read_text(encoding="utf-8"), str(rel)))
        else:
            (OUT / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, OUT / rel)
    write("js/track.js", TRACK_STUB)

    # Images: the kept crew shots, add-ons, and every Utah photo the pages still use.
    (OUT / "img" / "t").mkdir(parents=True, exist_ok=True)
    for name in KEEP_IMG:
        shutil.copy2(SRC / "img" / name, OUT / "img" / name)
    shutil.copytree(SRC / "img" / "addons", OUT / "img" / "addons")
    used = set()
    for f in OUT.rglob("*.html"):
        used |= set(re.findall(r"/img/(?:t/)?([\w.-]+\.(?:jpg|png|webp))", f.read_text(encoding="utf-8")))
    used |= {g[0] + ".jpg" for g in gallery}
    for name in sorted(used):
        for sub in ("", "t/"):
            s, o = SRC / "img" / sub / name, OUT / "img" / sub / name
            if s.exists() and not o.exists():
                shutil.copy2(s, o)

    write("_redirects", REDIRECTS)
    write("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://{DOMAIN}/sitemap.xml\n")
    urls = "".join(f"  <url><loc>https://{DOMAIN}{u}</loc></url>\n" for u in ["/", "/designer", "/privacy"] + city_urls)
    write("sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n')

    w = common((ROOT / "src" / "worker.js").read_text(encoding="utf-8"), "worker")
    w = swap(w, WORKER, "worker")
    check("src/worker.js", w)
    (SA / "src").mkdir(exist_ok=True)
    (SA / "src" / "worker.js").write_text(w, encoding="utf-8")
    (SA / "wrangler.jsonc").write_text(WRANGLER, encoding="utf-8")
    print("Built", OUT)
    for k, v in PLACEHOLDERS.items():
        if v:
            print("  PLACEHOLDER still in use:", k)


if __name__ == "__main__":
    main()
