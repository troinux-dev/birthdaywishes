#!/usr/bin/env python3
"""Generates everything the 44 party themes need, from the theme data in data.py and the drawings in themes.py.

    npm run themes        (or: python3 scripts/themes/generate.py)

Writes:
  lib/themes.generated.ts          theme tokens, balloons, taglines, art keys (imported by lib/themes.ts)
  public/themes/art/<key>.svg      corner illustrations (viewBox 0 0 100 100)
  public/themes/band/<id>.svg      the repeating decoration along the top of the page
  public/themes/preview/<id>-l.svg TV preview decoration (480x270), used by the picker
  public/themes/preview/<id>-p.svg phone preview decoration (248x470), used by the picker
  public/themes/fonts/<slug>.css   self-hosted @font-face rules + the woff2 files they point at

The fonts come from the @fontsource devDependencies; only the latin subset of the weights a theme uses is copied.
"""
import json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, HERE)
from themes import S, band, close, balloon, balloon_cluster  # noqa: E402
from data import THEMES, GROUPS, P, OUTLINE  # noqa: E402

PUB = os.path.join(ROOT, "public", "themes")
for sub in ("art", "band", "preview", "fonts"):
    shutil.rmtree(os.path.join(PUB, sub), ignore_errors=True)
    os.makedirs(os.path.join(PUB, sub))

# Fonts the app already bundles (layout.tsx), under their CSS family names.
BUNDLED = {"Fraunces": "Fraunces Variable", "DM Sans": "DM Sans Variable", "Nunito": "Nunito Variable", "Luckiest Guy": "Luckiest Guy"}
SERIF = {"Fraunces", "Playfair Display", "Bodoni Moda", "Cormorant", "Cormorant Garamond", "Cinzel", "Limelight", "Rye", "Alfa Slab One",
         "Libre Baskerville", "Abril Fatface", "Marcellus", "Lora", "Poiret One", "Pirata One"}
CURSIVE = {"Great Vibes", "Satisfy", "Parisienne", "Sacramento", "Pacifico", "Caveat Brush", "Bangers", "Chewy", "Shrikhand",
           "Kaushan Script", "Dancing Script", "Permanent Marker", "Amatic SC"}


def css_family(f):
    generic = "serif" if f in SERIF else "cursive" if f in CURSIVE else "monospace" if f == "Press Start 2P" else "sans-serif"
    return f"'{BUNDLED.get(f, f)}', {generic}"


def slug(f):
    return f.lower().replace(" ", "-")


# ---------------------------------------------------------------- illustrations
BAL = {'b_pink': '#ff5d8f', 'b_gold': '#ffc94a', 'b_blue': '#5aa7ff', 'b_purple': '#a77bff', 'b_white': '#ffffff',
       'b_navy': '#0b2a7a', 'b_peach': '#ffb38a', 'b_plum': '#8a3b8a'}


def sticker_inner(key, t):
    if key == "BALLOONS":
        cols, fin = t["bal"]
        inner = balloon_cluster(cols, fin, OUTLINE.get(t["id"], t["fg"] + "88"))
    elif key in BAL:
        inner = balloon(BAL[key])
    else:
        inner = S[key]
    a1, a2 = t.get("a1", "#007A4D"), t.get("a2", "#FFB612")
    return close(inner.replace("{a1}", a1).replace("{a2}", a2).replace("{age}", str(P[t["group"]][2])))


def svg_file(path, w, h, body):
    with open(path, "w") as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>')


SLOTS = {"portrait": [(12, 64, 58), (162, 44, 84), (8, 372, 86), (152, 366, 92)],
         "landscape": [(10, 46, 74), (384, 30, 92), (14, 166, 86), (384, 160, 90)]}

