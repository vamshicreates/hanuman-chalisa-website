import os, unicodedata, html, json
from indic_transliteration import sanscript
from chalisa_data import ITEMS
from content_data import BIRTH_FACTS, TIMELINE, TEMPLES_INDIA, TEMPLES_WORLD, BLOGS

OUT = os.path.join(os.path.dirname(__file__), "..")
SITE_URL = "https://hanuman-chalisa-website-kohl.vercel.app"
e = html.escape

def te(s):
    s = unicodedata.normalize("NFD", s).replace("़", "")  # drop nukta
    return sanscript.transliterate(s, sanscript.DEVANAGARI, sanscript.TELUGU)

MACE = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="11" cy="11" r="8" fill="#F5A623"/><path d="M5 11h12M11 5v12" stroke="#B06A35" stroke-width="1.6"/><path d="M16.5 16.5 27 27" stroke="#E4561C" stroke-width="3.2" stroke-linecap="round"/></svg>'

FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Tiro+Devanagari+Hindi&family=Tiro+Telugu&family=Yatra+One&display=swap" rel="stylesheet">'

NAV = [("index.html", "Puja & Chalisa"), ("story.html", "Story of Hanuman"), ("temples.html", "Temples"), ("blog/index.html", "Blog")]

def page(path, title, desc, body, body_class="inner", extra_head="", scripts=""):
    depth = path.count("/")
    root = "../" * depth
    nav = "".join(
        f'<a href="{root}{href}"{" aria-current=page" if href == path or (href == "blog/index.html" and path.startswith("blog/")) else ""}>{label}</a>'
        for href, label in NAV)
    doc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" href="{root}assets/img/favicon.svg" type="image/svg+xml">
{FONTS}
<link rel="stylesheet" href="{root}assets/css/style.css?v=7">
{extra_head}
</head>
<body class="{body_class} s-hi">
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="wrap head-in">
<a class="brand" href="{root}index.html">{MACE}Jai Hanuman</a>
<button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
<nav class="nav" id="nav" aria-label="Main">{nav}</nav>
</div></header>
<main id="main">
{body}
</main>
<footer class="site-foot"><div class="wrap foot-in">
<span class="mantra">Siyavar Ramachandra ki jai. Pavanasut Hanuman ki jai.</span>
<span>Built by <a href="https://vamshicreates.tech" rel="noopener">Vamshi Creates</a></span>
</div></footer>
<script src="{root}assets/js/site.js?v=6"></script>
{scripts}
</body>
</html>'''
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(doc)

# ---------- icons for the puja tray ----------
INK = "#3A1A0F"
def _petals(n, rx, ry, cy, fill, extra=""):
    return "".join(f'<ellipse cx="16" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" {extra} transform="rotate({i*360/n:.0f} 16 16)"/>' for i in range(n))
ICONS = {
 "rose": '<svg viewBox="0 0 32 32" aria-hidden="true">' + _petals(5, 6, 7, 10, "#B3122E") + '<circle cx="16" cy="16" r="6.5" fill="#D81E3A"/><path d="M16 11.5c3 0 4.5 2 4.5 4.5S18.5 20.5 16 20.5 12 18.5 12 16.5s1.5-3 3.5-3 2.5 1.2 2.5 2.5-1 2-2 2" stroke="#7A0A1E" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>',
 "white": '<svg viewBox="0 0 32 32" aria-hidden="true">' + _petals(5, 5, 7.5, 8.5, "#FFFFFF", 'stroke="#C9B9A0" stroke-width=".6"') + '<circle cx="16" cy="16" r="3.2" fill="#F5C518"/></svg>',
 "jasmine": '<svg viewBox="0 0 32 32" aria-hidden="true"><g transform="translate(-5 -4) scale(.75)">' + _petals(6, 2.6, 6, 9, "#FFFDF4", 'stroke="#BFB38F" stroke-width=".6"') + '<circle cx="16" cy="16" r="2" fill="#E8DFA8"/></g><g transform="translate(13 11) scale(.6)">' + _petals(6, 2.6, 6, 9, "#FFFDF4", 'stroke="#BFB38F" stroke-width=".7"') + '<circle cx="16" cy="16" r="2" fill="#E8DFA8"/></g><ellipse cx="9" cy="25" rx="2" ry="3.4" fill="#F6F0D6" stroke="#BFB38F" stroke-width=".5"/><ellipse cx="25" cy="7" rx="1.7" ry="3" fill="#F6F0D6" stroke="#BFB38F" stroke-width=".5" transform="rotate(30 25 7)"/></svg>',
 "marigold": '<svg viewBox="0 0 32 32" aria-hidden="true">' + _petals(14, 3, 7, 9.5, "#E8730C") + _petals(10, 2.6, 5, 11.5, "#F5A623") + '<circle cx="16" cy="16" r="3.4" fill="#C45A06"/></svg>',
}
OFFERS = [("rose", "Rose"), ("white", "White flowers"), ("jasmine", "Jasmine"), ("marigold", "Marigold")]

# ---------- HOME ----------
def build_home():
    tray = "".join(f'<button class="offer" data-offer="{k}" aria-pressed="false"><span class="disc">{ICONS[k]}</span>{label}</button>' for k, label in OFFERS)
    verses, count = [], 0
    for i, (kind, hi, en, meaning) in enumerate(ITEMS):
        if kind == "chaupai":
            count += 1
            num = str(count)
            label = f"Chaupai {count}"
        else:
            num = "दोहा"
            label = "Doha"
        lines = "".join(
            f'<span data-s="hi" lang="hi">{e(hi[j])}</span><span data-s="te" lang="te">{e(te(hi[j]))}</span><span data-s="en" lang="en">{e(en[j])}</span>'
            for j in range(2))
        verses.append(f'<li class="verse {kind}" id="v{i}" data-i="{i}" aria-label="{label}"><span class="num">{num}</span><p class="orig">{lines}</p><p class="meaning">{e(meaning)}</p></li>')
    intro = "".join(verses[:2]); body40 = "".join(verses[2:42]); close = verses[42]
    body = f'''
