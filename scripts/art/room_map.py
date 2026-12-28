"""The rooms (plan 04): home and the school, painted from content/<room>/layout.txt.

  ~/artvenv/bin/python scripts/art/room_map.py --build [--preview dir]   -> public/assets/home/, public/assets/school/

Layout: # wall, . floor, D the door out (floor), and the furniture: t low table, C chest, Q quilts, l oil lamp (home);
x desk (two tiles), K the teacher's desk (three tiles), V stove, H shelf, B the blackboard (stands on the back wall).
The back wall is the run of # above the floor: you see its face. Side and front walls are seen from above, as beams.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

import room_props as rp
from forest_map import grade, write_pack
from map_kit import RAMPS, T, Ground, Layout, composite, darken, fbm, np_rgba, oval_shadow, ramp

ROOT = Path(__file__).resolve().parents[2]
RAMPS["ondol"] = ramp("2a1e1c", "4a3424", "6e4e2e", "946a38", "b48a48", "cca85c", "e0c274")  # oiled paper floor
RAMPS["plank"] = ramp("1e1618", "34242a", "4c3430", "664836", "805c40", "9a7450", "b28c60")
RAMPS["plaster"] = ramp("3a3034", "6a5a52", "9a8a76", "c4b498", "e0d4b8", "f0e8d4")
RAMPS["beam"] = ramp("140e10", "24181a", "3a2620", "54382a", "6e4c36")
RAMPS["paper"] = ramp("6a5a48", "a8987c", "d0c4a4", "e8dec4", "f6f0de")
RAMPS["void"] = ramp("08080c", "0e0e14")

PROPS = {"t": ("table", rp.low_table, 10), "C": ("chest", rp.chest, 0), "Q": ("quilts", rp.bedding, 0), "l": ("lamp", rp.oil_lamp, 4),
         "x": ("desk", rp.desk, 0), "K": ("tdesk", rp.teacher_desk, 0), "V": ("stove", rp.stove, 8), "H": ("shelf", rp.shelf, 0),
         "B": ("board", rp.blackboard, 0)}
FLOOR = {"home": "ondol", "school": "plank"}


def blocks(L):
    out = []
    for ch, (name, _, _) in PROPS.items():
        lab, n = ndi.label(L.grid == ch)
        for i in range(1, n + 1):
            ys, xs = np.nonzero(lab == i)
            out.append((name, (xs.min() + xs.max() + 1) / 2 * T, (ys.max() + 1) * T - (1 if ch != "B" else 4)))
    return out


def paint_room(rows, room):
    L = Layout(rows)
    H, W, yy, xx = L.H, L.W, L.yy, L.xx
    rng = np.random.default_rng(1942)
    small, mid = fbm(H, W, 5, rng, 2), fbm(H, W, 20, rng)
    floor_c = ~L.cells("#B")
    floor = L.up(floor_c).astype(bool)
    wall = ~floor
    g = Ground(L)
    g.region(np.ones((H, W), bool), 0.2, "void")
    # the floor
    kind = FLOOR[room]
    if kind == "ondol":  # squares of oiled paper, seams a shade darker, the warm patch nearest the fire lighter
        warm = np.clip(1 - np.hypot((xx - W * 0.3) / W, (yy - H) / H), 0, 1) * 0.12
        light = 0.62 + warm + (mid - 0.5) * 0.12 + (small - 0.5) * 0.08 - (((xx % 24) == 0) | ((yy % 20) == 0)) * 0.16
    else:  # planks running across, their ends staggered
        row = yy // 6
        light = 0.55 + (mid - 0.5) * 0.18 + (small - 0.5) * 0.1 + ((row * 7) % 5 - 2) * 0.03 - ((yy % 6) == 0) * 0.22 - (((xx + row * 37) % 64) == 0) * 0.2
    g.region(floor, light, kind)
    # the back wall: wall cells with floor right below them, and the run above them up to the top
    back = np.zeros_like(floor_c)
    for x in range(L.GW):
        ys = np.nonzero(floor_c[:, x])[0]
        if len(ys):
            back[: ys.min(), x] = True
    back_px = L.up(back).astype(bool)
    top = 0
    face_h = back_px.any(1).nonzero()[0].max() + 1 if back_px.any() else 0
    fy = yy - top
    g.region(back_px, 0.62 + (small - 0.5) * 0.08 + (fy / max(1, face_h)) * 0.1, "plaster")
    g.region(back_px & (fy < 4), 0.35, "beam")  # the beam along the top
    g.region(back_px & (fy >= face_h - 3), 0.3, "beam")  # the skirting where wall meets floor
    posts = back_px & ((xx % 48) < 4)
    g.region(posts, 0.45 + ((xx % 48) == 0) * 0.15, "beam")
    if room == "home":  # paper doors between some posts: a lattice over warm paper
        panel = back_px & ((xx % 48) >= 10) & ((xx % 48) < 42) & (fy >= 7) & (fy < face_h - 4) & (((xx // 48) % 2) == 1)
        g.region(panel, 0.7 + (small - 0.5) * 0.06, "paper")
        g.region(panel & ((((xx % 48) - 10) % 8 == 0) | ((fy - 7) % 6 == 0)), 0.45, "beam")
    else:  # glass windows with the evening outside
        win = back_px & ((xx % 48) >= 10) & ((xx % 48) < 40) & (fy >= 6) & (fy < face_h - 6) & (((xx // 48) % 3) != 1)
        g.region(win, 0.5 + (fy / face_h) * 0.3, "paper")
        g.region(win & ((((xx % 48) - 10) % 15 == 0) | ((fy - 6) % 8 == 0)), 0.4, "beam")
    # side and front walls seen from above: a dark beam with a lit top edge
    side = wall & ~back_px & (ndi.binary_dilation(floor, iterations=T // 2))
    g.region(side, 0.4 + (small - 0.5) * 0.1, "beam")
    g.region(side & ndi.binary_dilation(floor, iterations=2), 0.65, "beam")
    # the doorway: a lighter sill
    door = L.up(L.cells("D")).astype(bool)
    g.region(door, 0.5 + (small - 0.5) * 0.1, "beam")
    g.region(door & ((yy % T) > T - 4), 0.18, "void")
    void = wall & ~back_px & ~side & ~door
    img = g.rgb()
    # a soft shade along the walls on the floor
    near = ndi.gaussian_filter((~floor).astype(float), 5) * floor
    darken(L, img, near * 0.9)
    return L, img, void


def build_room(room, preview_dir=None):
    rows = [r for r in (ROOT / f"content/{room}/layout.txt").read_text().split("\n") if r]
    L, img, void = paint_room(rows, room)
    sprites, sizes = {}, {}
    for ch, (name, make, rx) in PROPS.items():
        sprites[name] = np_rgba(make())
        sizes[name] = rx
    items = blocks(L)
    darken(L, img, oval_shadow(L, [it for it in items if sizes[it[0]] > 0], sizes))
    out = ROOT / f"public/assets/{room}"
    out.mkdir(parents=True, exist_ok=True)
    ground = grade(img)
    ground[void] = (8, 8, 12)  # the same as the camera's background round a room, so the edge doesn't show
    Image.fromarray(ground).save(out / "ground.png")
    write_pack(out, L, sprites, items)
    if preview_dir:
        pic = ground.copy()
        for n, x, y in sorted(items, key=lambda it: it[2]):
            composite(pic, grade(sprites[n]), x, y)
        Image.fromarray(pic).resize((pic.shape[1] * 3, pic.shape[0] * 3), Image.NEAREST).save(f"{preview_dir}/{room}.png")


if __name__ == "__main__":
    if "--build" in sys.argv:
        prev = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
        for room in ("home", "school"):
            build_room(room, prev)