art_keys = set()
for t in THEMES:
    # previews (with the balloon cluster in the top-right slot, as designed)
    for orient, (W, H, bandH) in {"landscape": (480, 270, 44), "portrait": (248, 470, 56)}.items():
        body = ""
        if t.get("ground"):
            gh = int(H * 0.14)
            body += f'<rect x="0" y="{H - gh}" width="{W}" height="{gh}" fill="{t["ground"]}"/>'
        b = band(t["band"][0], f"b{orient[0]}", bandH, t["band"][1]).replace(' style="position: absolute; top: 0; left: 0"', "").replace(' aria-hidden="true"', "")
        body += b.replace('<svg width="100%"', f'<svg x="0" y="0" width="{W}"')
        for (x, y, sz), key in zip(SLOTS[orient], t["stickers"]):
            body += f'<svg x="{x}" y="{y}" width="{sz}" height="{sz}" viewBox="0 0 100 100">{sticker_inner(key, t)}</svg>'
        svg_file(os.path.join(PUB, "preview", f"{t['id']}-{orient[0]}.svg"), W, H, body)
    if t["group"] == "classic":
        continue
    # live page: one band tile, and the three illustrations that are not the balloon cluster
    m = re.search(r'<pattern id="[^"]+" x="0" y="0" width="(\d+)" height="(\d+)" patternUnits="userSpaceOnUse">(.*?)</pattern>',
                  band(t["band"][0], "tile", 56, t["band"][1]), re.S)
    w, h, tile = m.group(1), m.group(2), m.group(3)
    svg_file(os.path.join(PUB, "band", f"{t['id']}.svg"), w, h, tile)
    for key in t["stickers"]:
        if key == "BALLOONS":
            continue
        name = key if key not in ("scoreboard", "foamfinger", "pennants") else f"{key}-{t['id']}"
        if name not in art_keys:
            svg_file(os.path.join(PUB, "art", f"{name}.svg"), 100, 100, sticker_inner(key, t))
            art_keys.add(name)


# ---------------------------------------------------------------- fonts
need = {}  # family -> set of (weight, style)
for t in THEMES:
    need.setdefault(t["hb"][0], set()).add((int(t["hb"][1]), t["hb"][2]))
    need.setdefault(t["nm"][0], set()).add((int(t["nm"][1]), t["nm"][2]))
    for w in (400, 600, 700):
        need.setdefault(t["body"], set()).add((w, "normal"))

font_css = {}
for fam, wants in sorted(need.items()):
    if fam in BUNDLED:
        continue
    d = os.path.join(ROOT, "node_modules", "@fontsource", slug(fam), "files")
    if not os.path.isdir(d):
        sys.exit(f"missing @fontsource/{slug(fam)}: run npm install")
    have = {}
    for fn in os.listdir(d):
        mm = re.match(rf"{re.escape(slug(fam))}-latin-(\d+)-(normal|italic)\.woff2$", fn)
        if mm:
            have[(int(mm.group(1)), mm.group(2))] = fn
    os.makedirs(os.path.join(PUB, "fonts", slug(fam)), exist_ok=True)
    rules, copied = [], set()
    for w, st in sorted(wants):
        # nearest available weight in the same style, else the normal style
        pool = [k for k in have if k[1] == st] or [k for k in have if k[1] == "normal"]
        best = min(pool, key=lambda k: abs(k[0] - w))
        fn = have[best]
        if fn not in copied:
            shutil.copy(os.path.join(d, fn), os.path.join(PUB, "fonts", slug(fam), fn))
            copied.add(fn)
            rules.append(f"@font-face{{font-family:'{fam}';font-style:{best[1]};font-weight:{best[0]};font-display:swap;"
                         f"src:url(/themes/fonts/{slug(fam)}/{fn}) format('woff2')}}")
    with open(os.path.join(PUB, "fonts", f"{slug(fam)}.css"), "w") as f:
        f.write("\n".join(rules) + "\n")
    font_css[fam] = f"/themes/fonts/{slug(fam)}.css"


# ---------------------------------------------------------------- data
def mix(hex_, other, k):
    a = [int(hex_.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)]
    b = [int(other.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)]
    return "#" + "".join(f"{round(x + (y - x) * k):02x}" for x, y in zip(a, b))


def spec(s):
    return {"family": css_family(s[0]), "weight": s[1], "style": s[2], "transform": s[3] if len(s) > 3 else "none",
            "spacing": s[4] if len(s) > 4 else "0"}


CARTOON_GROUPS = {"boys", "girls", "kids", "little", "teens"}
# Approximate width of one character (em) per display font, to size "Happy Birthday" so it fits on one line.
WIDTH = {'Monoton': 0.98, 'Press Start 2P': 1.0, 'Orbitron': 0.82, 'Bungee Inline': 0.78, 'Black Ops One': 0.68, 'Bebas Neue': 0.42,
         'Cinzel': 0.78, 'Bodoni Moda': 0.62, 'Luckiest Guy': 0.62, 'Bangers': 0.5, 'Alfa Slab One': 0.66, 'Limelight': 0.62,
         'Shrikhand': 0.66, 'Rye': 0.66, 'Lilita One': 0.52, 'Chewy': 0.5, 'Fredoka': 0.55, 'Caveat Brush': 0.42, 'Sacramento': 0.36,
         'Pacifico': 0.6, 'Playfair Display': 0.52, 'Fraunces': 0.54, 'Cormorant Garamond': 0.44, 'Cormorant': 0.44, 'Poiret One': 0.62,
         'Kaushan Script': 0.5, 'Libre Baskerville': 0.6, 'Abril Fatface': 0.55, 'Pirata One': 0.42, 'Racing Sans One': 0.6,
         'Dancing Script': 0.44, 'Berkshire Swash': 0.52, 'Baloo 2': 0.5, 'Amatic SC': 0.32, 'Marcellus': 0.66, 'Lora': 0.52,
         'Rubik': 0.66, 'Tilt Neon': 0.56, 'Permanent Marker': 0.56, 'Sniglet': 0.64}
