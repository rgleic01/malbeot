"""Things that stand at the little mountain station (plan 04), drawn like village_props (sprite_kit, light from the top
left). Every function returns a PIL RGBA image with the thing's foot at the bottom centre. No lettering anywhere: the name
board is blank and weathered."""
import random

from map_props import ROOFTILE, STONE, WOOD
from sprite_kit import E, L, P, Ramp, S, Spr
from village_props import GLASS, LIT, PLASTER

PAINT = Ramp('1e2224', '34403e', '4a5c54', '647a6c', '8a9c88')  # old green paint on the station's boards
IRON = Ramp('141418', '24262c', '3a3c44', '5a5e66', '8a8e96')


def station(seed=4, w=124, h=74, lit=False):
    """A small country station: one storey of painted boards on a stone footing, a dark tiled roof with a little gable
    over the door, a ticket window beside it, and windows either side."""
    s = Spr(w, h)
    base, wall_top = h - 2, h - 32
    s.add('found', STONE, P((6, base), (6, base - 4), (w - 6, base - 4), (w - 6, base)), flat=2)
    s.add('wall', PAINT, P((8, base - 4), (8, wall_top), (w - 8, wall_top), (w - 8, base - 4)), flat=3)
    for y in range(int(wall_top) + 3, int(base) - 4, 3):  # boards
        s.add(f'b{y}', PAINT, P((8, y), (8, y - 1), (w - 8, y - 1), (w - 8, y)), flat=2, line=False)
    door_x = w / 2 - 8
    glass = LIT if lit else GLASS
    for x in (16, w - 47, w - 29):
        s.add(f'win{x}', WOOD, P((x, base - 11), (x, wall_top + 6), (x + 13, wall_top + 6), (x + 13, base - 11)), flat=4)
        s.add(f'gl{x}', glass, P((x + 1.5, base - 12.5), (x + 1.5, wall_top + 7.5), (x + 11.5, wall_top + 7.5), (x + 11.5, base - 12.5)), flat=2 if not lit else 3)
        s.add(f'mu{x}', WOOD, P((x + 6, base - 12), (x + 6, wall_top + 7), (x + 7, wall_top + 7), (x + 7, base - 12)), flat=4, line=False)
    # the ticket window: a small hatch with a ledge, just left of the door
    tx = door_x - 13
    s.add('ticket', WOOD, P((tx, base - 14), (tx, wall_top + 9), (tx + 9, wall_top + 9), (tx + 9, base - 14)), flat=4)
    s.add('ticketgl', glass, P((tx + 1.5, base - 15.5), (tx + 1.5, wall_top + 10.5), (tx + 7.5, wall_top + 10.5), (tx + 7.5, base - 15.5)), flat=2)
    s.add('ledge', WOOD, P((tx - 1, base - 13), (tx - 1, base - 15), (tx + 10, base - 15), (tx + 10, base - 13)), flat=4)
    # the door: two leaves under a small gabled porch
    s.add('door', WOOD, P((door_x, base - 4), (door_x, wall_top + 4), (door_x + 16, wall_top + 4), (door_x + 16, base - 4)), flat=1)
    s.add('doorm', WOOD, P((door_x + 7.5, base - 4), (door_x + 7.5, wall_top + 4), (door_x + 8.5, wall_top + 4), (door_x + 8.5, base - 4)), flat=3, line=False)
    s.add('step', STONE, P((door_x - 4, base + 1), (door_x - 3, base - 4), (door_x + 19, base - 4), (door_x + 20, base + 1)), flat=3)
    # the roof: a low hip roof, and the porch gable over the door
    roof = P((0, wall_top + 3), (14, wall_top - 22), (w - 14, wall_top - 22), (w, wall_top + 3), (w - 4, wall_top + 5), (4, wall_top + 5))
    s.add('roof', ROOFTILE, roof, ball=(w * 0.4, wall_top - 14, w * 0.7, 26), cuts=(.12, .4, .7, .88))
    m = s.lay['roof']
    for y in range(h):
        for x in range(w):
            if m[y, x] and (y - int(wall_top)) % 4 == 0:
                s.I[y, x] = max(0, s.I[y, x] - 1)
    s.add('ridge', ROOFTILE, P((12, wall_top - 20), (12, wall_top - 24), (w - 12, wall_top - 24), (w - 12, wall_top - 20)), flat=1)
    s.add('gable', ROOFTILE, P((door_x - 9, wall_top + 7), (door_x + 8, wall_top - 8), (door_x + 25, wall_top + 7)), flat=2)
    s.add('gablein', PAINT, P((door_x - 3, wall_top + 5), (door_x + 8, wall_top - 3), (door_x + 19, wall_top + 5)), flat=1)
    s.add('chim', STONE, P((w - 30, wall_top - 16), (w - 30, wall_top - 28), (w - 24, wall_top - 28), (w - 24, wall_top - 16)), flat=2)
    return s.out()


