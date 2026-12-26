"""Things that stand on the forest map, drawn with sprite_kit like the battle backdrop (clean coloured outlines, a few
flat tones, light from the top left) but at map size: a person is about 28 art pixels tall.
Every function returns a PIL RGBA image with the thing's foot at the bottom centre."""
import math
import random

from sprite_kit import E, L, P, Ramp, S, Spr, T, np

# The battle backdrop's colours (forest_dusk.py), so the map and the fight feel like one place.
BARK = Ramp('2a1820', '4a2a2a', '74402e', 'a05c38')
NEEDLE = Ramp('142824', '1d3a30', '2c5440', '467452', '6e9660')
MAPLE = Ramp('3a1418', '8a2a20', 'c04a24', 'e8762e', 'f8a848')
MAPLE_DEEP = Ramp('3a1418', '6e2020', '9a3424', 'c45a2c', 'e08a3a')
PERSIMMON_FRUIT = Ramp('5a1f1a', 'c04a1c', 'ee7a24', 'ffa844', 'ffd890')
TWIG = Ramp('24181e', '3c2a2a', '5a3e34', '7c5a42')
DRY_LEAF = Ramp('3a1a18', '8a3420', 'b8542a', 'd8823a')
STONE = Ramp('262c34', '4a545a', '6c787a', '93a09a', 'bcc4b4')
MOSS = Ramp('1e2a22', '3a4a2c', '5a6a34', '7c8a44')
STEM = Ramp('3a3020', '6a5a3a', '94845a', 'b8a878')
PLUME = Ramp('7a6a62', 'a8948a', 'cdb8a8', 'e8d8c4')
BUSH = Ramp('1a2a26', '2c4434', '46603c', '6e8048', '98a058')


def blob(cx, cy, rx, ry, seed, n=13, wob=0.14):
    """A lumpy closed shape round (cx, cy)."""
    R = random.Random(seed)
    k1, k2 = R.uniform(0, 6), R.uniform(0, 6)
    return S(*[(cx + rx * math.cos(a) * (1 + wob * math.sin(5 * a + k1)), cy + ry * math.sin(a) * (1 + wob * math.cos(4 * a + k2)))
               for a in [i * 2 * math.pi / n for i in range(n)]])


def pine(seed, h=64, w=44):
    """A Korean red pine: a leaning red-brown trunk and ragged, uneven clouds of needles."""
    R = random.Random(seed)
    s = Spr(w, h)
    cx, lean = w / 2, R.uniform(-5, 5)
    s.add('t', BARK, T([(cx, h - 1), (cx + lean * 0.4, h * 0.65), (cx + lean, h * 0.25)], [5, 4, 2.2]), r=2)
    clouds = []
    for i in range(R.randint(4, 5)):
        u = 0.32 + i * 0.15 + R.uniform(-0.04, 0.04)
        side = R.choice((-1, 1)) if i else -1
        span = (0.42 - u * 0.25) * R.uniform(0.7, 1.05)
        x, y = cx + lean * u, h * (1 - u)
        X = x + side * w * span
        s.add('b', BARK, T([(x, y + 3), (X, y)], [2, 1.2]), r=1)
        clouds.append((X - side * w * span * 0.4, y - 3, w * span * 0.75 + 4, 5.5 - u * 1.5))
    clouds.append((cx + lean, h * 0.14, 8, 5))
    for i, (x, y, rx, ry) in enumerate(clouds):
        for k in range(3):  # each cloud is three lumps, so the edge is ragged
            ox = (k - 1) * rx * 0.45 + R.uniform(-1.5, 1.5)
            s.add('l', NEEDLE, blob(x + ox, y + R.uniform(-1.5, 1.5) + abs(k - 1), rx * 0.6, ry * (1.0 if k == 1 else 0.8), seed * 7 + i * 3 + k, 11, 0.2),
                  ball=(x - rx * 0.2, y - ry * 0.5, rx * 1.1, ry * 1.6), cuts=(.15, .42, .7, .9), line=False)
    leaf_texture(s, ['l'], seed, 0.12)
    return s.out()


