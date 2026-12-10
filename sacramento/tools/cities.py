"""Sacramento-area city pages (/locations/<city>-ca) and the /locations/ list page.

Called from build_sacramento.py after the main pages are built. The page shell
(header, footer, styles) comes from the generated Sacramento privacy page, so the
look always matches the rest of the site.

Edit AREAS below to add or change cities, then run build_sacramento.py.
Copy rule: never put the word "sport" right before "court(s)".
"""
import hashlib
import html
import json
import re

esc = html.escape
BRAND = 'Ace Coatings Sacramento'

AREAS = [
 {'name': 'Sacramento and nearby', 'county': 'Sacramento',
  'cities': ['Sacramento', 'Elk Grove', 'Rancho Cordova', 'Citrus Heights', 'Carmichael', 'Fair Oaks', 'Orangevale', 'Folsom', 'Galt'],
  'intro': "Most of our courts are in and around Sacramento, from new backyard builds in Elk Grove and Folsom to resurfacing older slabs in Carmichael and Fair Oaks.",
  'climate': ["Sacramento summers are long, dry and hot, with plenty of days over 100 degrees, and a court in full sun gets far hotter than the air. That heat and UV are what fade and wear a court here, so we use acrylic court coatings with UV-stable color and suggest lighter shades where the court gets afternoon sun.",
              "Much of the valley sits on expansive clay that swells in the winter rains and shrinks in the summer. It's fine to build on when the site is excavated, graded and compacted properly and the slab is reinforced, and a slight slope keeps winter rain from sitting on the court."],
  'tips': ['Check with your HOA before you build. Many newer subdivisions have rules on fences, lights and where a court can sit.',
           'Lighter court colors stay cooler in July and August. Darker colors look great but run hotter under bare feet and hands.',
           'Plan a slight slope (about 1%) so winter rain runs off the court instead of pooling.']},
 {'name': 'Placer County', 'county': 'Placer',
  'cities': ['Roseville', 'Rocklin', 'Granite Bay', 'Lincoln', 'Loomis', 'Auburn'],
  'intro': "We build and resurface courts all over Placer County, including Roseville, Rocklin, Granite Bay, Lincoln, Loomis and Auburn.",
  'climate': ["South Placer gets the same hot, dry summers as Sacramento, and the strong sun fades cheap paint fast. We use acrylic court coatings built for full sun, with color that holds up season after season.",
              "As you head toward the foothills, lots get bigger and steeper, and granite and rock show up just under the soil. Site prep, grading and drainage matter as much as the coating, so we plan for them from the first visit."],
  'tips': ['Leave room around the court for fencing so balls stay on your lot, especially on sloped yards.',
           'Oak and pine trees drop leaves and sap that can stain a court. Place the court away from big trees when you can, and blow it off often.',
           'If the slab is already poured, we can coat new concrete once it has cured.']},
 {'name': 'El Dorado County', 'county': 'El Dorado',
  'cities': ['El Dorado Hills', 'Cameron Park', 'Shingle Springs', 'Placerville'],
  'intro': "In El Dorado County we serve El Dorado Hills, Cameron Park, Shingle Springs and Placerville.",
  'climate': ["The foothills are a little cooler than the valley, but summers are still hot and sunny, and winters bring heavy rain and some frosty nights. Water that sits in a crack and freezes widens it, so crack repair and drainage matter more than the color you pick.",
              "Hillside lots often need cut, fill and retaining work before a slab can go in. We plan the court so rain and runoff drain off it, not across it."],
  'tips': ['Plan building and coating for spring through fall. Coatings need warm, dry days to cure.',
           'Face the court north and south when the lot allows, so nobody serves into the low sun.',
           'Ask us about lights if you want to play on cooler summer evenings.']},
 {'name': 'Yolo County', 'county': 'Yolo',
  'cities': ['West Sacramento', 'Davis', 'Woodland'],
  'intro': "Across the river, we build and resurface courts in West Sacramento, Davis and Woodland.",
  'climate': ["Yolo County is flat, hot and dry in summer, and the afternoon Delta breeze carries dust and grit. UV-stable acrylic color and a smooth, well-sealed surface hold up best and are easiest to keep clean.",
              "Valley clay soils move with the seasons, so a compacted base, a reinforced slab and good drainage are what keep a court from cracking."],
  'tips': ['A fence or windscreen helps on breezy afternoons and keeps balls in.',
           'Blow the court off often in summer so dust and leaves don\'t grind into the surface.',
           'Lighter colors stay cooler in the afternoon sun.']},
 {'name': 'East Bay and Tri-Valley', 'county': None,
  'cities': ['Walnut Creek', 'Concord', 'Lafayette', 'Danville', 'San Ramon', 'Pleasanton', 'Livermore'],
  'intro': "In the East Bay we build and resurface courts from Walnut Creek and Lafayette down through Danville, San Ramon, Pleasanton and Livermore.",
  'climate': ["East Bay summers are warm and dry inland, and the winters are mild but wet. Shaded courts can stay damp for days, and that's where mildew and algae get a start, so a good surface, a slight slope and regular cleaning keep a court playable.",
              "Many East Bay neighborhoods sit on expansive clay and hillside lots. A compacted base, a reinforced slab and a plan for drainage are what keep a new court from cracking or moving."],
  'tips': ['Check with your HOA and city before you build. Many Tri-Valley neighborhoods have rules on fences, lights and setbacks.',
           'Keep the court out of constant shade if you can. Sun helps the surface dry out after rain.',
           'Plan a slight slope (about 1%) so winter rain runs off the court instead of pooling.']},
 {'name': 'South Bay', 'county': 'Santa Clara',
  'cities': ['San Jose', 'Los Gatos', 'Saratoga', 'Cupertino', 'Los Altos'],
  'intro': "We also serve the South Bay, including San Jose, Los Gatos, Saratoga, Cupertino and Los Altos.",
  'climate': ["The South Bay has warm, dry summers and mild, rainy winters, and its strong sun fades cheap paint. UV-stable acrylic court coatings hold their color, and a smooth, sealed surface is easy to keep clean.",
              "Backyards here are often tight or sloped, so layout matters. We'll help you fit the court you want, whether that's a full pickleball court, a half court for basketball, or one slab with lines for both."],
  'tips': ['A multi-use layout gets the most play out of a smaller yard.',
           'Blow leaves and needles off often so they don\'t stain the surface.',
           'If the slab is already poured, we can coat new concrete once it has cured.']},
 {'name': 'Solano, Napa and San Joaquin', 'county': None,
  'cities': ['Vacaville', 'Fairfield', 'Napa', 'Lodi', 'Stockton', 'Tracy'],
  'intro': "Between Sacramento and the Bay, we work in Vacaville, Fairfield, Napa, Lodi, Stockton and Tracy.",
  'climate': ["These valley towns get long, hot summers with plenty of 100 degree days, and the afternoon wind carries dust and grit. UV-stable color and a well-sealed surface stand up best to the heat and sun.",
              "Clay soils that swell in winter and shrink in summer are common here too, so the base, the slab and the drainage get as much attention as the color."],
  'tips': ['Lighter court colors stay cooler in July and August.',
           'A fence or windscreen helps on windy afternoons and keeps balls in.',
           'Plan building and coating for spring through fall, when coatings cure best.']},
]
COUNTY_OF = {'Walnut Creek': 'Contra Costa County', 'Concord': 'Contra Costa County', 'Lafayette': 'Contra Costa County',
             'Danville': 'Contra Costa County', 'San Ramon': 'Contra Costa County', 'Pleasanton': 'Alameda County',
             'Livermore': 'Alameda County', 'Vacaville': 'Solano County', 'Fairfield': 'Solano County', 'Napa': 'Napa County',
             'Lodi': 'San Joaquin County', 'Stockton': 'San Joaquin County', 'Tracy': 'San Joaquin County'}

