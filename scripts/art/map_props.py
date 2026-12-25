"""Things that stand on the forest map, drawn with sprite_kit like the battle backdrop (clean coloured outlines, a few
flat tones, light from the top left) but at map size: a person is about 28 art pixels tall.
Every function returns a PIL RGBA image with the thing's foot at the bottom centre."""
import math
import random

from sprite_kit import E, P, Ramp, S, Spr, T, np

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