def leaf_texture(s, layers, seed, density=0.16):
    """Small dabs of lighter and darker leaves inside a crown, more light on the top left."""
    R = random.Random(seed)
    m = np.zeros((s.h, s.w), bool)
    for n in layers:
        m |= s.lay.get(n, m)
    ys, xs = np.nonzero(m)
    for i in range(int(len(ys) * density)):
        k = R.randrange(len(ys))
        y, x = ys[k], xs[k]
        up = (x / s.w) + (y / s.h) < 0.9
        d = 1 if (R.random() < (0.65 if up else 0.3)) else -1
        top = len(s.ramps[s.R[y, x]].c) - 1
        for dx in (0, 1):
            if x + dx < s.w and m[y, x + dx]:
                s.I[y, x + dx] = int(np.clip(s.I[y, x + dx] + d, 0, top))


def maple(seed, h=60, w=56, deep=False):
    """A maple in full October red: a big round crown of leaf clumps over a short trunk."""
    R = random.Random(seed)
    s = Spr(w, h)
    cx = w / 2
    leaf = MAPLE_DEEP if deep else MAPLE
    s.add('t', BARK, T([(cx, h - 1), (cx + R.uniform(-1.5, 1.5), h * 0.6)], [w * 0.11, w * 0.08]), r=2)
    for k in (-1, 1):
        s.add('t', BARK, T([(cx, h * 0.8), (cx + k * w * 0.2, h * 0.6)], [3, 1.6]), r=1)
    cy = h * 0.42
    clumps = [(cy + h * 0.1, cx + k * w * 0.27) for k in (-1, 1)]
    clumps += [(cy + math.sin(a) * h * 0.14, cx + math.cos(a) * w * 0.24) for a in [i / 7 * 2 * math.pi + R.uniform(-0.2, 0.2) for i in range(7)]]
    clumps += [(cy - h * 0.12, cx - w * 0.05), (cy, cx)]
    for i, (y, x) in enumerate(sorted(clumps)):
        s.add('c', leaf, blob(x, y, w * 0.2, h * 0.15, seed * 11 + i), ball=(x - w * 0.04, y - h * 0.04, w * 0.24, h * 0.19), cuts=(.12, .38, .66, .86), line=False)
    s.add('c', leaf, blob(cx, cy, w * 0.43, h * 0.3, seed * 13, 15, 0.08), ball=(cx - w * 0.08, cy - h * 0.1, w * 0.5, h * 0.4), cuts=(.12, .38, .66, .86), line=False,
          m=s.mask(blob(cx, cy, w * 0.43, h * 0.3, seed * 13, 15, 0.08)) & ~s.lay['c'] if 'c' in s.lay else None)
    leaf_texture(s, ['c'], seed)
    return s.out()


def persimmon(seed, h=58, w=54):
    """A persimmon tree in late October: its leaves mostly gone, a wide crown of bare twigs hung with orange fruit."""
    R = random.Random(seed)
    s = Spr(w, h)
    cx = w / 2
    s.add('t', TWIG, T([(cx, h - 1), (cx - 1, h * 0.72), (cx + 1, h * 0.58)], [6, 5, 4]), r=2)
    tips = []

    def grow(x, y, a, ln, wd, depth):
        X, Y = x + math.cos(a) * ln, y + math.sin(a) * ln * 0.8
        s.add('b', TWIG, T([(x, y), ((x + X) / 2 + R.uniform(-1.5, 1.5), (y + Y) / 2 + R.uniform(-1.5, 1.5)), (X, Y)], [wd, wd * 0.8, max(1, wd * 0.6)]), r=1)
        if depth == 0:
            tips.append((X, Y))
            return
        for k in (-1, 1):
            grow(X, Y, a + k * R.uniform(0.35, 0.7), ln * R.uniform(0.55, 0.7), max(1, wd * 0.7), depth - 1)

    for a in (-2.5, -1.95, -1.2, -0.65):
        grow(cx, h * 0.6, a + R.uniform(-0.1, 0.1), w * 0.26, 3, 2)
    for x, y in tips:
        if R.random() < 0.5:
            s.add('lf', DRY_LEAF, E(x + R.uniform(-2, 2), y + R.uniform(-1, 1), 2.6, 1.4, R.uniform(-40, 40)), r=1)
    for x, y in R.sample(tips, min(len(tips), 11)):
        y = y + R.uniform(1, 3)
        s.add('f', PERSIMMON_FRUIT, E(x, y, 2.4, 2.2), ball=(x, y, 3, 2.6), cuts=(.12, .42, .8, .95))
    return s.out()