INTRO_VARIANTS = [
 "Ace Coatings builds new courts, resurfaces worn ones and adds pickleball and basketball lines for homeowners in {c}. {area_intro}",
 "Need a court builder in {c}? {area_intro} We handle the whole project: site prep, concrete, acrylic court coating, lines, and the hoops, nets and lights that finish it.",
 "{area_intro} In {c}, most of what we do is backyard pickleball and basketball courts, multi-use family courts, and resurfacing slabs that have faded or cracked in the sun.",
]
FAQ_VARIANTS = [
 ("How long does it take to build a court in {c}?", "Resurfacing an existing slab usually takes a few days of good weather. A new court takes longer, because new concrete has to cure, often a few weeks, before it can be coated. You'll get a real timeline with your estimate."),
 ("Do I need a permit or HOA approval for a court in {c}?", "It depends on the slab size, fencing and lights, and on your HOA. Check with your city or county building department and your HOA before you build. We can tell you what other homeowners nearby usually need."),
 ("Can you resurface my existing court or slab?", "Usually, yes. If the concrete is solid and drains well, we repair cracks, prep the surface, and put down new acrylic color and fresh lines. If the slab has bigger problems, we'll tell you straight."),
 ("Can one court have pickleball and basketball?", "Yes. Multi-use courts are one of the most popular things we build. Pickleball lines with a basketball key is the most common layout, and we can add a hoop, nets and lights."),
 ("How much does a court cost in {c}?", "It depends on the size, whether you need new concrete, site prep, and add-ons like hoops, fencing and lights. Every yard is different, so we give free estimates based on your site. You can also design your court online to see options."),
]


