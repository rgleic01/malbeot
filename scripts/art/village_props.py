"""Things that stand in the village (plan 04), drawn like map_props (sprite_kit, the backdrop's colours, light from the top
left, a person about 28 art pixels tall). Every function returns a PIL RGBA image with the thing's foot at the bottom centre.
A house's paper doors can be lit: they use LIT, which the game (and the still) make glow at dusk and in the dark."""
import math
import random

from map_props import BARK, CLOTH, JAR, PERSIMMON_FRUIT, PLASTER, ROOFTILE, STONE, STRAW, THATCH, TWIG, WOOD, blob
from sprite_kit import E, L, P, Ramp, S, Spr, np

LIT = Ramp('6a4020', 'e8b060', 'f8cc7c', 'ffe0a0', 'fff2cc')  # paper doors with a lamp behind them
MUD = Ramp('2e2024', '5a4038', '7c5c48', '9c7a5c', 'b8987a')  # a mud-and-stone chimney, the walls of a yard
CABBAGE = Ramp('1a2e22', '2e5034', '4a7a40', '74a050', 'a8c878')
PEPPER = Ramp('3a0e10', '8a1c1a', 'b8301e', 'd8502a')
GLASS = Ramp('1a1e2a', '2c3446', '445068', '6a7a92', '9aaabc')
SMOKE = (196, 186, 200)


def _roof_rope(s, m, w, top, bottom, n, seed):
    """Straw rope over a thatched roof: a few lines down the slope, darker where they press in."""
    R = random.Random(seed)
    for i in range(n):
        x0 = w * (i + 1) / (n + 1) + R.uniform(-3, 3)
        for y in range(int(top), int(bottom)):
            x = int(round(x0 + (x0 - w / 2) * (y - top) / max(1, bottom - top) * 0.25))
            if 0 <= x < w and m[y, x]:
                s.I[y, x] = max(0, s.I[y, x] - 2)


