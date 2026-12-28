"""The forest map, painted from an ASCII layout (one character per 16-pixel tile).

  ~/artvenv/bin/python scripts/art/forest_map.py --build             content/forest/layout.txt -> public/assets/forest/
  ~/artvenv/bin/python scripts/art/forest_map.py --still out.png     the one screen of plan 02, step 1, at 3x
  add --preview out.png to --build for the whole map as one picture

The legend is in content/forest/map.json. The pack: ground.png (everything flat, shadows baked in), water.png (the
moving water, one frame per row, cropped to where there is water: scene.json says where), atlas.png/.json (what
stands up, sway frames for trees and grass) and scene.json (what stands where; the game sorts by y).
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage as ndi

import map_props as props
import walkers
from map_kit import RAMPS, T, Ground, Layout, composite, darken, fbm, np_rgba, oval_shadow, save_scaled, sway
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RAMPS["aster"] = np.array([[110, 90, 140], [150, 126, 184], [190, 166, 220], [222, 206, 240]], float)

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


def paint(rows, prop_list, rng, grove_rect=None, water_frames=0, extra=None, ground_hook=None):
    """`extra`: more sprites, name -> (make, shadow radius). `ground_hook(L, g, masks)`: paints more ground (the
    village's fields) just before the ground is turned into colour."""
    L = Layout(rows)
    H, W, yy, xx = L.H, L.W, L.yy, L.xx
    trees, water_c, path_c, tall_c = L.cells("T"), L.cells("w=s"), L.cells(",=sxvk"), L.cells("g")
    yard_c = L.cells("HyPJCat")
    shrine_c = L.cells("S")
    grove = np.zeros_like(trees)
    if grove_rect:
        x0, y0, x1, y1 = grove_rect
        grove[y0:y1 + 1, x0:x1 + 1] = True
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
    # The inn yard and the shrine's forecourt: swept earth, lighter than the path.
    yard_f = L.soft(yard_c | shrine_c, 3.0, 0.3, rng)
    yard = yard_f > 0.5
    g.region(yard, 0.62 + (mid - 0.5) * 0.18 + (small - 0.5) * 0.14, "earth")
    path = path | yard

    # Grass blades: short tufts, nearer ones drawn over farther ones.
    spots = rng.random((int(H * W / 11), 2)) * [H, W]
    for y, x in spots[np.argsort(spots[:, 0])]:
        iy, ix = int(y), int(x)
        if path[iy, ix] or water_f[iy, ix] > 0.38 or (floor[iy, ix] and rng.random() < 0.7):
            continue
        base, n, lean = g.light[iy, ix], int(rng.integers(2, 5)), rng.choice([-1, 0, 0, 1])
        kind = g.kind[iy, ix]
        for k in range(n):
            g.dot(ix + (lean if k == n - 1 else 0), iy - k, base - 0.1 + 0.1 * k, kind)
    # Pebbles on the path.
    for _ in range(int(H * W / 400)):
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

    # Ledges: a lit grassy lip along the top of the tile, then an earth face you jump down.
    for cy, cx in np.argwhere(L.cells("v")):
        x0, y0 = cx * T, cy * T
        for x in range(x0 - 1, x0 + T + 1):
            if not 0 <= x < W:
                continue
            j = int(round(1.5 * math.sin(x / 5.0)))
            for d in range(0, 10):
                y = y0 + 3 + j + d
                if d < 2:
                    g.dot(x, y, 0.78 - 0.1 * d, "meadow")
                else:
                    g.dot(x, y, 0.34 - 0.025 * d + (small[y, x] - 0.5) * 0.2, "bank")
            g.dot(x, y0 + 13 + j, 0.08, "bank")
    # The plank bridge and the stepping stones go on after the water, below.

    # Fallen leaves: maple red under the maples, and a few everywhere.
    maples = [(x * T + 8, y * T + 14) for n, x, y in prop_list if n in ("bigmaple", "bigtree")]
    leaf_near = np.zeros((H, W))
    for mx, my in maples:
        leaf_near = np.maximum(leaf_near, np.exp(-(((xx - mx) / 46) ** 2 + ((yy - my + 6) / 30) ** 2)))
    for _ in range(int(H * W / 40)):
        y, x = int(rng.integers(1, H - 1)), int(rng.integers(1, W - 2))
        if water_f[y, x] > 0.4 or rng.random() > 0.08 + 0.9 * leaf_near[y, x] + 0.15 * tree_f[y, x]:
            continue
        kind = "gold" if rng.random() < 0.3 else "leaf"
        v = rng.uniform(0.25, 0.95)
        g.dot(x, y, v, kind)
        if rng.random() < 0.45:
            g.dot(x + 1, y, v - 0.25, kind)
    # Wild asters (쑥부쟁이), the small lilac flower of a Korean autumn, where the sun reaches.
    for _ in range(int(H * W / 740)):
        y, x = int(rng.integers(3, H - 3)), int(rng.integers(3, W - 3))
        if not path[y, x] and water_f[y, x] < 0.25 and tree_f[y, x] < 0.25 and tall_f[y, x] < 0.3:
            for dx, dy, v in ((0, 0, 0.95), (1, 0, 0.75), (0, 1, 0.3)):
                g.dot(x + dx, y + dy, v, "aster" if v > 0.5 else "meadow")

    if ground_hook:
        ground_hook(L, g, {"path": path, "water": water_f > 0.4, "small": small, "mid": mid})
    img = g.rgb()
    wet_mask = wet & ~L.up(L.cells("=s")).astype(bool)
    water_sheet = []
    for f in range(water_frames):  # the current runs on: each frame shifts the streaks and the sky in the water
        a = 2 * math.pi * f / water_frames
        st = np.sin(yy / 2.6 + current * 9 + xx / 11.0 - a)
        fl = 0.62 - 0.42 * depth + (current - 0.5) * 0.22 + 0.07 * st
        g2 = Ground(L)
        g2.light, g2.kind = g.light.copy(), g.kind.copy()
        g2.region(wet, fl, "water")
        gl = wet & (depth > 0.3) & (np.roll(sky, f * 3, 1) > 0.56) & (st > 0.72) & (yy % 2 == 0)
        g2.region(gl, 0.3 + (np.roll(sky, f * 3, 1) - 0.5) * 1.6, "glow")
        g2.region(edge, 0.82, "water")
        water_sheet.append(g2.rgb())
    bridge_planks(L, img, small, water_sheet)

    # ---- things that stand ----
    R = np.random.default_rng(int(rng.integers(1 << 30)))
    sprites, items = {}, []

    def sprite(name, make):
        if name not in sprites:
            sprites[name] = np_rgba(make())
        return sprites[name]

    sizes = {}
    # Trees in four heights, so a tree is never taller than the blocked ground behind it (it must not hide a path).
    TREE_H = {"s": 34, "m": 46, "l": 60, "xl": 74}
    for i in range(3):
        for z, h in TREE_H.items():
            sizes[f"pine{i}{z}"] = 8 + h // 7
            sprite(f"pine{i}{z}", lambda i=i, h=h: props.pine(10 + i * 7 + h, h, int(h * 0.68) + (i % 2) * 6))
            sizes[f"maple{i}{z}"] = 8 + h // 5
            sprite(f"maple{i}{z}", lambda i=i, h=h: props.maple(20 + i + h, h - 4, int(h * 0.9), deep=i % 2 == 1))
            sizes[f"chestnut{i}{z}"] = 8 + h // 5
            sprite(f"chestnut{i}{z}", lambda i=i, h=h: props.chestnut(30 + i + h, h - 4, int(h * 0.9)))
    for name, make, rx in (("bigmaple", lambda: props.maple(7, 84, 80), 30), ("rock", lambda: props.boulder(3, 28, 22), 12),
                           ("rock_s", lambda: props.boulder(4, 16, 12, False), 7), ("persimmon", lambda: props.persimmon(5, 60, 64), 14),
                           ("stump", lambda: props.stump(1), 7), ("bush0", lambda: props.bush(1), 10), ("bush1", lambda: props.bush(2, 26, 17), 11),
                           ("fern", lambda: props.fern(1), 0), ("bigtree", lambda: props.bigtree(2), 34),
                           ("stones", lambda: props.cairn(3), 9), ("branches", lambda: props.branches(4), 12), ("inn", lambda: props.inn(), 0),
                           ("platform", lambda: props.platform(), 18), ("jars", lambda: props.jars(5), 0), ("ricechest", lambda: props.ricechest(), 8),
                           ("shrine", lambda: props.shrine(), 0), ("broom", lambda: props.broom(), 6), ("trunk", lambda: props.trunk(), 14)):
        sprite(name, make)
        sizes[name] = rx
    for name, (make, rx) in (extra or {}).items():
        sprite(name, make)
        sizes[name] = rx
    for i in range(6):
        sprite(f"grass{i}", lambda i=i: props.silvergrass(40 + i))
        sprite(f"grass{i + 6}", lambda i=i: props.silvergrass(60 + i, 16, 18, 2))  # shorter at the edge
        sizes[f"grass{i}"] = sizes[f"grass{i + 6}"] = 0

    # Trees fill the T cells: pines mostly, a maple here and there, chestnuts in the grove.
    def clear_rows(cx, cy, limit=5):
        n = 0
        while n < limit and cy - n - 1 >= 0 and trees[cy - n - 1, cx]:
            n += 1
        return limit if cy - n - 1 < 0 else n

    for cy in range(L.GH):
        for cx in range(L.GW):
            if not trees[cy, cx]:
                continue
            n = clear_rows(cx, cy)
            z = "s" if n <= 1 else "m" if n == 2 else "l" if n == 3 else "xl"
            x, y = cx * T + 8 + R.uniform(-4, 4), cy * T + R.uniform(11, 16)
            edge = cy + 1 < L.GH and not trees[cy + 1, cx]
            if edge and R.random() < 0.2:
                items.append((f"bush{int(R.integers(2))}", x, y))
                continue
            kind = "maple" if mid[min(H - 1, int(y)), min(W - 1, int(x))] + R.uniform(-0.12, 0.12) > 0.64 else "pine"
            if grove[cy, cx] and R.random() < 0.75:
                kind = "chestnut"
            if n == 0:
                items.append((["bush0", "bush1", "fern"][int(R.integers(3))], x, y))
                continue
            if n == 1 and (cx + cy) % 2:
                continue  # leave gaps between the small trees on the very edge: they read as undergrowth, not a wall
            items.append((f"{kind}{int(R.integers(3))}{z}", x, y))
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
    for fr in water_sheet:
        darken(L, fr, tree_shade * ~water)
    return L, img, sprites, items, sizes, (water_sheet, wet_mask)


def grade(img):
    """Evening light: shadows go blue, highlights stay warm. Works on RGB or RGBA (alpha untouched)."""
    out = img.copy()
    f = img[..., :3].astype(float)
    lum = (f @ [0.3, 0.55, 0.15]) / 255
    cool = np.clip(1 - lum * 1.6, 0, 1)[..., None]
    f = f * (1 - 0.35 * cool) + np.array([40, 52, 92]) * 0.35 * cool
    warm = np.clip((lum - 0.55) * 2.5, 0, 1)[..., None]
    f = f + warm * np.array([14, 6, -10])
    out[..., :3] = np.clip(f, 0, 255).astype(np.uint8)
    return out


def dusk(L, img):
    """The still: evening light, and the edges sinking into the dusk (in the game the screen does that)."""
    f = grade(img).astype(float)
    vy, vx = (L.yy[:img.shape[0], :img.shape[1]] / img.shape[0] - 0.45), (L.xx[:img.shape[0], :img.shape[1]] / img.shape[1] - 0.5)
    vig = np.clip((vx ** 2 + vy ** 2) * 1.5 - 0.12, 0, 0.3)
    vig = np.round(vig * 10 + L.dither[:img.shape[0], :img.shape[1]] * 0.8) / 10
    f = f * (1 - vig[..., None]) + np.array([24, 28, 52]) * vig[..., None]
    return np.clip(f, 0, 255).astype(np.uint8)


def frames(img_rgba, amp, n=4):
    return [sway(img_rgba, 2 * math.pi * f / n, amp) for f in range(n)]


def still(path):
    rng = np.random.default_rng(1942)
    L, img, sprites, items, _, _ = paint(STILL, STILL_PROPS, rng)
    player, kitten = walkers.still_sprites()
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


def bridge_planks(L, img, small, water_sheet):
    """Planks across the stream where the path crosses it (=), round stones where the shortcut does (s).
    Drawn on the ground and on every water frame, so the moving water never covers them."""
    targets = [img] + list(water_sheet)
    for cy, cx in np.argwhere(L.cells("=")):
        x0, y0 = cx * T, cy * T
        for y in range(y0, y0 + T):
            for x in range(x0 - 2, x0 + T + 2):
                n = (y - 0) // 4
                rail = x < x0 or x >= x0 + T
                v = 0.18 if (y % 4 == 3 and not rail) else (0.7 if rail else 0.5 + 0.08 * math.sin(n * 2.1) + (small[y, x] - 0.5) * 0.3)
                col = np.array([[60, 36, 26], [104, 66, 42], [146, 98, 60], [180, 132, 84], [206, 166, 110]])[min(4, int(v * 5))]
                for t in targets:
                    t[y, x, :3] = col
    R = np.random.default_rng(5)
    for cy, cx in np.argwhere(L.cells("s")):
        stone = np_rgba(props.stepping_stone(int(R.integers(100))))
        for t in targets:
            composite(t, stone, cx * T + 8 + R.uniform(-1, 1), cy * T + 13)


MARKS = {"R": "rock", "B": "bigtree", "U": "stump", "O": "stones", "b": "broom", "P": "platform", "J": "jars", "C": "ricechest"}
SWAY = {"pine": 1.2, "maple": 1.0, "chestnut": 1.0, "bigtree": 1.3, "grass": 1.6}


def layout_props(L):
    """Landmarks and buildings from the layout's letters, each standing at the bottom middle of its block."""
    out = []
    for ch, name in MARKS.items():
        seen = set()
        for cx, cy in L.where(ch):
            if (cx, cy) in seen:
                continue
            run = [(cx, cy)]
            while (run[-1][0] + 1, cy) in set(L.where(ch)) and ch in "PJ":
                run.append((run[-1][0] + 1, cy))
            seen.update(run)
            out.append((name, (run[0][0] + run[-1][0] + 1) / 2, cy))
    for ch, name in (("H", "inn"), ("S", "shrine")):
        pts = L.where(ch)
        if pts:
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]
            out.append((name, (min(xs) + max(xs) + 1) / 2, max(ys) + 0.15))
    xs = L.where("x")
    for group in (xs[:2], xs[2:]):
        if group:
            out.append(("branches", sum(p[0] for p in group) / len(group) + 0.5, group[0][1]))
    for cx, cy in L.where("k"):
        out.append(("trunk", cx + 0.5, cy))
    return out