def h(n):
    return int(hashlib.md5(n.encode()).hexdigest(), 16)


def slug(c):
    return re.sub(r'[^a-z0-9]+', '-', c.lower()).strip('-') + '-ca'


def shell_parts(privacy_html):
    """Split the generated privacy page into the head (before <title>), the part
    from </head> to <main>, and everything after </main>."""
    head_start = privacy_html[:privacy_html.index('<title>')]
    css_start = privacy_html.index('<link rel="preconnect"')
    head_end = privacy_html[css_start:privacy_html.index('</head>')]
    body_top = privacy_html[privacy_html.index('</head>'):privacy_html.index('<main>') + len('<main>')]
    body_end = privacy_html[privacy_html.index('</main>'):]
    return head_start, head_end, body_top, body_end


def page(shell, site, path, title, desc, body, schema, og_image, cta_href):
    head_start, head_end, body_top, body_end = shell
    canon = site + path
    ld = ''.join(f'<script type="application/ld+json">{json.dumps(s, ensure_ascii=False)}</script>\n' for s in schema)
    meta = f'''<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canon}">
<link rel="icon" type="image/png" href="/img/logo-icon.png">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{site}{og_image}">
<meta property="og:url" content="{canon}">
<meta property="og:type" content="website">
'''
    end = body_end.replace('href="/#estimate">Free estimate</a></div>', f'href="{cta_href}">Free estimate</a></div>', 1)
    return head_start + meta + head_end + ld + body_top + '\n' + body + '\n' + end