def house(seed, w=100, h=70, lit=False, gotgam=True, chimney="right"):
    """초가집: a thatched farmhouse with mud walls, a wooden porch, paper doors and a dark kitchen door;
    strings of drying persimmons (곶감) under the eaves, and a low chimney at one end."""
    R = random.Random(seed)
    s = Spr(w, h)
    base, wall_top = h - 2, h - 28
    paper = LIT if lit else PLASTER
    if chimney:
        cx = w - 9 if chimney == "right" else 5
        s.add('chim', MUD, P((cx, base), (cx, wall_top - 18), (cx + 6, wall_top - 18), (cx + 6, base)), r=2)
        s.add('chimtop', MUD, P((cx - 1, wall_top - 17), (cx - 1, wall_top - 20), (cx + 7, wall_top - 20), (cx + 7, wall_top - 17)), flat=3)
    s.add('wall', PLASTER, P((10, base), (10, wall_top), (w - 12, wall_top), (w - 12, base)), r=6)
    span = (w - 22) / 4
    posts = [10 + span * i for i in range(5)]
    for x in posts:
        s.add('post', WOOD, P((x, base), (x, wall_top), (x + 3, wall_top), (x + 3, base)), flat=2)
    s.add('beam', WOOD, P((8, wall_top + 3), (8, wall_top), (w - 10, wall_top), (w - 10, wall_top + 3)), flat=1)
    kitchen = R.choice((0, 3))
    for i in range(4):
        x0, x1 = posts[i] + 4, posts[i] + span - 1
        if i == kitchen:
            s.add('open', ROOFTILE, P((x0 + 1, base - 2), (x0 + 1, wall_top + 7), (x1 - 1, wall_top + 7), (x1 - 1, base - 2)), flat=0)
            continue
        if i in (1, 2) or R.random() < 0.5:
            s.add('door', paper, P((x0 + 1, base - 9), (x0 + 1, wall_top + 6), (x1 - 1, wall_top + 6), (x1 - 1, base - 9)), flat=3)
            for k in (1, 2):
                xx = x0 + 1 + (x1 - x0 - 2) * k / 3
                s.add('lat', WOOD, P((xx, base - 9), (xx, wall_top + 6), (xx + 1, wall_top + 6), (xx + 1, base - 9)), flat=2, line=False)
            s.add('latx', WOOD, P((x0 + 1, wall_top + 13), (x0 + 1, wall_top + 12), (x1 - 1, wall_top + 12), (x1 - 1, wall_top + 13)), flat=2, line=False)
    # the porch (maru) along the middle rooms
    mx0, mx1 = posts[1] - 2, posts[3] + 5
    s.add('maru', WOOD, P((mx0, base + 1), (mx0 + 1, base - 7), (mx1 - 1, base - 7), (mx1, base + 1)), flat=3)
    for x in range(int(mx0) + 4, int(mx1) - 2, 5):
        s.add('gap', WOOD, P((x, base), (x, base - 6), (x + 1, base - 6), (x + 1, base)), flat=1, line=False)
    s.add('stone', STONE, E(posts[2] + 1, base, 6, 2.2), flat=3)
    # the thatch: a soft mound, lower than the inn's
    top = wall_top - 26
    roof = S((2, wall_top + 5), (6, wall_top - 10), (24, wall_top - 23), (w / 2, top), (w - 24, wall_top - 23), (w - 6, wall_top - 10),
             (w - 2, wall_top + 5), (w / 2, wall_top + 8), t=0.9)
    s.add('roof', THATCH, roof, ball=(w * 0.42, wall_top - 16, w * 0.62, 28), cuts=(.1, .35, .62, .85))
    m = s.lay['roof']
    for y in range(0, h, 2):
        for x in range(R.randrange(3), w, 3):
            if m[y, x] and R.random() < 0.5:
                s.I[y, x] = max(0, s.I[y, x] - 1)
    _roof_rope(s, m, w, top + 2, wall_top + 4, 4, seed)
    s.add('rope', STRAW, L((18, wall_top - 15), (w / 2, top + 3), (w - 18, wall_top - 15), w=1.4), flat=1, line=False)
    if gotgam:
        for x in R.sample([int(p + span / 2) for p in posts[:4]], 2):
            for k in range(5):
                s.add(f'g{x}{k}', PERSIMMON_FRUIT, E(x, wall_top + 9 + k * 3.2, 1.6, 1.5), flat=2 if k % 2 else 1, line=False)
            s.add(f'gs{x}', STRAW, P((x, wall_top + 5), (x, wall_top + 8), (x + 1, wall_top + 8), (x + 1, wall_top + 5)), flat=1, line=False)
    return s.out()