def bench(w=30, h=14):
    """A plain wooden bench for waiting on."""
    s = Spr(w, h)
    s.add('legl', WOOD, P((3, h - 1), (3, 6), (6, 6), (6, h - 1)), flat=1)
    s.add('legr', WOOD, P((w - 6, h - 1), (w - 6, 6), (w - 3, 6), (w - 3, h - 1)), flat=1)
    s.add('seat', WOOD, P((1, 8), (1, 4), (w - 1, 4), (w - 1, 8)), flat=3)
    s.add('back', WOOD, P((1, 4), (1, 1), (w - 1, 1), (w - 1, 4)), flat=4)
    return s.out()


def lamp_post(lit=True, w=12, h=40):
    """A paraffin lamp in a glass box on an iron post."""
    s = Spr(w, h)
    s.add('post', IRON, P((5, h - 1), (5, 10), (7, 10), (7, h - 1)), flat=2)
    s.add('foot', IRON, P((3, h - 1), (3, h - 3), (9, h - 3), (9, h - 1)), flat=3)
    s.add('box', IRON, P((2, 11), (2, 3), (10, 3), (10, 11)), flat=2)
    s.add('flame', LIT if lit else GLASS, P((3.5, 10), (3.5, 4.5), (8.5, 4.5), (8.5, 10)), flat=4 if lit else 2, line=False)
    s.add('cap', IRON, S((1, 4), (6, 0), (11, 4)), flat=3)
    return s.out()


def signboard(w=40, h=26):
    """The station's name board on two posts, its paint long gone: no letters on it."""
    s = Spr(w, h)
    s.add('p1', WOOD, P((5, h - 1), (5, 8), (8, 8), (8, h - 1)), flat=2)
    s.add('p2', WOOD, P((w - 8, h - 1), (w - 8, 8), (w - 5, 8), (w - 5, h - 1)), flat=2)
    s.add('board', PLASTER, P((1, 13), (1, 2), (w - 1, 2), (w - 1, 13)), flat=2)
    s.add('trim', WOOD, P((1, 3), (1, 1), (w - 1, 1), (w - 1, 3)), flat=3, line=False)
    R = random.Random(3)
    for i in range(6):  # where the paint has flaked
        x, y = R.uniform(5, w - 5), R.uniform(5, 11)
        s.add(f'f{i}', WOOD, E(x, y, R.uniform(1, 2.5), 0.8), flat=2, line=False)
    return s.out()


def buffer_stop(w=20, h=16):
    """The end of a siding: two wooden beams across the rails."""
    s = Spr(w, h)
    s.add('beam', WOOD, P((1, h - 4), (1, 4), (w - 1, 4), (w - 1, h - 4)), flat=3)
    s.add('post1', WOOD, P((3, h - 1), (3, 4), (6, 4), (6, h - 1)), flat=2)
    s.add('post2', WOOD, P((w - 6, h - 1), (w - 6, 4), (w - 3, 4), (w - 3, h - 1)), flat=2)
    s.add('pad', IRON, E(w / 2, 9, 3, 2.5), flat=3)
    return s.out()
