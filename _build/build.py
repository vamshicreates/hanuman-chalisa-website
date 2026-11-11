import os, unicodedata, html, json
from indic_transliteration import sanscript
from chalisa_data import ITEMS
from content_data import BIRTH_FACTS, TIMELINE, TEMPLES_INDIA, TEMPLES_WORLD, BLOGS

OUT = os.path.join(os.path.dirname(__file__), "..")
SITE_URL = "https://hanuman-chalisa.vercel.app"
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
<link rel="stylesheet" href="{root}assets/css/style.css">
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
<script src="{root}assets/js/site.js"></script>
{scripts}
</body>
</html>'''
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(doc)

# ---------- icons for the puja tray ----------
INK = "#3A1A0F"
ICONS = {
 "milk": f'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 9h12l-1.5 3c3 1.5 4.5 4 4.5 7.5C24 24.5 20.5 28 16 28s-8-3.5-8-8.5c0-3.5 1.5-6 4.5-7.5z" fill="{INK}"/><path d="M8 7.5h14" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M12 19c1.5 1.5 6.5 1.5 8 0" stroke="#F7E6C4" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="26" cy="6" r="1.6" fill="#fff"/><circle cx="27.5" cy="10" r="1.1" fill="#fff"/></svg>',
 "flowers": f'<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="{INK}">' + "".join(f'<ellipse cx="16" cy="9" rx="3.4" ry="5.5" transform="rotate({a} 16 16)"/>' for a in range(0, 360, 45)) + '</g><circle cx="16" cy="16" r="3.6" fill="#E4561C"/></svg>',
 "aarti": f'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4c3 4 4.5 6.5 4.5 9a4.5 4.5 0 0 1-9 0C11.5 10.5 13 8 16 4z" fill="#E4561C"/><path d="M16 9.5c1.3 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .7-2 2-4z" fill="#FFE08A"/><path d="M5 20h22c-1 4-5.5 6-11 6S6 24 5 20z" fill="{INK}"/><path d="M16 26v3" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/></svg>',
 "diya": f'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M17 5c2 3 3 4.6 3 6.3a3 3 0 0 1-6 0c0-1.7 1-3.3 3-6.3z" fill="#E4561C"/><path d="M3 17c3 0 6 1 9 1h12c2 0 4-1 5-2-1 6-6.5 10-13 10S4.5 23 3 17z" fill="{INK}"/></svg>',
 "bell": f'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3v3" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M16 6c-5 0-7.5 4-7.5 9v5L6 24h20l-2.5-4v-5c0-5-2.5-9-7.5-9z" fill="{INK}"/><circle cx="16" cy="27" r="2.4" fill="{INK}"/></svg>',
}
OFFERS = [("milk", "Milk"), ("flowers", "Flowers"), ("aarti", "Aarti"), ("diya", "Diya"), ("bell", "Bell")]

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
<section class="puja" aria-label="Digital puja">
  <canvas id="scene" aria-label="A 3D statue of Lord Hanuman on a lotus pedestal. Use the offering buttons below to perform puja."></canvas>
  <div class="webgl-fallback" id="fallback"><p>Your browser could not start the 3D puja. You can still read and listen to the Hanuman Chalisa below.</p></div>
  <div class="puja-title"><h1>Jai Hanuman</h1><p>Offer milk, flowers and aarti to Hanumanji, then recite the Chalisa.</p></div>
  <p class="puja-status" id="status" aria-live="polite"></p>
  <div class="tray" role="group" aria-label="Offerings">{tray}</div>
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

<div class="player hidden" id="player">
  <button class="play" id="playBtn" aria-label="Play Hanuman Chalisa"><svg viewBox="0 0 24 24" aria-hidden="true"><path id="playIcon" d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg></button>
  <div class="meta">
    <div class="t" id="trackText">Hanuman Chalisa <small id="timeText"></small></div>
    <input type="range" id="seek" min="0" max="1000" value="0" aria-label="Seek">
  </div>
  <label class="file" title="Play a Hanuman Chalisa recording from your device">Choose audio<input type="file" id="fileInput" accept="audio/*"></label>
  <audio id="audio" preload="metadata" src="assets/audio/hanuman-chalisa.mp3"></audio>
</div>
'''
    head = '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>'
    scripts = '<script type="module" src="assets/js/puja.js"></script>\n<script src="assets/js/chalisa.js"></script>'
    page("index.html", "Hanuman Chalisa: digital puja, lyrics and meaning",
         "Offer milk, flowers and aarti to a 3D Hanumanji, then read the Hanuman Chalisa in Hindi, Telugu and English with the meaning of every verse.",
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
def build_blog():
    links = "".join(
        f'<li><a class="post-link" href="{slug}.html"><h2>{e(t)}</h2><p>{e(d)}</p><small>{m} min read</small></a></li>'
        for slug, t, d, m, _ in BLOGS)
    body = f'''
<section class="page-hero"><div class="wrap">
  <p class="deva" lang="hi">हनुमान महिमा</p>
  <h1>The greatness of Hanumanji</h1>
  <p>Stories, meanings and lessons from the life of Hanuman.</p>
</div></section>
<section class="block"><div class="wrap"><ul class="posts">{links}</ul></div></section>'''
    page("blog/index.html", "Blog: the greatness of Hanumanji", "Articles on Hanuman's devotion, strength, wisdom and the meaning of the Hanuman Chalisa.", body)
    for slug, t, d, m, paras in BLOGS:
        others = "".join(f'<li><a href="{s}.html">{e(tt)}</a></li>' for s, tt, *_ in BLOGS if s != slug)
        ps = "".join(f"<p>{e(p)}</p>" for p in paras)
        body = f'''<article class="article">
  <a class="back" href="index.html">← All articles</a>
  <h1>{e(t)}</h1>
  <p class="dek">{e(d)}</p>
  {ps}
  <div class="more"><h3>Read next</h3><ul>{others}</ul><p><a href="../index.html#chalisa">Recite the Hanuman Chalisa with meaning</a></p></div>
</article>'''
        page(f"blog/{slug}.html", f"{t} | Jai Hanuman", d, body)

if __name__ == "__main__":
    build_home(); build_story(); build_temples(); build_blog()
    print("built")