def school(seed=3, w=184, h=84, lit=False):
    """The village school: a long, plain, single-storey wooden building with a dark tiled roof and a row of glass windows."""
    s = Spr(w, h)
    base, wall_top = h - 2, h - 34
    s.add('found', STONE, P((6, base), (6, base - 4), (w - 6, base - 4), (w - 6, base)), flat=2)
    s.add('wall', WOOD, P((8, base - 4), (8, wall_top), (w - 8, wall_top), (w - 8, base - 4)), flat=3)
    for y in range(int(wall_top) + 3, int(base) - 4, 3):  # clapboard
        s.add(f'b{y}', WOOD, P((8, y), (8, y - 1), (w - 8, y - 1), (w - 8, y)), flat=2, line=False)
    door_x = w / 2 - 9
    glass = LIT if lit else GLASS
    for x in range(14, w - 18, 17):
        if door_x - 14 < x < door_x + 18:
            continue
        s.add(f'win{x}', WOOD, P((x, base - 10), (x, wall_top + 5), (x + 13, wall_top + 5), (x + 13, base - 10)), flat=4)
        s.add(f'gl{x}', glass, P((x + 1.5, base - 11.5), (x + 1.5, wall_top + 6.5), (x + 11.5, wall_top + 6.5), (x + 11.5, base - 11.5)), flat=2 if not lit else 3)
        s.add(f'mu{x}', WOOD, P((x + 6, base - 11), (x + 6, wall_top + 6), (x + 7, wall_top + 6), (x + 7, base - 11)), flat=4, line=False)
        s.add(f'mh{x}', WOOD, P((x + 1, wall_top + 13), (x + 1, wall_top + 12), (x + 12, wall_top + 12), (x + 12, wall_top + 13)), flat=4, line=False)
    # the porch: two posts and a small roof over the doors
    s.add('door', WOOD, P((door_x, base - 4), (door_x, wall_top + 4), (door_x + 18, wall_top + 4), (door_x + 18, base - 4)), flat=1)
    s.add('doorm', WOOD, P((door_x + 8.5, base - 4), (door_x + 8.5, wall_top + 4), (door_x + 9.5, wall_top + 4), (door_x + 9.5, base - 4)), flat=3, line=False)
    s.add('step', STONE, P((door_x - 4, base + 1), (door_x - 3, base - 4), (door_x + 21, base - 4), (door_x + 22, base + 1)), flat=3)
    # the roof: a long hip roof
    roof = P((0, wall_top + 3), (16, wall_top - 26), (w - 16, wall_top - 26), (w, wall_top + 3), (w - 4, wall_top + 5), (4, wall_top + 5))
    s.add('roof', ROOFTILE, roof, ball=(w * 0.4, wall_top - 18, w * 0.7, 30), cuts=(.12, .4, .7, .88))
    m = s.lay['roof']
    for y in range(h):
        for x in range(w):
            if m[y, x] and (y - int(wall_top)) % 4 == 0:
                s.I[y, x] = max(0, s.I[y, x] - 1)
    s.add('ridge', ROOFTILE, P((14, wall_top - 24), (14, wall_top - 28), (w - 14, wall_top - 28), (w - 14, wall_top - 24)), flat=1)
    s.add('proof', ROOFTILE, P((door_x - 8, wall_top + 7), (door_x + 2, wall_top - 2), (door_x + 16, wall_top - 2), (door_x + 26, wall_top + 7)), flat=2)
    return s.out()


def bell(w=14, h=36):
    """The school bell on a wooden post: rung at the start of the day."""
    s = Spr(w, h)
    s.add('post', WOOD, P((5, h - 1), (5, 2), (8, 2), (8, h - 1)), flat=2)
    s.add('arm', WOOD, P((5, 5), (5, 2), (13, 2), (13, 5)), flat=3)
    s.add('bell', Ramp('3a2a10', '8a6a2a', 'b8943c', 'e0c460'), S((9, 8), (12, 8), (13.5, 16), (7.5, 16)), ball=(10, 10, 4, 6), cuts=(.2, .5, .8))
    return s.out()


def well(seed=2, w=34, h=34):
    """우물: a round stone well with a wooden frame, a pulley and a bucket on the rim."""
    s = Spr(w, h)
    cx, top = w / 2, h - 14
    s.add('post', WOOD, P((3, h - 6), (3, 3), (6, 3), (6, h - 6)), flat=2)
    s.add('post2', WOOD, P((w - 6, h - 6), (w - 6, 3), (w - 3, 3), (w - 3, h - 6)), flat=2)
    s.add('bar', WOOD, P((1, 6), (1, 2), (w - 1, 2), (w - 1, 6)), flat=3)
    s.add('rope', STRAW, L((cx, 6), (cx, top - 2), w=1), flat=1, line=False)
    s.add('ring', STONE, S((3, top), (3, h - 3), (cx, h - 1), (w - 3, h - 3), (w - 3, top), (cx, top + 4)), r=3)
    R = random.Random(seed)
    for i in range(7):  # the stones of the ring's face
        x = 5 + i * (w - 10) / 6
        s.add(f'st{i}', STONE, blob(x, h - 6 + R.uniform(-1, 1), 2.6, 2.2, seed + i, 7, 0.2), r=2, bias=-0.05)
    s.add('rim', STONE, E(cx, top, w / 2 - 3, 5.5), flat=4)
    s.add('water', Ramp('0e1424', '141c34', '1a2a48', '22405e'), E(cx, top, w / 2 - 7, 3), flat=1)
    s.add('bucket', WOOD, P((w - 12, top - 1), (w - 11, top - 7), (w - 5, top - 7), (w - 4, top - 1)), flat=3)
    return s.out()


