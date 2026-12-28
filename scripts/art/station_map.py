"""The little mountain station (plan 04), painted like the village from content/station/layout.txt.

  ~/artvenv/bin/python scripts/art/station_map.py --build [--preview out.png]   -> public/assets/station/

Layout: T trees, . grass, : grass beyond the rails, , road, y swept yard, r the railway (not walkable), m the platform, f twig fence, S the station
building, d its door, n bench, l lamp post, N the name board, R rock, Y haystack, P persimmon tree, @ where you get off.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

import map_props as props
import station_props as sp
import village_props as vp
from forest_map import grade, paint, write_pack
from map_kit import RAMPS, T, Layout, composite, fbm, ramp
from village_map import wall_items

ROOT = Path(__file__).resolve().parents[2]
RAMPS["ballast"] = ramp("1a1c26", "2a2c34", "3c3e44", "52545a", "6a6c70", "86868a")
RAMPS["sleeper"] = ramp("1c1418", "2e2020", "443028", "5a4232", "70543e")
RAMPS["rail"] = ramp("20222a", "3a3c46", "6a6e78", "a4a8b0", "d6d8dc")
RAMPS["platform"] = ramp("2a2a34", "3e3c42", "56524e", "6e685e", "868070", "9e9882", "b6b098")

BLOCKS = {"S": "station"}
SINGLE = {"n": "bench", "l": "lamp", "N": "sign", "R": "rock", "Y": "haystack", "P": "persimmon"}


def extra_sprites():
    return {
        "station": (lambda: sp.station(), 0),
        "bench": (lambda: sp.bench(), 8),
        "lamp": (lambda: sp.lamp_post(), 4),
        "sign": (lambda: sp.signboard(), 10),
        "haystack": (lambda: vp.haystack(5), 11),
        "fence_h": (lambda: vp.fence(1, True), 0),
        "fence_v": (lambda: vp.fence(2, False), 0),
    }


def railway(L, g, masks):
    """The railway: dark ballast, wooden sleepers across it, two bright rails; and the platform of packed earth with a
    stone kerb along the edge above the rails."""
    yy, xx, small, mid = L.yy, L.xx, masks["small"], masks["mid"]
    rail = L.up(L.cells("r")).astype(bool)
    g.region(rail, 0.38 + (small - 0.5) * 0.5 + (mid - 0.5) * 0.2, "ballast")
    top = int(np.argwhere(L.cells("r").any(1))[0][0]) * T
    band = yy - top  # 0..31 across the two rows of the railway
    sleepers = rail & (band >= 6) & (band <= 26) & ((xx % 10) < 4)
    g.region(sleepers, 0.45 + (small - 0.5) * 0.3 + ((xx % 10) == 0) * 0.2 - ((band == 26) * 0.25), "sleeper")
    for y0 in (10, 21):
        g.region(rail & (band == y0), 0.95, "rail")
        g.region(rail & (band == y0 + 1), 0.55, "rail")
        g.region(rail & (band == y0 + 2), 0.12, "ballast")
    plat = L.up(L.cells("m")).astype(bool)
    edge = plat & ~ndi.binary_erosion(plat, iterations=2, border_value=1)
    g.region(plat, 0.6 + (mid - 0.5) * 0.2 + (small - 0.5) * 0.16, "platform")
    kerb = plat & (ndi.shift(rail.astype(int), (5, 0), order=0, cval=0) > 0)
    g.region(kerb, 0.82 + (small - 0.5) * 0.2 - ((xx % 12) == 0) * 0.45, "stone")
    g.region(plat & (ndi.shift(rail.astype(int), (1, 0), order=0, cval=0) > 0) & ~(ndi.shift(rail.astype(int), (-1, 0), order=0, cval=0) > 0), 0.15, "stone")
    g.region(edge & ~kerb, 0.45 + (small - 0.5) * 0.2, "platform")
    below = ~plat & ~rail & (ndi.shift(plat.astype(int), (3, 0), order=0, cval=0) > 0)
    g.region(below, 0.12 + (small - 0.5) * 0.1, "bank")


def blocks(L):
    out = []
    grid = L.grid.copy()
    for x, y in L.where("d"):
        grid[y, x] = grid[y - 1, x]
    for ch, name in BLOCKS.items():
        lab, n = ndi.label(grid == ch)
        for i in range(1, n + 1):
            ys, xs = np.nonzero(lab == i)
            out.append((name, (xs.min() + xs.max() + 1) / 2 - 0.5, int(ys.max())))
    for ch, name in SINGLE.items():
        out += [(name, x, y) for x, y in L.where(ch)]
    return out


def ground_rows(rows):
    """What's painted under each letter: a building's yard, and under a thing whatever is to its left."""
    out = []
    for r in rows:
        s = []
        for i, c in enumerate(r):
            if c in "Sd":
                c = "y"
            elif c == ":":
                c = "."
            elif c in SINGLE or c == "@":
                c = next((s[j] for j in range(i - 1, -1, -1) if s[j] not in SINGLE), ".")
            s.append(c)
        out.append("".join(s))
    return out


def build(preview_path=None):
    rows = [r for r in (ROOT / "content/station/layout.txt").read_text().split("\n") if r]
    L0 = Layout(rows)
    rng = np.random.default_rng(1942)
    L, img, sprites, items, sizes, _ = paint(ground_rows(rows), blocks(L0), rng, extra=extra_sprites(), ground_hook=railway)
    L.grid = L0.grid
    items = items + wall_items(L, np.random.default_rng(7))
    out = ROOT / "public/assets/station"
    out.mkdir(parents=True, exist_ok=True)
    Image.fromarray(grade(img)).save(out / "ground.png")
    write_pack(out, L, sprites, items)
    if preview_path:
        pic = grade(img).copy()
        for n, x, y in sorted(items, key=lambda it: it[2]):
            composite(pic, grade(sprites[n]), x, y)
        Image.fromarray(pic).resize((pic.shape[1] * 2, pic.shape[0] * 2), Image.NEAREST).save(preview_path)
        print("preview", preview_path)


if __name__ == "__main__":
    if "--build" in sys.argv:
        build(sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None)
