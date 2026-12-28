"""Furniture for the rooms (plan 04), drawn like village_props (sprite_kit, light from the top left). Every function
returns a PIL RGBA image with the thing's foot at the bottom centre. No lettering anywhere: the blackboard is clean."""
import random

from map_props import JAR, STONE, WOOD
from sprite_kit import E, L, P, Ramp, S, Spr
from station_props import IRON
from village_props import LIT

BRASS = Ramp('3a2a10', '7a5a24', 'b08a38', 'dcc060', 'f4e090')
QUILT_R = Ramp('3a1018', '7a1e28', 'a83038', 'd05a50', 'e88a70')
QUILT_B = Ramp('141c34', '22305a', '34508a', '5a7ab0', '8aa8cc')
QUILT_Y = Ramp('4a3014', '9a7028', 'c89a34', 'e8c45a', 'f6e090')
SLATE = Ramp('101614', '1a2420', '24302a', '30403a', '405448')
DARKWOOD = Ramp('1c120e', '3a2418', '583624', '7a4e32', '9a6842')


def low_table(w=26, h=16):
    """소반: a small round low table, a bowl and spoon on it."""
    s = Spr(w, h)
    for x in (5, w - 7):
        s.add(f'leg{x}', DARKWOOD, P((x, h - 1), (x, 7), (x + 2, 7), (x + 2, h - 1)), flat=1)
    s.add('top', DARKWOOD, E(w / 2, 6, w / 2 - 1, 4.5), flat=3)
    s.add('rim', DARKWOOD, E(w / 2, 5.5, w / 2 - 3, 3), flat=4, line=False)
    s.add('bowl', Ramp('3a3430', '8a847a', 'c8c0b0', 'eee8da'), E(w / 2 - 3, 4, 4, 2.5), flat=3)
    s.add('spoon', BRASS, L((w / 2 + 3, 5), (w / 2 + 9, 3), w=1), flat=3, line=False)
    return s.out()


def chest(w=36, h=30):
    """반닫이: a dark wooden chest with a drop front and brass fittings, a folded cloth on top."""
    s = Spr(w, h)
    s.add('body', DARKWOOD, P((2, h - 3), (2, 6), (w - 2, 6), (w - 2, h - 3)), flat=2)
    s.add('front', DARKWOOD, P((4, h - 12), (4, 9), (w - 4, 9), (w - 4, h - 12)), flat=3)
    for x in (3, w - 6):
        s.add(f'foot{x}', DARKWOOD, P((x, h - 1), (x, h - 4), (x + 3, h - 4), (x + 3, h - 1)), flat=1)
    s.add('lock', BRASS, E(w / 2, 13, 4, 3), flat=3)
    for x, y in ((6, 8), (w - 8, 8), (6, h - 6), (w - 8, h - 6)):
        s.add(f'b{x}{y}', BRASS, P((x, y + 2), (x, y), (x + 2, y), (x + 2, y + 2)), flat=3, line=False)
    s.add('cloth', QUILT_Y, P((6, 7), (8, 2), (w - 8, 2), (w - 6, 7)), flat=3)
    return s.out()


def bedding(w=30, h=30):
    """이불: quilts folded and stacked against the wall for the day, red, blue and yellow."""
    s = Spr(w, h)
    y = h - 2
    for i, rmp in enumerate((QUILT_B, QUILT_R, QUILT_Y, QUILT_R)):
        t = 6 if i < 3 else 5
        s.add(f'q{i}', rmp, S((2, y), (1, y - t / 2), (3, y - t), (w - 3, y - t), (w - 1, y - t / 2), (w - 2, y)), flat=3 - (i % 2))
        s.add(f'qe{i}', rmp, P((3, y - 1), (3, y - 2), (w - 3, y - 2), (w - 3, y - 1)), flat=1, line=False)
        y -= t
    return s.out()


def oil_lamp(lit=True, w=10, h=24):
    """호롱: a little oil lamp on a wooden stand."""
    s = Spr(w, h)
    s.add('foot', DARKWOOD, E(w / 2, h - 2, 4, 1.5), flat=2)
    s.add('stem', DARKWOOD, P((w / 2 - 1, h - 2), (w / 2 - 1, 9), (w / 2 + 1, 9), (w / 2 + 1, h - 2)), flat=3)
    s.add('dish', BRASS, E(w / 2, 9, 4, 1.5), flat=3)
    s.add('pot', Ramp('1e1a18', '4a4038', '7a6c5a', 'a89678'), E(w / 2, 7, 2.5, 2), flat=2)
    s.add('flame', LIT if lit else Ramp('1e1a18', '2a2420', '3a322c', '4a4038'), S((w / 2, 0.5), (w / 2 + 1.5, 4), (w / 2, 5.5), (w / 2 - 1.5, 4)), flat=4 if lit else 1, line=False)
    return s.out()