def stone_wall(seed, horizontal=True):
    """돌담: one tile of a dry-stone yard wall with a little straw cap. Horizontal runs face you; side runs are narrow."""
    R = random.Random(seed)
    if horizontal:
        w, h = 18, 18
        s = Spr(w, h)
        s.add('core', MUD, P((0, h - 1), (0, 6), (w, 6), (w, h - 1)), flat=1)
        for row, y in enumerate((h - 4, h - 9)):
            for i in range(3):
                x = 3 + i * 6 + (3 if row else 0) + R.uniform(-1, 1)
                s.add(f's{row}{i}', STONE, blob(x, y, 3.4, 2.8, seed + row * 7 + i, 8, 0.22), r=2, bias=R.uniform(-0.15, 0.05))
        s.add('cap', STRAW, S((-1, 7), (2, 2), (w - 2, 2), (w + 1, 7), (w / 2, 8)), ball=(w * 0.4, 4, w * 0.6, 5), cuts=(.2, .5, .8))
        return s.out()
    # A side run, seen from above: the straw cap runs on along the top, stones showing either side of it.
    w, h = 12, 17
    s = Spr(w, h)
    s.add('core', MUD, P((1, h), (1, 0), (w - 1, 0), (w - 1, h)), flat=1, line=False)
    for i in range(3):
        for x in (2.5, w - 2.5):
            s.add(f's{i}{x}', STONE, blob(x, 2.5 + i * 6 + R.uniform(-0.5, 0.5), 2.4, 2.8, seed + i, 7, 0.2), r=2, bias=R.uniform(-0.15, 0.05))
    s.add('cap', THATCH, P((3, h), (3, 0), (w - 3, 0), (w - 3, h)), flat=3, line=False)
    s.add('capl', THATCH, P((w - 5, h), (w - 5, 0), (w - 3, 0), (w - 3, h)), flat=2, line=False)
    s.add('capd', THATCH, P((3, h), (3, 0), (4, 0), (4, h)), flat=4, line=False)
    for y in range(1, h, 3):  # straw streaks
        s.add(f'cs{y}', THATCH, P((5, y + 1), (5, y), (6, y), (6, y + 1)), flat=1, line=False)
    return s.out(outline=False)