def build(write, privacy_html, site, phone, phone_tel, gallery, reviews, rating, count, og_default):
    shell = shell_parts(privacy_html)
    photos = [g for g in gallery]
    reviews = [r for r in reviews if 100 <= len(r[1]) <= 420]
    provider = {'@type': 'HomeAndConstructionBusiness', 'name': BRAND, 'url': site + '/', 'telephone': '+1-' + phone}
    urls = []
    allc = [(c, a) for a in AREAS for c in a['cities']]
    for c, a in allc:
        cl = a['cities']
        i = cl.index(c)
        near = [x for x in cl[max(0, i - 3):i + 4] if x != c][:7]
        county_label = (a['county'] + ' County') if a['county'] else COUNTY_OF[c]
        k = h(c)
        intro = INTRO_VARIANTS[k % 3].format(c=c, area_intro=a['intro'])
        faqs = [FAQ_VARIANTS[(k + j) % 5] for j in range(4)]
        faqs = [(q.format(c=c), ans.format(c=c)) for q, ans in faqs]
        faqs.insert(0, (f"Does Ace Coatings work in {c}?", f"Yes. {c} is part of our {a['name']} service area. We build and resurface courts across Northern California, and estimates are free."))
        ph = [photos[(k + j * 7) % len(photos)] for j in range(3)]
        ph = list({p[0]: p for p in ph}.values())
        rv = []
        if len(reviews) >= 2:
            rv = [reviews[(k + j * 5) % len(reviews)] for j in range(2)]
            if rv[0] == rv[1]:
                rv = [rv[0], reviews[(reviews.index(rv[0]) + 1) % len(reviews)]]
        rev_html = (f'''<section class="sec"><div class="wrap">
<span class="eyebrow">Rated {rating} on Google</span><h2>What our customers say</h2>
<div class="grid2" style="margin-top:22px">{"".join(f'<div class="quote"><div class="stars" aria-label="5 stars">★★★★★</div><p>{esc(r[1])}</p><cite>{esc(r[0])} · Google review</cite></div>' for r in rv)}</div>
<p style="margin-top:14px"><a href="/#reviews">Read more reviews</a></p>
</div></section>''') if rv else ''
        cta = '/?city=' + c.replace(' ', '+') + '#estimate'
        body = f'''<section class="phead"><div class="wrap">
<div class="crumbs"><a href="/">Home</a> / <a href="/locations/">Cities we serve</a> / {esc(c)}</div>
<span class="eyebrow">{esc(county_label)} · {esc(a["name"])}</span>
<h1>Court construction and resurfacing in {esc(c)}, California</h1>
<p class="lede">{esc(intro)}</p>
<div class="cta-row"><a class="btn btn-blue" href="{cta}">Get a free estimate in {esc(c)}</a><a class="btn btn-ghost" href="tel:{phone_tel}">Call {phone}</a></div>
</div></section>

<section class="sec"><div class="wrap">
<span class="eyebrow">What we do in {esc(c)}</span>
<h2>Courts built for the way your family plays</h2>
<div class="grid3" style="margin-top:22px">
<div class="card"><h3>New courts</h3><p>Excavation, a compacted base, a reinforced concrete slab and a full acrylic court surface. Pickleball, basketball, tennis or a multi-use layout.</p></div>
<div class="card"><h3>Resurfacing and repair</h3><p>Crack repair, surface prep, new color coats and fresh lines for courts and slabs that have faded, cracked or worn smooth.</p></div>
<div class="card"><h3>Coatings and lines</h3><p>UV-stable acrylic color in the shades you pick, with crisp lines for pickleball, basketball and more. <a href="/designer">Design your court in our court designer</a>.</p></div>
<div class="card"><h3>Hoops, lights and nets</h3><p>In-ground basketball hoops, court lights and pickleball net systems from Dominator, installed with the court. <a href="/#addons">See the add-ons</a>.</p></div>
<div class="card"><h3>Multi-use courts</h3><p>One slab, several games. Pickleball lines with a basketball key is the layout families ask for most.</p></div>
<div class="card"><h3>Free estimates</h3><p>Answer three quick questions and we'll reach out to talk about your yard, your timeline and your budget.</p></div>
</div>
<div class="photos">{"".join(f'<figure><img src="/img/t/{p[0]}.jpg" alt="{esc(p[1])}" loading="lazy" width="640" height="480"><figcaption>{esc(p[1])}</figcaption></figure>' for p in ph)}</div>
<p style="margin-top:10px;font-size:.85rem;color:var(--muted)">Recent courts from our crews. <a href="/#work">See more of our work</a>.</p>
</div></section>

<section class="sec alt"><div class="wrap grid2">
<div><span class="eyebrow">Built for {esc(a["name"])}</span><h2>What matters for a court in {esc(c)}</h2>
{"".join(f"<p style='margin-top:14px;color:var(--muted)'>{esc(t)}</p>" for t in a["climate"])}</div>
<div class="card"><h3>Tips before you build</h3><ul class="tick">{"".join(f"<li>{esc(t)}</li>" for t in a["tips"])}</ul></div>
</div></section>

{rev_html}

<section class="sec alt"><div class="wrap grid2">
<div class="faq"><span class="eyebrow">Questions</span><h2>{esc(c)} court FAQ</h2>
{"".join(f"<details><summary>{esc(q)}</summary><p>{esc(ans)}</p></details>" for q, ans in faqs)}</div>
<div><h2 style="font-size:1.4rem">Nearby cities we serve</h2>
<div class="chips">{"".join(f'<a href="/locations/{slug(n)}">{esc(n)}</a>' for n in near)}<a href="/locations/">All cities</a></div>
<h2 style="font-size:1.4rem;margin-top:32px">Plan your court</h2>
<ul class="tick"><li><a href="/designer">Design your court online</a></li><li><a href="/#process">How a court gets built</a></li><li><a href="/#addons">Hoops, lights and nets</a></li></ul></div>
</div></section>

<section class="sec"><div class="wrap"><div class="band"><div><h2>Get a free court estimate in {esc(c)}</h2><p>Tell us what you want to build. We'll reach out to set up a time.</p></div><a class="btn" href="{cta}">Start my estimate</a></div></div></section>'''
        schema = [
            {'@context': 'https://schema.org', '@type': 'Service', 'serviceType': 'Court construction, resurfacing, and coating',
             'provider': provider, 'areaServed': {'@type': 'City', 'name': f'{c}, California'}},
            {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': ans}} for q, ans in faqs]},
            {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
                {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': site + '/'},
                {'@type': 'ListItem', 'position': 2, 'name': 'Cities we serve', 'item': site + '/locations/'},
                {'@type': 'ListItem', 'position': 3, 'name': c, 'item': f'{site}/locations/{slug(c)}'}]},
        ]
        path = f'/locations/{slug(c)}'
        write(f'locations/{slug(c)}.html', page(shell, site, path, f'Court Construction & Resurfacing in {c}, CA | ' + BRAND,
              f'Pickleball, basketball, tennis and multi-use court construction, resurfacing and coating in {c}, California. Free estimates from Ace Coatings: {phone}.',
              body, schema, f'/img/{ph[0][0]}.jpg', cta))
        urls.append(path)

    groups = ''.join(f'<div class="region"><h3>{esc(a["name"])}</h3><div class="chips">' + ''.join(f'<a href="/locations/{slug(c)}">{esc(c)}</a>' for c in a['cities']) + '</div></div>' for a in AREAS)
    body = f'''<section class="phead"><div class="wrap">
<span class="eyebrow">Cities we serve</span>
<h1>Court builders serving Northern California</h1>
<p class="lede">Ace Coatings builds, resurfaces and coats courts across Northern California, from Sacramento, Roseville and Folsom to Walnut Creek, Pleasanton and San Jose. Here are the cities we work in most. Don't see yours? Ask us, we likely cover it.</p>
<div class="cta-row"><a class="btn btn-blue" href="/#estimate">Get a free estimate</a></div>
</div></section>
<section class="sec"><div class="wrap">{groups}</div></section>'''
    write('locations/index.html', page(shell, site, '/locations/', 'Cities We Serve in Northern California | ' + BRAND,
          'Ace Coatings builds and resurfaces pickleball, basketball, tennis and multi-use courts across Northern California, from Sacramento to the Bay Area.',
          body, [], og_default, '/#estimate'))
    return ['/locations/'] + urls