def desk(w=34, h=22):
    """A school desk for two, with its bench: plain boards, an inkwell hole."""
    s = Spr(w, h)
    s.add('bench', WOOD, P((2, h - 1), (2, h - 5), (w - 2, h - 5), (w - 2, h - 1)), flat=2)
    for x in (4, w - 7):
        s.add(f'leg{x}', WOOD, P((x, h - 6), (x, 8), (x + 3, 8), (x + 3, h - 6)), flat=1)
    s.add('top', WOOD, P((1, 10), (1, 2), (w - 1, 2), (w - 1, 10)), flat=3)
    s.add('edge', WOOD, P((1, 11), (1, 9), (w - 1, 9), (w - 1, 11)), flat=2, line=False)
    for x in (w / 4, 3 * w / 4):
        s.add(f'ink{x}', IRON, E(x, 4.5, 1.5, 1), flat=1, line=False)
    return s.out()


def teacher_desk(w=44, h=26):
    """The teacher's desk at the front: wider, with drawers."""
    s = Spr(w, h)
    s.add('body', DARKWOOD, P((2, h - 1), (2, 8), (w - 2, 8), (w - 2, h - 1)), flat=2)
    s.add('top', DARKWOOD, P((0, 10), (0, 3), (w, 3), (w, 10)), flat=3)
    for i in range(3):
        y = 12 + i * 4
        s.add(f'dr{i}', DARKWOOD, P((w - 16, y + 3), (w - 16, y), (w - 5, y), (w - 5, y + 3)), flat=3)
        s.add(f'kn{i}', BRASS, E(w - 10.5, y + 1.5, 1, 0.8), flat=3, line=False)
    s.add('book', QUILT_B, P((6, 5), (6, 1), (16, 1), (16, 5)), flat=3)
    return s.out()


def stove(w=20, h=40):
    """A round iron stove with its pipe going up out of the picture, for the winter."""
    s = Spr(w, h)
    s.add('pipe', IRON, P((w / 2 - 2, 14), (w / 2 - 2, 0), (w / 2 + 2, 0), (w / 2 + 2, 14)), flat=2)
    s.add('body', IRON, S((3, h - 3), (2, h - 16), (w / 2, h - 26), (w - 2, h - 16), (w - 3, h - 3)), ball=(w * 0.4, h - 16, w * 0.6, 14), cuts=(.2, .5, .8))
    s.add('door', IRON, E(w / 2, h - 10, 3.5, 3), flat=1)
    s.add('feet', IRON, P((3, h - 1), (3, h - 3), (w - 3, h - 3), (w - 3, h - 1)), flat=1)
    return s.out()


def blackboard(w=96, h=27):
    """The blackboard on the front wall, wiped clean, with a ledge for the chalk."""
    s = Spr(w, h)
    s.add('frame', WOOD, P((0, h - 6), (0, 0), (w, 0), (w, h - 6)), flat=2)
    s.add('slate', SLATE, P((3, h - 9), (3, 3), (w - 3, 3), (w - 3, h - 9)), flat=2)
    R = random.Random(5)
    for i in range(5):  # where the chalk was wiped
        x, y = R.uniform(10, w - 20), R.uniform(8, h - 16)
        s.add(f'w{i}', SLATE, E(x, y, R.uniform(8, 16), R.uniform(2, 4)), flat=3, line=False)
    s.add('ledge', WOOD, P((0, h - 4), (0, h - 7), (w, h - 7), (w, h - 4)), flat=3)
    s.add('chalk', Ramp('8a8a84', 'd8d8d0', 'f4f4ec'), P((w - 20, h - 7), (w - 20, h - 9), (w - 14, h - 9), (w - 14, h - 7)), flat=2, line=False)
    return s.out()


def shelf(w=34, h=40):
    """A low bookshelf of plain boards with a few books and a jar on it."""
    s = Spr(w, h)
    s.add('body', WOOD, P((1, h - 1), (1, 0), (w - 1, 0), (w - 1, h - 1)), flat=2)
    for y in (3, 15, 27):
        s.add(f'in{y}', DARKWOOD, P((3, y + 10), (3, y), (w - 3, y), (w - 3, y + 10)), flat=1)
    R = random.Random(9)
    x = 4
    while x < w - 7:
        bw = R.choice((2, 3, 3, 4))
        top = R.randint(4, 6)
        s.add(f'bk{x}', R.choice((QUILT_B, QUILT_R, QUILT_Y, DARKWOOD)), P((x, 13), (x, top), (x + bw, top), (x + bw, 13)), flat=2 + x % 2, line=False)
        x += bw + 1
    s.add('jar', JAR, S((8, 37), (7, 31), (12, 28), (17, 31), (16, 37)), ball=(11, 31, 6, 6), cuts=(.2, .5, .8))
    s.add('stone', STONE, E(24, 35, 4, 2.5), flat=3)
    return s.out()