<section class="puja" aria-label="Offer flowers to Hanumanji">
  <div class="puja-title"><h1>Jai Hanuman</h1><p>Know the greatness of Sri Hanuman Ji, his story and his journey with this website.</p></div>
  <div class="altar">
    <figure class="frame">
      <div class="frame-in">
        <img src="assets/img/hanuman.jpg" srcset="assets/img/hanuman-sm.jpg 368w, assets/img/hanuman.jpg 736w" sizes="(max-width:600px) 70vw, 420px" width="736" height="1307" alt="Lord Hanuman standing on a rock, holding his golden gada, wearing a gold crown and ornaments">
        <canvas id="petals" aria-hidden="true"></canvas>
      </div>
    </figure>
    <p class="puja-status" id="status" aria-live="polite"></p>
    <div class="tray" role="group" aria-label="Offer flowers">{tray}</div>
  </div>
  <a class="scroll-cue" href="#chalisa">Scroll to the Chalisa</a>
</section>

<section class="chalisa" id="chalisa" aria-labelledby="ch-title">
  <div class="chalisa-head">
    <h2 id="ch-title">Shri Hanuman Chalisa</h2>
    <p>Forty verses by Goswami Tulsidas. Choose the script you read best; the meaning of every verse is in English.</p>
  </div>
  <div class="controls"><div class="wrap">
    <div class="seg" role="group" aria-label="Script">
      <button data-script="hi" aria-pressed="true" lang="hi">हिन्दी</button>
      <button data-script="te" aria-pressed="false" class="te" lang="te">తెలుగు</button>
      <button data-script="en" aria-pressed="false">English</button>
    </div>
    <label class="toggle"><input type="checkbox" id="showMeaning" checked> Show meanings</label>
  </div></div>
  <p class="section-label">Opening dohas</p>
  <ol class="verses">{intro}</ol>
  <p class="section-label">Chaupais</p>
  <ol class="verses">{body40}</ol>
  <p class="section-label">Closing doha</p>
  <ol class="verses">{close}</ol>
  <p class="closing">Siyavar Ramachandra ki jai. Pavanasut Hanuman ki jai.</p>
</section>


'''
    head = ''
    scripts = '<script src="assets/js/flowers.js?v=6"></script>\n<script src="assets/js/chalisa.js?v=6"></script>'
    page("index.html", "Hanuman Chalisa: digital puja, lyrics and meaning",
         "Shower roses, jasmine, marigold and white flowers on Hanumanji, then read the Hanuman Chalisa in Hindi, Telugu and English with the meaning of every verse.",
         body, body_class="home", extra_head=head, scripts=scripts)

# ---------- STORY ----------
def build_story():
    facts = "".join(f'<div class="fact"><h3>{e(t)}</h3><p>{e(p)}</p></div>' for t, p in BIRTH_FACTS)
    items, era, n = [], None, 0
    for ev_era, title, text in TIMELINE:
        if ev_era != era:
            items.append(f'<li class="era">{e(ev_era)}</li>'); era = ev_era
        n += 1
        items.append(f'<li class="event"><h3><span class="n">{n}</span>{e(title)}</h3><p>{e(text)}</p></li>')
    body = f'''
