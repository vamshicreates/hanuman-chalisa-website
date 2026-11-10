# Hanuman Chalisa website

A static site: a 3D digital puja for Hanumanji, the Hanuman Chalisa in Hindi, Telugu and English script with the English meaning of every verse, the story of Hanuman, famous temples, and a blog.

## Pages
- `index.html`: 3D puja (Milk, Flowers, Aarti, Diya, Bell) and the Chalisa with audio player
- `story.html`: birth and timeline of Hanuman
- `temples.html`: famous temples in India, then around the world (including Uluwatu, Bali)
- `blog/`: six articles on the greatness of Hanumanji

## Run locally
Open a terminal in this folder and run `python3 -m http.server 8000`, then visit http://localhost:8000. (Opening index.html directly from Finder won't load the 3D scene, since browsers block modules on file://.)

## Add the song
Put your recording at `assets/audio/hanuman-chalisa.mp3`. See `assets/audio/README.md` for optional line-by-line highlighting. Visitors can also play their own file with the "Choose audio" button.

## Edit content
All text lives in `_build/chalisa_data.py` and `_build/content_data.py`. After editing, run:
```
pip install indic-transliteration
python3 _build/build.py
```
This regenerates every HTML page (the Telugu script is generated from the Hindi automatically).

## Deploy on Vercel
Import this folder as a project (framework preset: Other, no build command, output directory: root). `vercel.json` enables clean URLs.

Built by Vamshi Creates.
