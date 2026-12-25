"""The forest map, painted from an ASCII layout (one character per 16-pixel tile).

  ~/artvenv/bin/python scripts/art/forest_map.py --still out.png     one screen (plan 02, step 1), at 3x

Layout:  T trees   . meadow   , path   w water   g tall grass (억새)
Props are listed separately by tile: the landmarks the clues will use (a rock, a big tree, the water...).
"""
import math
import sys

import numpy as np
from scipy import ndimage as ndi

import map_props as props
import walkers
from map_kit import RAMPS, T, Ground, Layout, composite, darken, fbm, np_rgba, oval_shadow, save_scaled, sway

STILL = """
TTTTTTTTTTTTTTTTTTTwwwTTTTT
TTTTTT,,TTTTTTTTT..wwwTTTTT
TTTT..,,......TT...wwwwTTTT
TTT...,,..........wwwwTTTTT
TT....,,...gggggg..wwww.TTT
T.....,,..gggggggg..www..TT
T.....,,..gggggggg..wwww..T
T.....,,...ggggggg...www..T
TT.....,,...gggggg...www..T
TT.....,,...........wwww..T
TTT.....,,..........www...T
TTT.....,,.........wwww..TT
TTTT.....,,........www..TTT
TTTTT....,,.......wwww.TTTT
TTTTTT...,,.......www..TTTT
""".split("\n")

# name, tile x, tile y (the thing's foot stands at the bottom middle of the tile)
STILL_PROPS = [("bigmaple", 14, 3), ("rock", 9, 7), ("persimmon", 3, 9), ("stump", 24, 10), ("bush0", 4, 4), ("bush1", 17, 9),
               ("fern", 2, 7), ("fern", 12, 10), ("rock_s", 19, 12)]
STILL_PLAYER = (8, 9)
STILL_KITTEN = (7, 9)