<section class="page-hero"><div class="wrap">
  <p class="deva" lang="hi">श्री हनुमान कथा</p>
  <h1>The story of Hanuman</h1>
  <p>From a hungry child who leapt for the Sun to the immortal devotee who still listens wherever Rama's name is sung. Here are the moments every devotee should know.</p>
</div></section>
<section class="block"><div class="wrap">
  <h2>His birth</h2>
  <div class="facts">{facts}</div>
</div></section>
<section class="block" style="padding-top:0"><div class="wrap">
  <h2>Timeline of his life</h2>
  <ol class="timeline">{"".join(items)}</ol>
  <p class="note">Hanuman's story is told in Valmiki's Ramayana, Tulsidas's Ramcharitmanas, the Mahabharata and many regional Ramayanas. Details differ between tellings; this timeline follows the most widely known versions.</p>
</div></section>'''
    page("story.html", "The story of Hanuman: birth, timeline and life events",
         "When and where Hanuman was born, and a timeline of his life: the leap for the Sun, meeting Rama, Lanka, Sanjeevani, the Mahabharata and the Chalisa.", body)

# ---------- TEMPLES ----------
def temple_rows(rows, cls=""):
    return "".join(
        f'<li class="temple {cls}"><div><h3>{e(n)}</h3><div class="where">{e(pl)}, {e(st)}</div></div><div><p class="why">{e(w)}</p><p class="tip"><b>Tip:</b> {e(t)}</p></div></li>'
        for n, pl, st, w, t in rows)

def build_temples():
    body = f'''
<section class="page-hero"><div class="wrap">
  <p class="deva" lang="hi">हनुमान मंदिर</p>
  <h1>Famous Hanuman temples</h1>
  <p>Where to have Hanumanji's darshan, and why each place is special. India first, then temples around the world.</p>
  <nav class="region-nav" aria-label="Jump to"><a href="#india">India ({len(TEMPLES_INDIA)})</a><a href="#world">Around the world ({len(TEMPLES_WORLD)})</a></nav>
</div></section>
<section class="block" id="india"><div class="wrap">
  <h2>In India</h2>
  <ol class="temple-list">{temple_rows(TEMPLES_INDIA)}</ol>
</div></section>
<section class="block" id="world" style="padding-top:0"><div class="wrap">
  <h2>Around the world</h2>
  <ol class="temple-list">{temple_rows(TEMPLES_WORLD, "world")}</ol>
  <p class="note" style="margin-top:24px">Timings, dress codes and festival dates change. Check with the temple before you travel.</p>
</div></section>'''
    page("temples.html", "Famous Hanuman temples in India and around the world",
         "A guide to famous Hanuman temples in India and abroad, including Bali, Sri Lanka, Nepal and Trinidad, with why you should visit each one.", body)

# ---------- BLOG ----------
BLOG_META = {
    "ashta-siddhi-nav-nidhi-hanuman": (
        "Chalisa meaning",
        "Lord Hanuman standing on a rock holding his golden gada, with a glowing eight-petal lotus on the left and a ring of nine jewels on the right",
    ),
    "devotion-without-ego": (
        "Devotion",
        "Lord Hanuman kneeling on a dark stone ledge, opening his chest to reveal Lord Rama and Mother Sita glowing inside his heart, with pearls and his golden gada beside him",
    ),
    "strength-and-humility": (
        "Life lessons",
        "Lord Hanuman standing calmly on a stone crag, lifting the glowing Sanjeevani-veined Dronagiri mountain peak in one palm while holding his golden gada",
    ),
    "how-to-recite-hanuman-chalisa": (
        "Daily practice",
        "Lord Hanuman seated in peaceful meditation holding a rudraksha mala before a lit brass diya, marigold and jasmine petals, a tied palm-leaf manuscript, and his golden gada",
    ),
    "why-hanuman-is-orange": (
        "Sacred story",
        "Lord Hanuman smeared head to toe in luminous vermilion-orange sindoor, holding a brass bowl of orange sindoor powder with jasmine and marigold flowers around his feet",
    ),
    "hanuman-the-scholar": (
        "Wisdom & scripture",
        "Lord Hanuman reading an open bound palm-leaf manuscript beneath a glowing golden Surya halo with his ornate golden gada resting beside him",
    ),
    "hanuman-the-chiranjeevi": (
        "Immortality",
        "An empty carved sacred seat draped in terracotta cloth with marigolds, an open manuscript, and a lit diya while Lord Hanuman stands behind in golden mist with folded hands",
    ),
}

def render_block(p):
    """A block is a plain paragraph string, ("h", heading) or ("list", [(title, text), ...])."""
    if isinstance(p, str):
        return f"<p>{e(p)}</p>"
    kind, val = p
    if kind == "h":
        return f"<h2>{e(val)}</h2>"
    if kind == "list":
        return '<ol class="power-list">' + "".join(f"<li><strong>{e(t)}</strong>{e(x)}</li>" for t, x in val) + "</ol>"
    raise ValueError(kind)

def build_blog():
    cards = []
    for slug, t, d, m, _ in BLOGS:
        label, alt = BLOG_META[slug]
        cards.append(
            f'<li class="post-card theme-{slug}">'
            f'<a class="post-link" href="../blog/{slug}.html">'
            f'<div class="post-media">'
            f'<img src="../assets/img/blog/{slug}.jpg" srcset="../assets/img/blog/{slug}-sm.jpg 688w, ../assets/img/blog/{slug}.jpg 1376w" sizes="(max-width:760px) 100vw, 520px" width="1376" height="768" alt="{e(alt)}">'
            f'</div>'
            f'<div class="post-body">'
            f'<div class="post-meta"><span class="post-tag">{e(label)}</span><small class="post-time">{m} min read</small></div>'
            f'<h2>{e(t)}</h2>'
            f'<p>{e(d)}</p>'
            f'</div>'
            f'</a>'
            f'</li>'
        )
    links = "".join(cards)
    body = f'''
