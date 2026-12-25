"""The people and kittens who walk the map, drawn by hand as pixel grids (one letter per pixel, '.' is empty).
Code adds the outline: each edge pixel takes the darkest shade of the colour next to it, never black.

You are fourteen, in a padded jacket and a cap, and could be a boy or a girl: about 28 art pixels tall.
Your kitten is about 14, and the three kittens must be told apart by shape at that size.
"""
import numpy as np


def hexc(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# letter -> (colour, outline colour)
def key(colours, line):
    return {k: (hexc(c), hexc(line)) for k, c in colours.items()}


KEYS = {}
# cap: dark brown cloth
KEYS.update(key({"c": "5a3a2c", "C": "7a5238", "b": "3e2822"}, "1e1216"))
# hair, eyes
KEYS.update(key({"h": "2a1c22", "e": "1e1216"}, "140c10"))
# skin
KEYS.update(key({"S": "f0c8a0", "s": "d8a07c", "t": "b07c62"}, "5a3430"))
# padded jacket: indigo cotton with pale quilting
KEYS.update(key({"J": "5a6ea4", "j": "3e4c84", "k": "2c3462", "q": "1c1e3a", "Q": "8296c4"}, "141630"))
# persimmon scarf
KEYS.update(key({"R": "ee7a24", "r": "c04a1c"}, "5a1f1a"))
# trousers, rubber shoes
KEYS.update(key({"P": "4a3e42", "p": "362c32", "W": "ece6d6", "w": "b8b0a0"}, "1e1820"))
# 노랑이: orange fur, flame mane, cream bib, green eyes
KEYS.update(key({"O": "f38f31", "o": "dd6a22", "x": "b04420", "F": "ffb02e", "f": "ff7a1f", "G": "8fc23a", "B": "fbdcaa", "n": "f59a92"}, "5a1f1a"))

# Facing you, standing still. 16 x 28, feet on the last row.
PLAYER_DOWN = [
    "................",
    "......cccc......",
    "....cCCCCCcc....",
    "...cCCCCCCccc...",
    "...cCCcCCcccc...",
    "..bbbbbbbbbbbb..",
    "...hhSSSSSShh...",
    "...hSSSSSSSSh...",
    "...SSeSSSSeSs...",
    "...SSeSSSSeSs...",
    "...SSSSSSSSss...",
    "....sSSSSSss....",
    ".....ssssss.....",
    "....rRRRRRRr....",
    "...JRRRRRrrkk...",
    "..JJJQJJJQjkkq..",
    "..JJJJJJJJjkkq..",
    "..JJJQJJJQjkkq..",
    "..JJJJJJJJjkkq..",
    "..SJJQJJJQjkks..",
    "..sJJJJJJJjkqs..",
    "...qqqqqqqqqq...",
    "....PPPPpppp....",
    "....PPP..ppp....",
    "....PPP..ppp....",
    "....WWW..www....",
    "...WWWW..wwww...",
    "................",
]

# 노랑이 sitting, facing you: a ring of flame round a small head, chest out. 14 x 15.
NORANGI_SIT = [
    "..F.......F...",
    ".FfF.F.F.FfF..",
    ".fOOFfFfFOOf..",
    "FfOOOOOOOOOfF.",
    "fOOOOOOOOOOOf.",
    "FOOGOOOOGOOxF.",
    ".fOGOOOOGOxf..",
    ".FOOOBnBOOxF..",
    "..fxOBBBOxf...",
    "...OBBBBBo....",
    "..OOBBBBBoo...",
    "..OOOBBBOoo.oo",
    "..OOOOOOOoo.o.",
    "..oOOOOOOxooo.",
    "..BB.BBB.BB...",
]


def grid(rows):
    """Strings to an RGBA array with a coloured outline."""
    h, w = len(rows), max(len(r) for r in rows)
    pad = 1
    out = np.zeros((h + pad * 2, w + pad * 2, 4), np.uint8)
    line = {}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in KEYS:
                col, ln = KEYS[ch]
                out[y + pad, x + pad, :3] = col
                out[y + pad, x + pad, 3] = 255
                line[(y + pad, x + pad)] = ln
    m = out[..., 3] > 0
    ring = np.zeros_like(m)
    ring[1:] |= m[:-1]
    ring[:-1] |= m[1:]
    ring[:, 1:] |= m[:, :-1]
    ring[:, :-1] |= m[:, 1:]
    ring &= ~m
    for y, x in zip(*np.nonzero(ring)):
        best = None
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            c = line.get((y + dy, x + dx))
            if c and (best is None or sum(c) < sum(best)):
                best = c
        out[y, x, :3] = best
        out[y, x, 3] = 255
    return out[: h + pad, :]  # no outline row under the feet: they stand on the ground