def boulder(seed, w=26, h=20, moss=True):
    R = random.Random(seed)
    s = Spr(w, h)
    s.add('r', STONE, blob(w * 0.55, h * 0.62, w * 0.4, h * 0.34, seed, 11, 0.1), r=5)
    s.add('r2', STONE, blob(w * 0.4, h * 0.55, w * 0.32, h * 0.4, seed + 1, 11, 0.12), r=6)
    if moss:
        s.paint(['r', 'r2'], MOSS, blob(w * 0.42, h * 0.3, w * 0.28, h * 0.16, seed + 2), flat=2)
    return s.out()


def bush(seed, w=24, h=16, ramp=BUSH):
    R = random.Random(seed)
    s = Spr(w, h)
    for i in range(4):
        x = w * (0.3 + 0.13 * i) + R.uniform(-1, 1)
        s.add('b', ramp, blob(x, h * 0.58 - (i % 2) * 2, w * 0.22, h * 0.32, seed * 5 + i), r=4)
    return s.out()


def silvergrass(seed, w=18, h=24, plumes=5):
    """One clump of 억새 (silver grass), the tall grass you walk through: blades fan out from a narrow root,
    plumes catching the dusk. Darker blades at the back and the root, so a clump stands up off the ground."""
    R = random.Random(seed)
    s = Spr(w, h)
    root = w / 2
    blades = sorted([(R.uniform(-1, 1), R.uniform(0.25, 0.55)) for _ in range(16)], key=lambda b: -abs(b[0]))
    for spread, top in blades:
        x0 = root + spread * 2.5
        tx = root + spread * (w / 2 - 1) + R.uniform(-1.5, 1.5)
        ty = h * top
        tone = 0 if abs(spread) > 0.75 else R.choice((1, 1, 2, 2, 3))
        s.add('g', STEM, T([(x0, h), (root + spread * w * 0.28, (h + ty) / 2 + 2), (tx, ty)], [2.4, 1.8, 0.8]), r=1, line=False, flat=tone)
    for i in range(plumes):
        spread = R.uniform(-0.8, 0.8)
        tx, ty = root + spread * (w / 2 - 2), R.uniform(3, 8)
        s.add('s', STEM, T([(root + spread * 2, h * 0.7), (tx, ty + 3)], [1.2, 1.0]), r=1, line=False, flat=2)
        s.add('p', PLUME, T([(tx, ty + 5), (tx + 1.5, ty + 1), (tx + 4, ty - 2)], [2.0, 3.2, 1.0]), r=2, line=False, cuts=(.25, .6))
    s.add('root', STEM, E(root, h - 1, 3.5, 1.6), flat=0, line=False)
    return s.out(outline=False)


def stump(seed, w=18, h=14):
    s = Spr(w, h)
    s.add('s', BARK, P((3, h - 2), (4, 5), (w - 4, 5), (w - 3, h - 2)), r=3)
    s.add('top', Ramp('4a2a2a', 'a07a58', 'c49c70', 'dcbc8c'), E(w / 2, 5, w / 2 - 3.5, 2.4), flat=1)
    s.add('ring', Ramp('4a2a2a', 'a07a58', 'c49c70', 'dcbc8c'), E(w / 2, 5, w / 2 - 6, 1.2), flat=2, line=False)
    return s.out()


def fern(seed, w=16, h=11):
    R = random.Random(seed)
    s = Spr(w, h)
    for a in np.linspace(0.35, math.pi - 0.35, 6):
        ln = h * R.uniform(0.7, 1.0)
        s.add('f', MOSS, T([(w / 2, h), (w / 2 + math.cos(a) * ln * 0.6, h - math.sin(a) * ln * 0.8), (w / 2 + math.cos(a) * ln, h - math.sin(a) * ln * 0.7 + 2)], [1.6, 1.4, 0.8]),
              r=1, line=False, flat=R.choice((1, 2, 3)))
    return s.out(outline=False)