<section class="page-hero blog-hero"><div class="wrap">
  <p class="deva" lang="hi">हनुमान महिमा</p>
  <h1>The greatness of Hanumanji</h1>
  <p>Stories, meanings and lessons from the life of Hanuman.</p>
</div></section>
<section class="block blog-grid-wrap"><div class="wrap"><ul class="posts">{links}</ul></div></section>'''
    page(
        "blog/index.html",
        "Blog: the greatness of Hanumanji",
        "Articles on Hanuman's devotion, strength, wisdom and the meaning of the Hanuman Chalisa.",
        body,
        body_class="inner blog-index",
        extra_head=f'<meta property="og:image" content="{SITE_URL}/assets/img/blog/devotion-without-ego.jpg">',
    )
    for slug, t, d, m, paras in BLOGS:
        label, alt = BLOG_META[slug]
        others = "".join(
            f'<li class="theme-{s}">'
            f'<a class="more-card" href="../blog/{s}.html">'
            f'<img src="../assets/img/blog/{s}-sm.jpg" width="688" height="384" alt="{e(BLOG_META[s][1])}" loading="lazy">'
            f'<span class="more-info"><span class="post-tag">{e(BLOG_META[s][0])}</span><strong>{e(tt)}</strong></span>'
            f'</a>'
            f'</li>'
            for s, tt, *_ in BLOGS if s != slug
        )
        ps = "".join(render_block(p) for p in paras)
        body = f'''<article class="article theme-{slug}">
  <header class="article-band">
    <div class="article-in">
      <a class="back" href="../blog/index.html">← All articles</a>
      <div class="article-meta"><span class="post-tag">{e(label)}</span><small class="post-time">{m} min read</small></div>
      <h1>{e(t)}</h1>
      <p class="dek">{e(d)}</p>
      <figure class="article-figure">
        <div class="article-frame">
          <img src="../assets/img/blog/{slug}.jpg" srcset="../assets/img/blog/{slug}-sm.jpg 688w, ../assets/img/blog/{slug}.jpg 1376w" sizes="(max-width:820px) 100vw, 760px" width="1376" height="768" alt="{e(alt)}">
        </div>
      </figure>
    </div>
  </header>
  <div class="article-prose">
    {ps}
    <div class="more">
      <h3>Read next</h3>
      <ul class="more-grid">{others}</ul>
      <p class="chalisa-cta-wrap"><a class="chalisa-cta" href="../index.html#chalisa">Recite the Hanuman Chalisa with meaning</a></p>
    </div>
  </div>
</article>'''
        page(
            f"blog/{slug}.html",
            f"{t} | Jai Hanuman",
            d,
            body,
            body_class=f"inner blog-article theme-{slug}",
            extra_head=f'<meta property="og:image" content="{SITE_URL}/assets/img/blog/{slug}.jpg">',
        )

if __name__ == "__main__":
    build_home(); build_story(); build_temples(); build_blog()
    print("built")
