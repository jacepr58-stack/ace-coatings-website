"""North Carolina city pages (/locations/<city>-nc) and the /locations/ list page.

Called from build_nc.py after the main pages are built. The page shell
(header, footer, styles) comes from the generated NC privacy page, so the
look always matches the rest of the site.

Edit AREAS below to add or change cities, then run build_nc.py.
Copy rule: never put the word "sport" right before "court(s)".
"""
import hashlib
import html
import json
import re

esc = html.escape
BRAND = 'Ace Coatings North Carolina'

AREAS = [
 {'name': 'Wilmington and the Cape Fear coast', 'county': None,
  'cities': ['Wilmington', 'Wrightsville Beach', 'Leland', 'Hampstead', 'Carolina Beach', 'Southport', 'Ocean Isle Beach'],
  'intro': "We're based in Wilmington, and the Cape Fear coast is home turf: backyard courts in Leland and Hampstead, neighborhood courts in Wilmington, and resurfacing jobs from Carolina Beach to Southport.",
  'climate': ["Coastal summers are hot and humid, and the sun is strong. Salt air, heavy rain and long humid stretches are hard on cheap paint, so we use acrylic court coatings with UV-stable color that hold up to the beach climate.",
              "Sandy soil and a high water table are common near the coast. A well-compacted base, a reinforced slab and a slight slope keep water moving off the court, so it dries fast after a summer storm."],
  'tips': ['Plan a slight slope (about 1%) so heavy rain runs off the court instead of pooling.',
           'Shade and humidity can grow mildew. Rinse or blow the court off often, and keep sprinklers pointed away from it.',
           'Check with your HOA before you build. Many coastal neighborhoods have rules on fences, lights and where a court can sit.']},
 {'name': 'Jacksonville and the Crystal Coast', 'county': None,
  'cities': ['Jacksonville', 'Sneads Ferry', 'Morehead City', 'Emerald Isle', 'New Bern'],
  'intro': "Up the coast we serve Jacksonville, Sneads Ferry, Morehead City, Emerald Isle and New Bern.",
  'climate': ["Like the rest of the coast, summers here are hot, humid and stormy. A sealed acrylic surface with UV-stable color stands up to sun, salt air and rain far better than paint.",
              "Low, sandy lots mean drainage comes first. We grade and slope the court so water runs off it, and we plan around wet spots before the slab goes in."],
  'tips': ['Plan a slight slope so storm water drains off the court quickly.',
           'A fence or windscreen helps on breezy days near the water and keeps balls in.',
           'If the slab is already poured, we can coat new concrete once it has cured.']},
 {'name': 'Eastern North Carolina', 'county': None,
  'cities': ['Greenville', 'Goldsboro', 'Kinston', 'Rocky Mount', 'Wilson'],
  'intro': "Inland in eastern North Carolina, we build and resurface courts in Greenville, Goldsboro, Kinston, Rocky Mount and Wilson.",
  'climate': ["Eastern North Carolina summers are long, hot and humid, with heavy afternoon storms. That sun and moisture are what wear a court out, so we use UV-stable acrylic coatings and make sure the surface drains.",
              "Flat lots don't drain on their own. A slight slope built into the slab keeps puddles off the court and helps it dry fast."],
  'tips': ['Lighter court colors stay cooler in July and August.',
           'Keep sprinklers and downspouts pointed away from the court.',
           'Plan building and coating for spring through fall, when coatings cure best.']},
 {'name': 'Raleigh, Durham and the Triangle', 'county': None,
  'cities': ['Raleigh', 'Durham', 'Chapel Hill', 'Cary', 'Apex', 'Wake Forest', 'Holly Springs', 'Fuquay-Varina'],
  'intro': "We build and resurface courts across the Triangle, including Raleigh, Durham, Chapel Hill, Cary, Apex, Wake Forest, Holly Springs and Fuquay-Varina.",
  'climate': ["The Triangle gets hot, humid summers and mild winters with a few hard freezes. Water that gets into a crack and freezes widens it, so crack repair and drainage matter as much as the color you pick.",
              "Much of the Piedmont sits on red clay that swells when it's wet and shrinks when it dries. It's fine to build on when the site is excavated, compacted and the slab is reinforced, and a slight slope keeps water from sitting on the court."],
  'tips': ['Check with your HOA before you build. Many newer Triangle neighborhoods have rules on fences, lights and where a court can sit.',
           'Pine needles and oak leaves can stain a court. Place it away from big trees when you can, and blow it off often.',
           'Plan a slight slope (about 1%) so rain runs off the court instead of pooling.']},
 {'name': 'Fayetteville and the Sandhills', 'county': None,
  'cities': ['Fayetteville', 'Pinehurst', 'Southern Pines', 'Sanford'],
  'intro': "In the Sandhills we serve Fayetteville, Pinehurst, Southern Pines and Sanford.",
  'climate': ["Sandhills summers are hot and humid, and the sandy soil drains well but shifts if the base isn't compacted. We dig out, compact and reinforce so the slab stays flat.",
              "Strong sun fades cheap paint fast. UV-stable acrylic court coatings keep their color and give a consistent bounce for pickleball and tennis."],
  'tips': ['Pine needles and sap can stain a court. Blow it off often.',
           'Lighter court colors stay cooler in the summer sun.',
           'If the slab is already poured, we can coat new concrete once it has cured.']},
 {'name': 'Charlotte area', 'county': None,
  'cities': ['Charlotte', 'Huntersville', 'Cornelius', 'Matthews', 'Mooresville', 'Concord'],
  'intro': "In the Charlotte area we build and resurface courts in Charlotte, Huntersville, Cornelius, Matthews, Mooresville and Concord.",
  'climate': ["Charlotte has hot, humid summers and cool winters with some freezing nights. Freeze and thaw opens up small cracks, so we repair cracks properly before any new color goes down.",
              "Red Piedmont clay is common here. With good excavation, a compacted base, a reinforced slab and a slight slope, a court stays flat and dry for years."],
  'tips': ['A multi-use layout gets the most play out of a smaller yard.',
           'Check with your HOA before you build, especially in lake communities.',
           'Plan building and coating for spring through fall, when coatings cure best.']},
 {'name': 'The Triad', 'county': None,
  'cities': ['Greensboro', 'Winston-Salem', 'High Point'],
  'intro': "In the Triad we work in Greensboro, Winston-Salem and High Point.",
  'climate': ["The Triad gets warm, humid summers and colder winters than the coast, with real freeze and thaw. Good crack repair and drainage are what keep a court smooth here.",
              "Clay soils that swell when wet are common, so the base, the slab and the slope get as much attention as the color."],
  'tips': ['Blow leaves off often in the fall so they don\'t stain the surface.',
           'Lighter court colors stay cooler in July and August.',
           'Plan a slight slope so rain runs off the court.']},
 {'name': 'Asheville and the mountains', 'county': None,
  'cities': ['Asheville', 'Hendersonville', 'Boone'],
  'intro': "Out west we serve Asheville, Hendersonville and Boone.",
  'climate': ["Mountain winters are the hardest on a court in North Carolina, with snow, ice and many freeze and thaw cycles. Water that sits in a crack and freezes widens it, so crack repair and drainage matter most.",
              "Mountain lots are often sloped and rocky, and may need cut, fill or retaining work before a slab can go in. We plan the court so runoff drains around it, not across it."],
  'tips': ['Plan building and coating for late spring through early fall. Coatings need warm, dry days to cure.',
           'Clear snow with a plastic shovel or let it melt. Never use metal blades or rock salt on the court.',
           'Leave room for fencing so balls stay on your lot on sloped yards.']},
]
COUNTY_OF = { "Wilmington": "New Hanover County", "Wrightsville Beach": "New Hanover County", "Carolina Beach": "New Hanover County", "Leland": "Brunswick County", "Southport": "Brunswick County", "Ocean Isle Beach": "Brunswick County", "Hampstead": "Pender County", "Jacksonville": "Onslow County", "Sneads Ferry": "Onslow County", "Morehead City": "Carteret County", "Emerald Isle": "Carteret County", "New Bern": "Craven County", "Greenville": "Pitt County", "Goldsboro": "Wayne County", "Kinston": "Lenoir County", "Rocky Mount": "Nash County", "Wilson": "Wilson County", "Raleigh": "Wake County", "Cary": "Wake County", "Apex": "Wake County", "Wake Forest": "Wake County", "Holly Springs": "Wake County", "Fuquay-Varina": "Wake County", "Durham": "Durham County", "Chapel Hill": "Orange County", "Fayetteville": "Cumberland County", "Pinehurst": "Moore County", "Southern Pines": "Moore County", "Sanford": "Lee County", "Charlotte": "Mecklenburg County", "Huntersville": "Mecklenburg County", "Cornelius": "Mecklenburg County", "Matthews": "Mecklenburg County", "Mooresville": "Iredell County", "Concord": "Cabarrus County", "Greensboro": "Guilford County", "High Point": "Guilford County", "Winston-Salem": "Forsyth County", "Asheville": "Buncombe County", "Hendersonville": "Henderson County", "Boone": "Watauga County" }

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
    return re.sub(r'[^a-z0-9]+', '-', c.lower()).strip('-') + '-nc'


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
        faqs.insert(0, (f"Does Ace Coatings work in {c}?", f"Yes. {c} is part of our {a['name']} service area. We build and resurface courts across North Carolina, and estimates are free."))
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
<h1>Court construction and resurfacing in {esc(c)}, North Carolina</h1>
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
             'provider': provider, 'areaServed': {'@type': 'City', 'name': f'{c}, North Carolina'}},
            {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': ans}} for q, ans in faqs]},
            {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
                {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': site + '/'},
                {'@type': 'ListItem', 'position': 2, 'name': 'Cities we serve', 'item': site + '/locations/'},
                {'@type': 'ListItem', 'position': 3, 'name': c, 'item': f'{site}/locations/{slug(c)}'}]},
        ]
        path = f'/locations/{slug(c)}'
        write(f'locations/{slug(c)}.html', page(shell, site, path, f'Court Construction & Resurfacing in {c}, NC | ' + BRAND,
              f'Pickleball, basketball, tennis and multi-use court construction, resurfacing and coating in {c}, North Carolina. Free estimates from Ace Coatings: {phone}.',
              body, schema, f'/img/{ph[0][0]}.jpg', cta))
        urls.append(path)

    groups = ''.join(f'<div class="region"><h3>{esc(a["name"])}</h3><div class="chips">' + ''.join(f'<a href="/locations/{slug(c)}">{esc(c)}</a>' for c in a['cities']) + '</div></div>' for a in AREAS)
    body = f'''<section class="phead"><div class="wrap">
<span class="eyebrow">Cities we serve</span>
<h1>Court builders serving North Carolina</h1>
<p class="lede">Ace Coatings builds, resurfaces and coats courts across North Carolina, from our home base in Wilmington to Raleigh, Charlotte and Asheville. Here are the cities we work in most. Don't see yours? Ask us, we likely cover it.</p>
<div class="cta-row"><a class="btn btn-blue" href="/#estimate">Get a free estimate</a></div>
</div></section>
<section class="sec"><div class="wrap">{groups}</div></section>'''
    write('locations/index.html', page(shell, site, '/locations/', 'Cities We Serve in North Carolina | ' + BRAND,
          'Ace Coatings builds and resurfaces pickleball, basketball, tennis and multi-use courts across North Carolina, from Wilmington and the coast to Raleigh, Charlotte and the mountains.',
          body, [], og_default, '/#estimate'))
    return ['/locations/'] + urls