# ---- plan 02: the rest of the forest ------------------------------------------------------------------------------

CHESTNUT = Ramp('2a2a14', '5a5a1c', '8a8424', 'b8ac34', 'dccc5c')  # chestnut leaves turning yellow-green
ZELKOVA = Ramp('2a1414', '6a2a1c', '9c4424', 'c8682c', 'e89a44')
PLASTER = Ramp('4a3a34', 'a89880', 'cfc0a0', 'e8dcc0', 'f6eedc')
THATCH = Ramp('2a2014', '5a4428', '846a3c', 'ac9050', 'ccb070')
WOOD = Ramp('2a1810', '54321e', '7c5030', 'a07044', 'c49460')
ROOFTILE = Ramp('1a1c24', '2e323e', '464c58', '646c76', '8a929a')
CLOTH = {'r': Ramp('4a1414', 'a8302a', 'd85a3a', 'f08a5a'), 'b': Ramp('141c3a', '2a4a8a', '4a72b4', '7aa0d4'),
         'y': Ramp('4a3a14', 'b8902a', 'e0b840', 'f4dc78'), 'w': Ramp('5a5650', 'c8c2b4', 'e8e2d4', 'fcf8ee'),
         'g': Ramp('14301e', '2a6a3a', '4a9450', '7cbc6c')}
JAR = Ramp('1e1410', '3e2618', '5c3a22', '7e5232', 'a87448')
LANTERN = Ramp('6a2414', 'd8582a', 'f8902c', 'ffc45a', 'fff0b0')
STRAW = Ramp('4a3a20', '8a7040', 'b8984c', 'dcc070')


def chestnut(seed, h=58, w=54):
    """A chestnut tree: a broad yellow-green crown, a stout grey-brown trunk."""
    R = random.Random(seed)
    s = Spr(w, h)
    cx = w / 2
    s.add('t', BARK, T([(cx, h - 1), (cx + R.uniform(-2, 2), h * 0.58)], [w * 0.13, w * 0.09]), r=2)
    cy = h * 0.4
    for i in range(10):
        a = i / 10 * 2 * math.pi + R.uniform(-0.25, 0.25)
        x, y = cx + math.cos(a) * w * 0.24, cy + math.sin(a) * h * 0.14
        s.add('c', CHESTNUT, blob(x, y, w * 0.2, h * 0.14, seed * 17 + i), ball=(x - 3, y - 3, w * 0.24, h * 0.18), cuts=(.12, .38, .66, .86), line=False)
    s.add('c', CHESTNUT, blob(cx, cy - h * 0.06, w * 0.22, h * 0.15, seed * 19), ball=(cx - 4, cy - 8, w * 0.28, h * 0.2), cuts=(.12, .38, .66, .86), line=False)
    leaf_texture(s, ['c'], seed, 0.18)
    return s.out()


def bigtree(seed, h=118, w=104):
    """The big tree the clues talk about: an old zelkova in rust and gold, clearly the biggest thing on any screen."""
    R = random.Random(seed)
    s = Spr(w, h)
    cx = w / 2
    s.add('t', BARK, T([(cx, h - 1), (cx - 2, h * 0.75), (cx + 1, h * 0.5)], [w * 0.17, w * 0.13, w * 0.09]), r=3)
    for k in (-1, 1):
        s.add('t', BARK, T([(cx + k * 2, h - 3), (cx + k * w * 0.16, h - 1)], [5, 2]), r=1)
        s.add('t', BARK, T([(cx, h * 0.62), (cx + k * w * 0.26, h * 0.42), (cx + k * w * 0.36, h * 0.3)], [7, 4, 2]), r=2)
    cy = h * 0.36
    clumps = [(cy + math.sin(a) * h * 0.17, cx + math.cos(a) * w * 0.3) for a in [i / 11 * 2 * math.pi + R.uniform(-0.2, 0.2) for i in range(11)]]
    clumps += [(cy + R.uniform(-8, 8), cx + R.uniform(-14, 14)) for _ in range(4)]
    for i, (y, x) in enumerate(sorted(clumps)):
        s.add('c', ZELKOVA, blob(x, y, w * 0.17, h * 0.12, seed * 23 + i), ball=(x - 4, y - 4, w * 0.22, h * 0.16), cuts=(.12, .38, .66, .86), line=False)
    leaf_texture(s, ['c'], seed, 0.2)
    return s.out()