def paint(rows, prop_list, rng):
    L = Layout(rows)
    H, W, yy, xx = L.H, L.W, L.yy, L.xx
    trees, water_c, path_c, tall_c = L.cells("T"), L.cells("w"), L.cells(","), L.cells("g")
    big, mid, small = fbm(H, W, 80, rng), fbm(H, W, 20, rng), fbm(H, W, 5, rng, 2)

    path_f = L.soft(path_c, 4.0, 0.5, rng)
    water_f = L.soft(water_c, 7.0, 0.3, rng, 24)
    tree_f = L.soft(trees, 8.0, 0.25, rng, 20)
    tall_f = L.soft(tall_c, 5.0, 0.4, rng)
    path = (path_f > 0.5) | ((path_f > 0.26) & (path_f + (small - 0.5) * 1.1 + L.dither * 0.12 > 0.5))
    water = water_f > 0.5

    g = Ground(L)
    # Meadow of dry autumn grass, a touch brighter towards the low sun in the top left.
    sun = 0.06 * (1 - (xx / W + yy / H) / 2)
    g.light[:] = 0.5 + sun + (big - 0.5) * 0.34 + (mid - 0.5) * 0.3 + (small - 0.5) * 0.14
    # Under the trees: needles and moss in blue shade.
    floor = tree_f + (mid - 0.5) * 0.6 > 0.55
    g.region(floor, 0.3 + (mid - 0.5) * 0.4 + (small - 0.5) * 0.3, "moss")
    # Where the silver grass grows the ground is darker and greener.
    g.light -= np.clip(tall_f, 0, 1) * 0.12
    # The path: packed earth that frays into the grass.
    g.region(path, 0.52 + (mid - 0.5) * 0.3 + (small - 0.5) * 0.24 - (path_f < 0.62) * 0.1, "earth")

    # Grass blades: short tufts, nearer ones drawn over farther ones.
    spots = rng.random((9000, 2)) * [H, W]
    for y, x in spots[np.argsort(spots[:, 0])]:
        iy, ix = int(y), int(x)
        if path[iy, ix] or water_f[iy, ix] > 0.38 or (floor[iy, ix] and rng.random() < 0.7):
            continue
        base, n, lean = g.light[iy, ix], int(rng.integers(2, 5)), rng.choice([-1, 0, 0, 1])
        kind = g.kind[iy, ix]
        for k in range(n):
            g.dot(ix + (lean if k == n - 1 else 0), iy - k, base - 0.1 + 0.1 * k, kind)
    # Pebbles on the path.
    for _ in range(260):
        y, x = int(rng.integers(2, H - 2)), int(rng.integers(2, W - 3))
        if path[y, x] and path_f[y, x] > 0.55:
            v = rng.uniform(0.55, 0.8)
            g.dot(x, y, v, "stone"), g.dot(x + 1, y, v - 0.15, "stone"), g.dot(x, y + 1, 0.2, "earth")

    # Banks: a lit grassy lip, then a dark earthen drop where the near side falls to the water.
    bank = ~water & (water_f > 0.28)
    g.region(bank, 0.55 + (small - 0.5) * 0.4, "bank")
    drop = water & (ndi.shift(water_f, (5, 0), order=1, mode="nearest") < 0.5)
    g.region(drop, 0.2 + (small - 0.5) * 0.3, "bank")
    wet = water & ~drop
    depth = np.clip((water_f - 0.5) * 2.4, 0, 1)
    current = fbm(H, W, 10, rng, 2)
    streak = np.sin(yy / 2.6 + current * 9 + xx / 11.0)
    flow = 0.62 - 0.42 * depth + (current - 0.5) * 0.22 + 0.07 * streak
    g.region(wet, flow, "water")
    # The evening sky caught in the open water: soft peach bands lying across the current.
    sky = fbm(H, W, 30, rng, 2)
    glint = wet & (depth > 0.3) & (sky > 0.56) & (streak > 0.72) & (yy % 2 == 0)
    g.region(glint, 0.3 + (sky - 0.5) * 1.6, "glow")
    # A thin pale line where the water meets each bank.
    edge = wet & (ndi.binary_dilation(~water, iterations=1)) & ~drop
    g.region(edge, 0.82, "water")

    # Fallen leaves: maple red under the maples, and a few everywhere.
    maples = [(x * T + 8, y * T + 14) for n, x, y in prop_list if n == "bigmaple"]
    leaf_near = np.zeros((H, W))
    for mx, my in maples:
        leaf_near = np.maximum(leaf_near, np.exp(-(((xx - mx) / 46) ** 2 + ((yy - my + 6) / 30) ** 2)))
    for _ in range(2600):
        y, x = int(rng.integers(1, H - 1)), int(rng.integers(1, W - 2))
        if water_f[y, x] > 0.4 or rng.random() > 0.08 + 0.9 * leaf_near[y, x] + 0.15 * tree_f[y, x]:
            continue
        kind = "gold" if rng.random() < 0.3 else "leaf"
        v = rng.uniform(0.25, 0.95)
        g.dot(x, y, v, kind)
        if rng.random() < 0.45:
            g.dot(x + 1, y, v - 0.25, kind)
    # Wild asters (쑥부쟁이), the small lilac flower of a Korean autumn, where the sun reaches.
    for _ in range(140):
        y, x = int(rng.integers(3, H - 3)), int(rng.integers(3, W - 3))
        if not path[y, x] and water_f[y, x] < 0.25 and tree_f[y, x] < 0.25 and tall_f[y, x] < 0.3:
            for dx, dy, v in ((0, 0, 0.95), (1, 0, 0.75), (0, 1, 0.3)):
                g.dot(x + dx, y + dy, v, "aster" if v > 0.5 else "meadow")

    img = g.rgb()

    # ---- things that stand ----
    R = np.random.default_rng(int(rng.integers(1 << 30)))
    sprites, items = {}, []

    def sprite(name, make):
        if name not in sprites:
            sprites[name] = np_rgba(make())
        return sprites[name]

    sizes = {}
    for i in range(4):
        sizes[f"pine{i}"] = 14
        sprite(f"pine{i}", lambda i=i: props.pine(10 + i * 7, 58 + i * 7, 40 + (i % 2) * 8))
        sizes[f"maple{i}"] = 18
        sprite(f"maple{i}", lambda i=i: props.maple(20 + i, 54 + i * 5, 50 + i * 4, deep=i % 2 == 1))
    for name, make, rx in (("bigmaple", lambda: props.maple(7, 84, 80), 30), ("rock", lambda: props.boulder(3, 28, 22), 12),
                           ("rock_s", lambda: props.boulder(4, 16, 12, False), 7), ("persimmon", lambda: props.persimmon(5, 60, 64), 14),
                           ("stump", lambda: props.stump(1), 7), ("bush0", lambda: props.bush(1), 10), ("bush1", lambda: props.bush(2, 26, 17), 11),
                           ("fern", lambda: props.fern(1), 0)):
        sprite(name, make)
        sizes[name] = rx
    for i in range(6):
        sprite(f"grass{i}", lambda i=i: props.silvergrass(40 + i))
        sprite(f"grass{i + 6}", lambda i=i: props.silvergrass(60 + i, 16, 18, 2))  # shorter at the edge
        sizes[f"grass{i}"] = sizes[f"grass{i + 6}"] = 0

    # Trees fill the T cells: pines mostly, a maple here and there; smaller ones on the edge so paths stay visible.
    for cy in range(L.GH):
        for cx in range(L.GW):
            if not trees[cy, cx]:
                continue
            x, y = cx * T + 8 + R.uniform(-4, 4), cy * T + R.uniform(11, 16)
            edge = cy + 1 < L.GH and not trees[cy + 1, cx]
            if edge and R.random() < 0.2:
                items.append((f"bush{int(R.integers(2))}", x, y))
                continue
            kind = "maple" if mid[min(H - 1, int(y)), min(W - 1, int(x))] + R.uniform(-0.15, 0.15) > 0.56 else "pine"
            items.append((f"{kind}{int(R.integers(4))}", x, y))
            if edge and R.random() < 0.5:
                items.append((["bush0", "bush1", "fern", "fern"][int(R.integers(4))], x + R.uniform(-6, 6), y + R.uniform(3, 6)))
    for name, cx, cy in prop_list:
        items.append((name, cx * T + 8, cy * T + 14))
    # Silver grass: two clumps per tile, jittered, so the patch has a ragged organic edge.
    inner = ndi.binary_erosion(tall_c)
    for cy, cx in np.argwhere(tall_c):
        n = 3 if inner[cy, cx] else int(R.integers(1, 3))
        for k in range(n):
            x, y = cx * T + R.uniform(2, 14), cy * T + R.uniform(4, 16)
            if tall_f[min(H - 1, int(y)), min(W - 1, int(x))] < 0.42:
                continue
            items.append((f"grass{int(R.integers(6)) + (0 if inner[cy, cx] else 6)}", x, y))

    # Long blue tree shade falling down and to the right, then contact shadows under everything.
    tree_shade = ndi.gaussian_filter(np.roll(L.up(trees), (7, 5), (0, 1)), 5) * 0.8
    darken(L, img, tree_shade * ~water)
    darken(L, img, oval_shadow(L, items, sizes))
    return L, img, sprites, items