def fence(seed, horizontal=True):
    """싸리 울타리: a fence of bundled bush-clover twigs, tied with straw."""
    R = random.Random(seed)
    w, h = (17, 16) if horizontal else (6, 17)
    s = Spr(w, h)
    if horizontal:
        for x in range(1, w, 2):
            top = 2 + R.uniform(-1.5, 1.5)
            s.add(f't{x}', TWIG, L((x, h - 1), (x + R.uniform(-0.6, 0.6), top), w=1.3), flat=2 + (x // 2) % 2, line=False)
        s.add('tie', STRAW, P((0, 8), (0, 6), (w, 6), (w, 8)), flat=2)
    else:
        s.add('t', TWIG, P((1, h), (1, 0), (w - 1, 0), (w - 1, h)), flat=2, line=False)
        for y in range(1, h, 3):
            s.add(f'l{y}', TWIG, P((1, y + 1), (1, y), (w - 1, y), (w - 1, y + 1)), flat=3, line=False)
        return s.out(outline=False)
    return s.out()


def haystack(seed, w=24, h=28):
    """볏가리: a round stack of rice straw with a little hat."""
    s = Spr(w, h)
    s.add('stack', STRAW, S((2, h - 1), (1, h - 12), (w / 2, 6), (w - 1, h - 12), (w - 2, h - 1)), ball=(w * 0.4, h * 0.55, w * 0.55, h * 0.5), cuts=(.12, .4, .7))
    m = s.lay['stack']
    R = random.Random(seed)
    for y in range(h):
        for x in range(w):
            if m[y, x] and (x + y // 3) % 3 == 0 and R.random() < 0.6:
                s.I[y, x] = max(0, s.I[y, x] - 1)
    s.add('hat', THATCH, S((w / 2 - 6, 9), (w / 2, 0), (w / 2 + 6, 9), (w / 2, 10)), ball=(w * 0.42, 5, 6, 5), cuts=(.2, .5, .8))
    return s.out()


def sheaves(seed, w=12, h=14):
    """볏단: sheaves of cut rice stood together on the paddy to dry."""
    R = random.Random(seed)
    s = Spr(w, h)
    for i, x in enumerate((3, 6, 9)):
        s.add(f'sh{i}', STRAW, S((x - 2.5, h - 1), (x - 1.5, 3 + R.uniform(-1, 1)), (x + 1.5, 3), (x + 2.5, h - 1)), ball=(x - 1, h * 0.45, 3, h * 0.6), cuts=(.2, .5, .8))
    s.add('tie', THATCH, P((1, h - 6), (1, h - 7), (w - 1, h - 7), (w - 1, h - 6)), flat=1, line=False)
    return s.out()


def cabbage(seed, w=11, h=9):
    """배추 in the autumn field."""
    R = random.Random(seed)
    s = Spr(w, h)
    s.add('c', CABBAGE, blob(w / 2, h / 2 + 0.5, w / 2 - 1, h / 2 - 1, seed, 9, 0.18), ball=(w * 0.38, h * 0.38, w / 2, h / 2), cuts=(.15, .45, .75, .92))
    s.add('v', CABBAGE, L((w / 2 + R.uniform(-1, 1), h - 2), (w / 2, 2.5), w=0.9), flat=4, line=False)
    return s.out()


def peppers(seed, w=28, h=13):
    """Red peppers drying on a straw mat."""
    R = random.Random(seed)
    s = Spr(w, h)
    s.add('mat', STRAW, E(w / 2, h / 2, w / 2 - 1, h / 2 - 1), flat=2)
    for _ in range(26):
        x, y = R.uniform(4, w - 4), R.uniform(3, h - 3)
        if ((x - w / 2) / (w / 2 - 3)) ** 2 + ((y - h / 2) / (h / 2 - 2.5)) ** 2 < 1:
            s.add('p', PEPPER, E(x, y, 2, 0.9, R.uniform(-60, 60)), flat=R.choice((1, 2, 3)), line=False)
    return s.out()


def laundry(seed, w=44, h=30):
    """A washing line between two poles: a white jacket and a blue skirt."""
    s = Spr(w, h)
    for x in (2, w - 4):
        s.add(f'p{x}', WOOD, P((x, h - 1), (x, 2), (x + 2, 2), (x + 2, h - 1)), flat=2)
    s.add('line', TWIG, L((3, 5), (w / 2, 8), (w - 3, 5), w=0.8), flat=1, line=False)
    s.add('jacket', PLASTER, P((9, 7), (21, 8), (22, 18), (8, 17)), flat=3)
    s.add('skirt', CLOTH['b'], P((25, 8), (34, 7), (37, 22), (23, 22)), flat=2)
    return s.out()


def smoke(seed, w=22, h=44):
    """Evening smoke from a chimney, as RGBA: a thin dithered column that leans and spreads (rice being cooked)."""
    R = np.random.default_rng(seed)
    out = np.zeros((h, w, 4), np.uint8)
    bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
    phase = R.uniform(0, 6)
    for y in range(h):
        u = 1 - y / h  # 0 at the chimney, 1 at the top
        cx = w * 0.3 + u * u * w * 0.5 + math.sin(u * 5 + phase) * 1.5
        rad = 1.6 + u * 5
        dens = (1 - u) ** 0.6 * 1.05
        for x in range(w):
            d = abs(x - cx) / rad
            if d < 1 and dens * (1 - d * d) > bayer[y % 4, x % 4]:
                out[y, x] = (*SMOKE, 255)
    return out