def cairn(seed, w=26, h=30):
    """A pile of wishing stones (돌무더기), stacked smaller and smaller."""
    R = random.Random(seed)
    s = Spr(w, h)
    y, rx = h - 4, w * 0.42
    while rx > 2.2:
        ry = max(1.8, rx * 0.42)
        x = w / 2 + R.uniform(-1.5, 1.5)
        s.add('s', STONE, blob(x, y, rx, ry, seed * 3 + int(y), 9, 0.12), r=3)
        y -= ry * 1.5
        rx *= R.uniform(0.7, 0.82)
    return s.out()


def branches(seed, w=36, h=22):
    """A heap of cut branches blocking a path (the shortcut, cleared after you beat 정호)."""
    R = random.Random(seed)
    s = Spr(w, h)
    for i in range(9):
        y0 = h - 3 - R.uniform(0, h * 0.5)
        x0, x1 = R.uniform(0, 8), w - R.uniform(0, 8)
        s.add('b', TWIG, T([(x0, y0 + R.uniform(-3, 3)), ((x0 + x1) / 2, y0 - R.uniform(0, 4)), (x1, y0 + R.uniform(-3, 3))], [2.6, 2.2, 1.2]), r=1)
        for _ in range(3):
            x = R.uniform(x0, x1)
            s.add('l', DRY_LEAF, E(x, y0 - 2, 2.6, 1.4, R.uniform(-40, 40)), r=1)
    return s.out()


def inn(seed=1, w=140, h=84):
    """The 주막: a mud-walled, thatched house with a wooden porch; the lantern is drawn by the game so it can glow."""
    s = Spr(w, h)
    base, wall_top = h - 2, h - 34
    # walls and posts
    s.add('wall', PLASTER, P((10, base), (10, wall_top), (w - 10, wall_top), (w - 10, base)), r=6)
    for x in (10, 38, 66, 94, w - 12):
        s.add('post', WOOD, P((x, base), (x, wall_top), (x + 4, wall_top), (x + 4, base)), flat=2)
    s.add('beam', WOOD, P((8, wall_top + 3), (8, wall_top), (w - 8, wall_top), (w - 8, wall_top + 3)), flat=1)
    # sliding paper doors and a dark open door
    for x in (16, 72, 100):
        s.add('door', PLASTER, P((x, base - 3), (x, wall_top + 8), (x + 18, wall_top + 8), (x + 18, base - 3)), flat=3)
        for k in range(1, 4):
            s.add('lat', WOOD, P((x + k * 4.5, base - 3), (x + k * 4.5, wall_top + 8), (x + k * 4.5 + 1, wall_top + 8), (x + k * 4.5 + 1, base - 3)), flat=2, line=False)
    s.add('open', ROOFTILE, P((44, base - 3), (44, wall_top + 8), (62, wall_top + 8), (62, base - 3)), flat=0)
    # the porch (maru): planks along the front
    s.add('maru', WOOD, P((6, base + 1), (8, base - 7), (w - 8, base - 7), (w - 6, base + 1)), flat=3)
    for x in range(10, w - 8, 6):
        s.add('gap', WOOD, P((x, base), (x, base - 6), (x + 1, base - 6), (x + 1, base)), flat=1, line=False)
    # thatched roof: a fat rounded mound with a ridge, overhanging the walls
    roof = S((0, wall_top + 4), (6, wall_top - 14), (30, wall_top - 32), (w / 2, wall_top - 38), (w - 30, wall_top - 32), (w - 6, wall_top - 14), (w, wall_top + 4), (w / 2, wall_top + 8), t=0.9)
    s.add('roof', THATCH, roof, ball=(w * 0.42, wall_top - 26, w * 0.6, 34), cuts=(.1, .35, .62, .85))
    R = random.Random(seed)
    m = s.lay['roof']
    for y in range(0, h, 2):  # straw streaks running down the roof
        for x in range(R.randrange(3), w, 3):
            if m[y, x] and R.random() < 0.5:
                s.I[y, x] = max(0, s.I[y, x] - 1)
    s.add('rope', STRAW, L((22, wall_top - 22), (w / 2, wall_top - 30), (w - 22, wall_top - 22), w=1.4), flat=1, line=False)
    return s.out()