def write_pack(out, L, sprites, items, extra=None, tags=()):
    """The atlas (every sprite used, graded like the ground, with sway frames for trees and grass) and scene.json (what
    stands where). Shared by every painted map."""
    used = sorted({n for n, _, _ in items})
    frames = {}
    for n in used:
        img_s = grade(sprites[n])
        amp = next((a for k, a in SWAY.items() if n.startswith(k)), 0)
        frames[n] = [sway(img_s, 2 * math.pi * f / 4, amp) for f in range(4)] if amp else [img_s]
    flat = sorted(((n, i, im) for n, fs in frames.items() for i, im in enumerate(fs)), key=lambda t: -t[2].shape[0])
    AW, x, y, rowh, fj, spots = 1024, 1, 1, 0, {}, []
    for n, i, im in flat:
        h, w = im.shape[:2]
        if x + w + 2 > AW:
            x, y, rowh = 1, y + rowh + 2, 0
        spots.append((im, x, y))
        fj[f"{n}/{i}"] = {"frame": {"x": x, "y": y, "w": w, "h": h}, "rotated": False, "trimmed": False,
                          "spriteSourceSize": {"x": 0, "y": 0, "w": w, "h": h}, "sourceSize": {"w": w, "h": h}}
        x, rowh = x + w + 2, max(rowh, h)
    AH = 1 << math.ceil(math.log2(y + rowh + 2))
    atlas = Image.new("RGBA", (AW, AH))
    for im, ax, ay in spots:
        atlas.paste(Image.fromarray(im), (ax, ay))
    atlas.save(out / "atlas.png")
    (out / "atlas.json").write_text(json.dumps({"frames": fj, "meta": {"image": "atlas.png", "size": {"w": AW, "h": AH}, "scale": "1"}}, separators=(",", ":")))

    scene_items = []
    for n, x, y in sorted(items, key=lambda it: it[2]):
        it = {"s": n, "x": int(round(x)), "y": int(round(y))}
        if len(frames[n]) > 1:
            it["f"] = len(frames[n])
        if n.startswith("grass"):
            it["tile"] = [int(x // T), int((y - 1) // T)]
        if n in tags:
            it["tag"] = n
        scene_items.append(it)
    scene = {"width": L.W, "height": L.H, "tile": T, **(extra or {}), "items": scene_items}
    (out / "scene.json").write_text(json.dumps(scene, separators=(",", ":")))
    print(len(scene_items), "things,", len(frames), "sprites, atlas", AW, AH, [(p.name, p.stat().st_size // 1024) for p in sorted(out.iterdir())])
    return scene


def build(preview_path=None):
    rows = (ROOT / "content/forest/layout.txt").read_text().split("\n")
    meta = json.loads((ROOT / "content/forest/map.json").read_text())
    L0 = Layout(rows)
    marks = layout_props(L0)
    # The painter stands props at (tile x + 0.5, tile y + 14/16); layout_props gives block centres.
    prop_list = [(n, x - 0.5, y) for n, x, y in marks]
    for cx, cy in ((28, 48), (46, 48), (29, 44)):
        if L0.grid[cy, cx] == ".":
            prop_list.append(("persimmon", cx, cy))
    rng = np.random.default_rng(1942)
    L, img, sprites, items, sizes, (water_sheet, wet_mask) = paint(rows, prop_list, rng, meta.get("grove"), water_frames=4)
    out = ROOT / "public/assets/forest"
    out.mkdir(parents=True, exist_ok=True)
    Image.fromarray(grade(img)).save(out / "ground.png")
    ys, xs = np.nonzero(wet_mask)
    wy0, wy1, wx0, wx1 = int(ys.min()), int(ys.max()) + 1, int(xs.min()), int(xs.max()) + 1
    wh = wy1 - wy0
    sheet = np.zeros((wh * len(water_sheet), wx1 - wx0, 4), np.uint8)
    for f, fr in enumerate(water_sheet):
        g = grade(fr)
        sheet[f * wh:(f + 1) * wh, :, :3] = g[wy0:wy1, wx0:wx1]
        sheet[f * wh:(f + 1) * wh, :, 3] = wet_mask[wy0:wy1, wx0:wx1] * 255
    Image.fromarray(sheet).save(out / "water.png")

    scene = write_pack(out, L, sprites, items, {"water": {"x": wx0, "y": wy0, "w": wx1 - wx0, "h": wh, "frames": len(water_sheet)}},
                       tags=("branches", "broom", "trunk"))
    if preview_path:
        pic = grade(img).copy()
        for n, x, y in sorted(items, key=lambda it: it[2]):
            composite(pic, grade(sprites[n]), x, y)
        Image.fromarray(pic).save(preview_path)
        print("preview", preview_path)


if __name__ == "__main__":
    if "--still" in sys.argv:
        still(sys.argv[sys.argv.index("--still") + 1])
    if "--build" in sys.argv:
        build(sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None)