out = []
for t in THEMES:
    cols, fin = t["bal"]
    ol = t.get("outline")
    nol = t.get("nm_outline") or ol
    fams = sorted({f for f in (t["hb"][0], t["nm"][0], t["body"]) if f in font_css})
    out.append({
        "id": t["id"], "name": t["name"], "group": t["group"], "kind": "classic" if t["group"] == "classic" else "library",
        "blurb": t["motif"], "fonts": t["fonts"], "swatch": t["sw"], "tagline": t["tag"],
        "balloons": [{"c": c, "l": mix(c, "#ffffff", 0.55), "d": mix(c, "#000000", 0.35)} for c in cols],
        "finish": fin, "balloonOutline": OUTLINE.get(t["id"]),
        "confetti": list(dict.fromkeys(cols + t["sw"][1:])),
        "t": {
            "base": t["sw"][0], "bg": t["bg"], "fg": t["fg"], "muted": t["muted"], "accent": t["hbc"], "eyebrow": t["eyebrow"],
            "name": t["nmc"], "ctaBg": t["cta"][0], "ctaFg": t["cta"][1], "ctaBorder": t["cta"][2],
            "display": spec(t["hb"]), "nameFont": spec(t["nm"]), "body": css_family(t["body"]),
            "displaySize": t["hb"][5],
            "displayScale": round(min(1.1, 0.54 / (WIDTH.get(t["hb"][0], 0.56) * (1.14 if len(t["hb"]) > 3 and t["hb"][3] == "uppercase" and t["hb"][0] not in ("Bebas Neue", "Press Start 2P", "Monoton", "Orbitron", "Bungee Inline", "Black Ops One") else 1))), 3),
            "stroke": f"0.045em {ol}" if ol else None, "shadow": f"0.06em 0.07em 0 {ol}" if ol else None,
            "nameStroke": f"0.035em {nol}" if nol else None, "nameShadow": f"0.05em 0.06em 0 {nol}" if nol else None,
            "ground": t.get("ground"),
        },
        "art": None if t["group"] == "classic" else {
            "band": f"/themes/band/{t['id']}.svg",
            "stickers": [f"/themes/art/{(k if k not in ('scoreboard', 'foamfinger', 'pennants') else k + '-' + t['id'])}.svg"
                         for k in t["stickers"] if k != "BALLOONS"],
        },
        "preview": {"tv": f"/themes/preview/{t['id']}-l.svg", "phone": f"/themes/preview/{t['id']}-p.svg"},
        "fontCss": [font_css[f] for f in fams],
        "ogFont": "cartoon" if t["group"] in CARTOON_GROUPS else "serif",
    })

sports = next(t for t in THEMES if t["id"] == "sports-bar")
team_art = {k: close(S[k]) for k in ("pennants", "foamfinger") if k in sports["stickers"]}
ts = ("// Generated by scripts/themes/generate.py from scripts/themes/data.py. Do not edit by hand: run `npm run themes`.\n"
      "/* eslint-disable */\n"
      f"export const THEME_GROUPS = {json.dumps([{'id': g, 'name': n} for g, n in GROUPS], ensure_ascii=False)} as const;\n"
      f"export const THEME_DATA = {json.dumps(out, ensure_ascii=False, indent=1)} as const;\n"
      "/** Sports Bar illustrations drawn in the page's team colours ({a1}, {a2}). Our own artwork, rendered inline. */\n"
      f"export const TEAM_ART: Record<string, string> = {json.dumps(team_art)};\n")
with open(os.path.join(ROOT, "lib", "themes.generated.ts"), "w") as f:
    f.write(ts)

print(f"{len(out)} themes, {len(art_keys)} illustrations, {len(font_css)} font families")