def platform(w=50, h=18):
    """The 평상: a low wooden platform where 에일로이 sits and takes orders."""
    s = Spr(w, h)
    for x in (4, w - 7):
        s.add('leg', WOOD, P((x, h - 1), (x, h - 7), (x + 3, h - 7), (x + 3, h - 1)), flat=1)
    s.add('top', WOOD, P((1, h - 7), (4, 3), (w - 4, 3), (w - 1, h - 7)), flat=3)
    for x in range(6, w - 4, 5):
        s.add('gap', WOOD, P((x, h - 8), (x + 1, 4), (x + 2, 4), (x + 1, h - 8)), flat=2, line=False)
    s.add('edge', WOOD, P((1, h - 7), (1, h - 9), (w - 1, h - 9), (w - 1, h - 7)), flat=1)
    s.add('mat', CLOTH['b'], P((8, h - 10), (11, 5), (24, 5), (22, h - 10)), flat=2)
    return s.out()


def jars(seed, w=54, h=30):
    """장독대: a stone ledge of big brown sauce jars with lids."""
    R = random.Random(seed)
    s = Spr(w, h)
    s.add('ledge', STONE, P((1, h - 1), (3, h - 6), (w - 3, h - 6), (w - 1, h - 1)), flat=2)
    for i, (x, sz) in enumerate(((10, 9), (25, 11), (40, 9), (17, 6), (33, 7))):
        y = h - 6 - (5 if i > 2 else 0)
        s.add(f'j{i}', JAR, S((x - sz * 0.55, y), (x - sz, y - sz * 0.9), (x - sz * 0.7, y - sz * 1.5), (x + sz * 0.7, y - sz * 1.5), (x + sz, y - sz * 0.9), (x + sz * 0.55, y)), ball=(x - 2, y - sz, sz * 1.2, sz * 1.1), cuts=(.12, .4, .7, .9))
        s.add(f'l{i}', JAR, E(x, y - sz * 1.55, sz * 0.6, 1.8), flat=3)
    return s.out()


def ricechest(w=22, h=18):
    """뒤주: the rice chest 티오 hides behind, too small for him."""
    s = Spr(w, h)
    for x in (2, w - 5):
        s.add('leg', WOOD, P((x, h - 1), (x, h - 4), (x + 3, h - 4), (x + 3, h - 1)), flat=1)
    s.add('box', WOOD, P((1, h - 4), (1, 5), (w - 1, 5), (w - 1, h - 4)), flat=3)
    s.add('lid', WOOD, P((0, 6), (1, 2), (w - 1, 2), (w, 6)), flat=4)
    s.add('lock', Ramp('5a4010', 'c8a030', 'e8c850', 'fff0a0'), E(w / 2, 9, 1.5, 2), flat=2)
    return s.out()