def dusk(L, img):
    """Evening light over the finished picture: shadows go blue, the edges sink into the dusk, highlights stay warm."""
    f = img.astype(float)
    lum = (f @ [0.3, 0.55, 0.15]) / 255
    cool = np.clip(1 - lum * 1.6, 0, 1)[..., None]
    f = f * (1 - 0.35 * cool) + np.array([40, 52, 92]) * 0.35 * cool
    warm = np.clip((lum - 0.55) * 2.5, 0, 1)[..., None]
    f = f + warm * np.array([14, 6, -10])
    vy, vx = (L.yy[:img.shape[0], :img.shape[1]] / img.shape[0] - 0.45), (L.xx[:img.shape[0], :img.shape[1]] / img.shape[1] - 0.5)
    vig = np.clip((vx ** 2 + vy ** 2) * 1.5 - 0.12, 0, 0.3)
    vig = np.round(vig * 10 + L.dither[:img.shape[0], :img.shape[1]] * 0.8) / 10
    f = f * (1 - vig[..., None]) + np.array([24, 28, 52]) * vig[..., None]
    return np.clip(f, 0, 255).astype(np.uint8)


def frames(img_rgba, amp, n=4):
    return [sway(img_rgba, 2 * math.pi * f / n, amp) for f in range(n)]


def still(path):
    rng = np.random.default_rng(1942)
    RAMPS["aster"] = np.array([[110, 90, 140], [150, 126, 184], [190, 166, 220], [222, 206, 240]], float)
    L, img, sprites, items = paint(STILL, STILL_PROPS, rng)
    player = walkers.grid(walkers.PLAYER_DOWN)
    kitten = walkers.grid(walkers.NORANGI_SIT)
    px, py = STILL_PLAYER
    kx, ky = STILL_KITTEN
    people = [("@player", px * T + 8, py * T + 15), ("@kitten", kx * T + 9, ky * T + 15)]
    shadow = oval_shadow(L, [(n, x, y) for n, x, y in people], {"@player": 7, "@kitten": 6})
    darken(L, img, shadow)
    sprites["@player"], sprites["@kitten"] = player, kitten
    for name, x, y in sorted(items + people, key=lambda it: it[2]):
        composite(img, sprites[name], x, y)
    img = dusk(L, img[:, :427].copy())
    save_scaled(img, path)
    print("wrote", path, img.shape)


if __name__ == "__main__":
    if "--still" in sys.argv:
        still(sys.argv[sys.argv.index("--still") + 1])
