"""The village (plan 04), painted like the forest from an ASCII layout. For now only the still of step 3: one screen of
the village at dusk, to agree the look before the whole map is built.

  ~/artvenv/bin/python scripts/art/village_map.py --still out.png     one screen at 3x, at dusk
  ~/artvenv/bin/python scripts/art/village_map.py --build [--preview out.png]   content/village/layout.txt -> public/assets/village/

Layout: T trees, , road, y swept yard, F harvested paddy, c cabbage field, W stone wall, f twig fence, . grass.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

import map_props as props
import village_props as vp
import walkers
from forest_map import grade, paint, write_pack
from map_kit import RAMPS, T, composite, darken, fbm, np_rgba, oval_shadow, ramp, save_scaled

ROOT = Path(__file__).resolve().parents[2]
RAMPS["stubble"] = ramp("2a2230", "433636", "5e4a3a", "7a6040", "967848", "b09050", "c8a85c", "dcc074")
RAMPS["tilled"] = ramp("221c2c", "3a2c32", "54403a", "6e5444", "886a4e", "a0805a")

STILL = """
TTTTTTTTTTTTT.,,.TTTTTTTTTT
TT...........,,..TTTTTTTTTT
T.............,,..ffffffff.
..............,,..f......f.
..............,,..f......f.
..yyyyyyyyyy..,,..fyyyyyyf.
..yyyyyyyyyy...,,.ffffyyff.
...............,,,,,,,,,,..
..........,,,,yyyyyy.......
.WWWWWWWWWW...yyyyyy.......
.WyyyyyyyyW.......,,.FFFFFF
.WyyyyyyyyW........,.FFFFFF
.Wyyyyyyyyy,,,,,,,,,.FFFFFF
.WyyyyyyyyW.ccccc...,FFFFFF
.WWWWWWWWWW.ccccc...,FFFFFF
""".split("\n")

# name, tile x, tile y (foot at the bottom middle of the tile)
STILL_PROPS = [
    ("school", 6, 5), ("bell", 12, 6), ("house_lit", 22, 4), ("house", 6, 11), ("well", 17, 8),
    ("jars", 9, 13), ("peppers", 4, 13), ("persimmon", 11, 9), ("haystack", 2, 7),
    ("bush0", 0, 9), ("rock_s", 13, 7), ("persimmon2", 17, 6),
]
STILL_PLAYER = (15, 9)
STILL_KITTEN = (14, 9)
STILL_PEOPLE = [("yakcho", 18, 9, "left"), ("bamjumneun", 13, 13, "right")]
HOUSES = {"house": 100, "house_lit": 96}  # their widths: smoke rises from the chimney at the right end


def extra_sprites():
    return {
        "house": (lambda: vp.house(4, chimney="right"), 0),
        "house_lit": (lambda: vp.house(9, 96, 68, lit=True, chimney="right"), 0),
        "school": (lambda: vp.school(), 0),
        "bell": (lambda: vp.bell(), 4),
        "well": (lambda: vp.well(), 15),
        "peppers": (lambda: vp.peppers(3), 0),
        "persimmon2": (lambda: props.persimmon(11, 54, 50), 12),
        "haystack": (lambda: vp.haystack(5), 11),
        "laundry": (lambda: vp.laundry(1), 0),
        "wall_h": (lambda: vp.stone_wall(1, True), 0),
        "wall_h2": (lambda: vp.stone_wall(2, True), 0),
        "wall_v": (lambda: vp.stone_wall(3, False), 0),
        "fence_h": (lambda: vp.fence(1, True), 0),
        "fence_v": (lambda: vp.fence(2, False), 0),
        "sheaves": (lambda: vp.sheaves(1), 5),
        "sheaves2": (lambda: vp.sheaves(2), 5),
        **{f"cabbage{i}": (lambda i=i: vp.cabbage(10 + i), 3) for i in range(3)},
    }


def fields(L, g, masks):
    """Harvested paddies (golden stubble in rows, raised grass levees, a few puddles holding the sky) and a tilled field."""
    yy, xx, small, mid = L.yy, L.xx, masks["small"], masks["mid"]
    paddy = L.soft(L.cells("F"), 2.0, 0.25, np.random.default_rng(5)) > 0.5
    g.region(paddy, 0.58 + (mid - 0.5) * 0.3 + (small - 0.5) * 0.2, "stubble")
    rows = paddy & (yy % 3 == 0) & ((xx + (yy // 3) % 2) % 2 == 0)
    g.region(rows, 0.8 + (small - 0.5) * 0.2, "stubble")
    g.region(paddy & (yy % 3 == 1) & ((xx + (yy // 3)) % 3 == 0), 0.4, "stubble")
    # levees: every four tiles down and along the paddy's edge
    edge = paddy & ~ndi.binary_erosion(paddy, iterations=2)
    levee = edge | (paddy & ((yy % (4 * T)) < 3))
    g.region(levee & (yy % (4 * T) < 2) | edge, 0.62 + (small - 0.5) * 0.3, "meadow")
    g.region(paddy & ((yy % (4 * T)) == 3), 0.16, "bank")
    # puddles with the evening sky in them
    pn = fbm(L.H, L.W, 12, np.random.default_rng(9), 2)
    pud = paddy & ~levee & (pn > 0.68)
    g.region(pud, 0.62 + (small - 0.5) * 0.2, "water")
    g.region(pud & (pn > 0.72) & (yy % 2 == 0), 0.55 + (small - 0.5) * 0.4, "glow")
    g.region(pud & ~ndi.binary_erosion(pud) & (ndi.shift(pud, (1, 0), order=0) == 0), 0.2, "bank")
    # tilled rows for the cabbages
    till = L.soft(L.cells("c"), 1.5, 0.2, np.random.default_rng(6)) > 0.5
    g.region(till, 0.42 + ((yy % 8) < 4) * 0.22 + (small - 0.5) * 0.16, "tilled")


def wall_items(L, R):
    """A wall or fence piece on every W and f tile: a horizontal run faces you, a side run is narrow."""
    items = []
    for ch, name in (("W", "wall"), ("f", "fence")):
        for x, y in L.where(ch):
            left = x > 0 and L.grid[y, x - 1] == ch
            right = x + 1 < L.GW and L.grid[y, x + 1] == ch
            if left or right:
                items.append((f"{name}_h{'2' if name == 'wall' and (x + y) % 2 else ''}", x * T + 8, y * T + 15))
                if not right and not (y + 1 < L.GH and L.grid[y + 1, x] == ch):
                    continue
            else:
                items.append((f"{name}_v", x * T + 8, y * T + 16))
    return items


def field_items(L, R):
    items = []
    for x, y in L.where("c"):
        for k in range(2):
            items.append((f"cabbage{int(R.integers(3))}", x * T + 4 + k * 8 + R.uniform(-1, 1), y * T + 7 + (k % 2) * 7))
    for x, y in L.where("F"):
        if (x * 3 + y * 5) % 4 == 0 and y % 4 != 0:
            items.append((f"sheaves{'2' if (x + y) % 2 else ''}", x * T + 8 + R.uniform(-3, 3), y * T + 12))
    return items


def person(name, facing="down"):
    meta = json.loads((ROOT / "public/assets/walkers/walkers.json").read_text())["walkers"][name]
    sheet = Image.open(ROOT / f"public/assets/walkers/{name}.png").convert("RGBA")
    fw, fh = meta["frameWidth"], meta["frameHeight"]
    poses = meta["poses"]
    frame = (poses.get(facing) or poses.get("down"))[0]
    cols = sheet.width // fw
    im = sheet.crop(((frame % cols) * fw, (frame // cols) * fh, (frame % cols + 1) * fw, (frame // cols + 1) * fh))
    flip = facing == "right" and "right" not in poses
    return np_rgba(im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im)


def dusk_light(img, lit_mask):
    """What the game does at dusk (nightFx.ts): the warm-to-violet wash multiplied over the screen, the windows glowing."""
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot(xx - w / 2, yy - h / 2)
    t = np.clip((d - 40) / (260 - 40), 0, 1)[..., None]
    c0, c1, c2 = np.array([236, 196, 176]), np.array([196, 150, 160]), np.array([132, 104, 140])
    wash = np.where(t < 0.6, c0 + (c1 - c0) * (t / 0.6), c1 + (c2 - c1) * ((t - 0.6) / 0.4))
    f = grade(img).astype(float) * wash / 255
    glow = ndi.gaussian_filter(lit_mask.astype(float), 5) * 1.6
    bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
    glow = np.round(np.clip(glow, 0, 1) * 3 + bayer[yy % 4, xx % 4] * 0.9 - 0.45) / 3
    f += glow[..., None] * np.array([70, 44, 12]) * 0.45
    f[lit_mask] = f[lit_mask] * 0.25 + np.array([255, 214, 150]) * 0.75
    return np.clip(f, 0, 255).astype(np.uint8)


def still(path):
    rng = np.random.default_rng(1942)
    L, img, sprites, items, sizes, _ = paint(STILL, STILL_PROPS, rng, extra=extra_sprites(), ground_hook=fields)
    R = np.random.default_rng(7)
    items = items + wall_items(L, R) + field_items(L, R)
    player, kitten = walkers.still_sprites()
    px, py = STILL_PLAYER
    kx, ky = STILL_KITTEN
    people = [("@player", px * T + 8, py * T + 15), ("@kitten", kx * T + 9, ky * T + 15)]
    sprites["@player"], sprites["@kitten"] = player, kitten
    for name, x, y, facing in STILL_PEOPLE:
        sprites[f"@{name}"] = person(name, facing)
        people.append((f"@{name}", x * T + 8, y * T + 15))
    sz = {**sizes, **{n: 7 for n, _, _ in people}, "@kitten": 6}
    darken(L, img, oval_shadow(L, [(n, x, y) for n, x, y in people] + [it for it in items if it[0] in sizes and sizes[it[0]] > 0], sz))
    lit = np.zeros(img.shape[:2], bool)
    lit_cols = {tuple(c) for c in vp.LIT.c}
    for name, x, y in sorted(items + people, key=lambda it: it[2]):
        spr = sprites[name]
        before = img.copy()
        composite(img, spr, x, y)
        if name.endswith("_lit"):
            changed = np.any(img != before, axis=2)
            lit |= changed & np.isin(img.view([("", img.dtype)] * 3).reshape(img.shape[:2]), np.array(list(lit_cols), img.dtype).view([("", img.dtype)] * 3).reshape(-1))
        else:
            lit &= ~np.any(img != before, axis=2)
    for i, (name, tx, ty) in enumerate(p for p in STILL_PROPS if p[0] in HOUSES):
        cx, foot = tx * T + 8 + HOUSES[name] / 2 - 6, ty * T + 14 - 50
        composite(img, vp.smoke(11 + i), cx + 6, foot)
    img = img[:, :427].copy()
    img = dusk_light(img, lit[:, :427])
    save_scaled(img, path)
    print("wrote", path, img.shape)


# Letters in content/village/layout.txt that stand for a thing: the thing stands at the bottom middle of its block.
BLOCKS = {"K": "school", "L": "house_lit", "h": "house", "Q": "well", "J": "jars", "p": "peppers"}
SINGLE = {"B": "bigtree", "P": "persimmon", "Y": "haystack", "R": "rock", "b": "bell"}
# What the ground under each letter is painted as (the painter knows T , y . and the hook paints F and c).
GROUND = {**{c: "y" for c in "KLhdQJp"}, **{c: "." for c in "BPYRb"}, "@": ","}


def blocks(L):
    """Each block of a BLOCKS letter (the d of a door counts as part of its building) -> (name, centre x - 0.5, bottom y)."""
    grid = L.grid.copy()
    for x, y in L.where("d"):
        grid[y, x] = grid[y - 1, x]
    out = []
    for ch, name in BLOCKS.items():
        lab, n = ndi.label(grid == ch)
        for i in range(1, n + 1):
            ys, xs = np.nonzero(lab == i)
            out.append((name, (xs.min() + xs.max() + 1) / 2 - 0.5, int(ys.max())))
    for ch, name in SINGLE.items():
        out += [(name, x, y) for x, y in L.where(ch)]
    return out


def build(preview_path=None):
    rows = [r for r in (ROOT / "content/village/layout.txt").read_text().split("\n") if r]
    L0 = props_layout = __import__("map_kit").Layout(rows)
    prop_list = blocks(props_layout)
    ground_rows = ["".join(GROUND.get(c, c) for c in r) for r in rows]
    rng = np.random.default_rng(1942)
    L, img, sprites, items, sizes, _ = paint(ground_rows, prop_list, rng, extra=extra_sprites(), ground_hook=fields)
    L.grid = L0.grid  # walls, fences and fields are read from the real letters
    R = np.random.default_rng(7)
    items = items + wall_items(L, R) + field_items(L, R)
    out = ROOT / "public/assets/village"
    out.mkdir(parents=True, exist_ok=True)
    Image.fromarray(grade(img)).save(out / "ground.png")
    write_pack(out, L, sprites, items)
    if preview_path:
        pic = grade(img).copy()
        for n, x, y in sorted(items, key=lambda it: it[2]):
            composite(pic, grade(sprites[n]), x, y)
        Image.fromarray(pic).save(preview_path)
        print("preview", preview_path)


if __name__ == "__main__":
    if "--build" in sys.argv:
        build(sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None)
    if "--still" in sys.argv:
        still(sys.argv[sys.argv.index("--still") + 1])