def shrine(seed=1, w=92, h=74):
    """The 서낭당: a small locked shrine with a dark tiled roof on wooden posts, five-coloured cloth tied to a rope."""
    s = Spr(w, h)
    base, wall_top = h - 2, h - 28
    s.add('step', STONE, P((14, base), (16, base - 5), (w - 16, base - 5), (w - 14, base)), flat=2)
    s.add('wall', PLASTER, P((20, base - 5), (20, wall_top), (w - 20, wall_top), (w - 20, base - 5)), r=4)
    for x in (20, 44, w - 24):
        s.add('post', Ramp('2a1014', '5a1e1c', '8a2c22', 'ac4430'), P((x, base - 5), (x, wall_top), (x + 4, wall_top), (x + 4, base - 5)), flat=2)
    s.add('door', WOOD, P((50, base - 5), (50, wall_top + 5), (w - 28, wall_top + 5), (w - 28, base - 5)), flat=2)
    s.add('door', WOOD, P((28, base - 5), (28, wall_top + 5), (42, wall_top + 5), (42, base - 5)), flat=2)
    s.add('lock', Ramp('3a2a10', '8a7030', 'c8a850', 'f0dc90'), E(w - 33, base - 14, 1.6, 2), flat=2)
    # the roof: eaves that curve up at the ends
    roof = P((2, wall_top + 2), (8, wall_top - 4), (20, wall_top - 18), (w - 20, wall_top - 18), (w - 8, wall_top - 4), (w - 2, wall_top + 2), (w - 10, wall_top + 4), (10, wall_top + 4))
    s.add('roof', ROOFTILE, roof, ball=(w * 0.4, wall_top - 14, w * 0.6, 22), cuts=(.12, .4, .7, .88))
    m = s.lay['roof']
    for y in range(h):
        for x in range(w):
            if m[y, x] and x % 4 == 0:
                s.I[y, x] = max(0, s.I[y, x] - 1)
    s.add('ridge', ROOFTILE, P((18, wall_top - 17), (18, wall_top - 21), (w - 18, wall_top - 21), (w - 18, wall_top - 17)), flat=1)
    # a straw rope with cloth strips across the front
    s.add('rope', STRAW, L((4, wall_top + 8), (w / 2, wall_top + 12), (w - 4, wall_top + 8), w=1.4), flat=2, line=False)
    for i, x in enumerate(range(10, w - 8, 9)):
        c = CLOTH['rbywg'[i % 5]]
        y = wall_top + 8 + 4 * math.sin(math.pi * x / w)
        s.add(f'c{i}', c, P((x, y), (x + 3, y), (x + 2.5, y + 9), (x + 0.5, y + 8)), flat=2)
    return s.out()


def trunk(seed=6, w=40, h=18):
    """A fallen tree lying across the way up to the clearing (the woodcutter moves it, plan 03)."""
    R = random.Random(seed)
    s = Spr(w, h)
    s.add('log', BARK, T([(4, h - 6), (w / 2, h - 7), (w - 6, h - 6)], [5.5, 5.2, 4.6]), r=2)
    s.add('end', Ramp('4a2a2a', 'a07a58', 'c49c70', 'dcbc8c'), E(w - 5, h - 6, 3.2, 4.6), flat=1)
    s.add('ring', Ramp('4a2a2a', 'a07a58', 'c49c70', 'dcbc8c'), E(w - 5, h - 6, 1.6, 2.4), flat=2, line=False)
    for x in (10, 19, 27):
        s.add('b', TWIG, T([(x, h - 10), (x + R.uniform(-3, 3), h - 15)], [1.6, 0.8]), r=1)
    for _ in range(5):
        s.add('l', DRY_LEAF, E(R.uniform(6, w - 10), h - 10 + R.uniform(-1, 2), 2.4, 1.3, R.uniform(-40, 40)), r=1)
    return s.out()


def broom(w=18, h=30):
    """An old broom leaning against a tree trunk. It is not a broom."""
    s = Spr(w, h)
    s.add('trunk', BARK, P((10, h - 1), (11, 0), (17, 0), (18, h - 1)), r=2)
    s.add('handle', TWIG, L((12, 2), (6, h - 12), w=2), flat=2)
    s.add('head', STRAW, S((6, h - 14), (2, h - 6), (0, h - 1), (11, h - 1), (9, h - 6)), r=3)
    s.add('tie', CLOTH['r'], P((3, h - 13), (9, h - 13), (9, h - 11), (3, h - 11)), flat=1)
    return s.out()


def stepping_stone(seed, w=14, h=9):
    s = Spr(w, h)
    s.add('s', STONE, blob(w / 2, h / 2, w / 2 - 1.5, h / 2 - 1.5, seed, 9, 0.12), r=3)
    return s.out()
