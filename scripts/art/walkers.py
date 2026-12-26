"""The people and cats who walk the map, drawn by hand as pixel grids (one letter per pixel, '.' is empty).
Code adds the outline (each edge pixel takes the darkest shade of the colour next to it, never black), the walk frames
and the sheets.

You are fourteen, in a padded jacket and a cap, and could be a boy or a girl: about 28 art pixels tall.
Your kitten is about 14, and the three kittens must be told apart by shape at that size.
The inn cats keep the markings in docs/ART_DIRECTION.md.
"""
import numpy as np


def hexc(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def key(colours, line):
    return {k: (hexc(c), hexc(line)) for k, c in colours.items()}


def palette(*parts):
    out = {}
    for p in parts:
        out.update(p)
    return out


SKIN = key({"S": "f0c8a0", "s": "d8a07c", "t": "b07c62"}, "5a3430")
EYES = key({"e": "1e1216", "h": "2a1c22"}, "140c10")
SHOES = key({"W": "ece6d6", "w": "b8b0a0"}, "3a342c")

YOU = palette(
    SKIN, EYES, SHOES,
    key({"c": "5a3a2c", "C": "7a5238", "b": "3e2822"}, "1e1216"),  # cap
    key({"J": "5a6ea4", "j": "3e4c84", "k": "2c3462", "q": "1c1e3a", "Q": "8296c4"}, "141630"),  # padded jacket
    key({"R": "ee7a24", "r": "c04a1c"}, "5a1f1a"),  # persimmon scarf
    key({"P": "4a3e42", "p": "362c32"}, "1e1820"),  # trousers
)
# 정호: the same build, no cap, a brown jacket with the sleeves pushed up and a grin.
JEONGHO = palette(
    SKIN, EYES, SHOES,
    key({"c": "2a1c22", "C": "3e2a30", "b": "2a1c22"}, "140c10"),  # spiky hair in place of the cap
    key({"J": "a8743e", "j": "86582e", "k": "6a4224", "q": "4a2c18", "Q": "c8955a"}, "2e1a10"),
    key({"R": "e8e0cc", "r": "c4bba6"}, "4a443a"),  # a pale collar
    key({"P": "3a4450", "p": "2a323c"}, "161a20"),
)

# Rows 0..27, feet on row 26. Each direction: a body and three leg sets (stand, step, other step).
BODY = {
    "down": [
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
    ],
    "up": [
        "................",
        "......cccc......",
        "....cCCCCCcc....",
        "...cCCCCCCccc...",
        "...cCCCCCcccc...",
        "...cccccccccc...",
        "...hhhhhhhhhh...",
        "...hhhhhhhhhh...",
        "...hhhhhhhhhh...",
        "...hhhhhhhhhh...",
        "...shhhhhhhhs...",
        "....hhhhhhhh....",
        ".....ssssss.....",
        "....rRRRRRRr....",
        "...JRRRRRRrkk...",
        "..JJJJJJJJjkkq..",
        "..JJJJJJJJjkkq..",
        "..JJJJQJJJjkkq..",
        "..JJJJJJJJjkkq..",
        "..SJJJQJJJjkks..",
        "..sJJJJJJJjkqs..",
        "...qqqqqqqqqq...",
    ],
    "side": [
        "................",
        ".....cccc.......",
        "....cCCCCcc.....",
        "...cCCCCCCcc....",
        "...cCCCCCCCcc...",
        "...cbbbbbbbbbbb.",
        "...hhhSSSSSS....",
        "...hhhSSSSeS....",
        "...hhSSSSSeSS...",
        "...hhSSSSSSSS...",
        "....hsSSSSSs....",
        "......ssss......",
        ".....rRRRRr.....",
        "....kJRRRRrJ....",
        "....kJJQJJJJ....",
        "....kJJJJJJJ....",
        "....kkJQJJJJ....",
        "....kkJJJJJJ....",
        "....kkJQJSJJ....",
        ".....kJJJsJ.....",
        ".....qqqqqqq....",
        "................",
    ],
}
LEGS = {
    "down": [
        ["....PPPPpppp....", "....PPP..ppp....", "....PPP..ppp....", "....WWW..www....", "...WWWW..wwww...", "................"],
        ["....PPPPpppp....", "....PPP..ppp....", "....PPP..ppp....", "....WWW..www....", "...WWWW..www....", "..........ww...."],
        ["....PPPPpppp....", "....PPP..ppp....", "....PPP..ppp....", "....WWW..www....", "....WWW..wwww...", "....ww.........."],
    ],
    "up": [
        ["....PPPPpppp....", "....PPP..ppp....", "....PPP..ppp....", "....WWW..www....", "....WWW..www....", "................"],
        ["....PPPPpppp....", "....PPP..ppp....", "....PPP..www....", "....WWW..www....", "....WWW.........", "................"],
        ["....PPPPpppp....", "....PPP..ppp....", "....WWW..ppp....", "....WWW..www....", ".........www....", "................"],
    ],
    "side": [
        ["......PPPpp.....", "......PPPpp.....", "......PPPpp.....", "......PPPpp.....", "......WWWWW.....", "......WWWWWW...."],
        [".....PPP.pp.....", "....PPP...pp....", "....PPP...pp....", "...PPP....pp....", "...WWW....WWW...", "...WWWW...WWWW.."],
        ["......PPPpp.....", ".....PPP.pp.....", ".....PPP..pp....", ".....PP...pp....", ".....WWW..WWW...", ".....WWWW.WWWW.."],
    ],
}
# 정호's head: spiky hair instead of a cap.
JEONGHO_HEAD = {
    "down": ["...c..c..c......", "..cCc.cCccc.c...", "..cCCcCCCcCcc...", "..cCCCCCCCCccc..", "..ccCCCCCCcccc..", "..cccccccccccc.."],
    "up": ["...c..c..c......", "..cCc.cCccc.c...", "..cCCcCCCcCcc...", "..cCCCCCCCCccc..", "..ccCCCCCCcccc..", "..cccccccccccc.."],
    "side": ["....c..c..c.....", "...cCc.cCcc.....", "...cCCcCCCcCc...", "...cCCCCCCCCc...", "...ccCCCCCCcc...", "...ccccccccc...."],
}


def person_frames(pal, head=None):
    """{direction: [stand, step, other step]} as RGBA arrays (side faces right)."""
    out = {}
    for d, body in BODY.items():
        rows = list(body)
        if head:
            rows[0:6] = head[d]
        if head and d == "down":
            rows[8] = "...SSeSSSSeSs..."
            rows[11] = "....sSttttss...."  # the grin
        frames = []
        for i, legs in enumerate(LEGS[d]):
            r = rows + legs
            if i:  # a one-pixel bob on each step
                r = ["." * 16] + r[:-1]
            frames.append(grid(r, pal))
        out[d] = frames
    return out


# ---- kittens: 16 x 16, feet on the last row ------------------------------------------------------------------------
NORANGI = palette(key({"O": "f38f31", "o": "dd6a22", "x": "b04420", "F": "ffb02e", "f": "ff7a1f", "G": "8fc23a",
                       "B": "fbdcaa", "n": "f59a92"}, "5a1f1a"), EYES)
PULK = palette(key({"O": "a99a58", "o": "83773f", "x": "5c5530", "L": "76bd52", "l": "449346", "G": "e8a92c",
                    "B": "e6dfb8", "n": "c8906a"}, "2c2a1c"), EYES)
GODEUNG = palette(key({"O": "68b4cb", "o": "418db0", "x": "2c628a", "L": "63cfbd", "l": "2fa3a6", "G": "4fb8d8",
                       "B": "ecf5f4", "n": "f0a0a0"}, "14304a"), EYES)

# 노랑이: a ring of flame round a small head, chest out, tail up.
NORANGI_ROWS = {
    "down": [
        "..F.......F...",
        ".FfF.F.F.FfF..",
        ".fOOFfFfFOOf..",
        "FfOOOOOOOOOfF.",
        "fOOeOOOOeOOxf.",
        "FOOeOOOOeOOxF.",
        ".fOOOBnBOOxf..",
        "..fxOBBBOxf...",
        "...OOBBBOOo...",
        "...OOBBBOOo.o.",
        "...OOOOOOOoo..",
        "...oOOOOOOx...",
        "...oO.OO.Ox...",
        "...BB.BB.BB...",
    ],
    "up": [
        "..F.......F...",
        ".FfF.F.F.FfF..",
        ".fOOFfFfFOOf..",
        "FfOOOOOOOOOfF.",
        "fOOOOOOOOOOxf.",
        "FOOOOOOOOOOxF.",
        ".fOOOOOOOOxf..",
        "..fxOOOOOxf...",
        "...OOxOxOOo...",
        "...OOOxOOOo...",
        "...OOOOOOOo...",
        "...oOOOOOOx...",
        "...oO.OO.Ox...",
        "...oo.oo.ox...",
    ],
    "side": [
        ".......F...F..",
        "......FfF.FfF.",
        ".....fFOOOOOf.",
        "....FfOOOOeOOf",
        "....fOOOOOeOOn",
        ".o...fOOOBBBf.",
        ".oo.OOOOOBBf..",
        "..oOOOOOOOO...",
        "..OOxOxOOOO...",
        "..OOOOOOOOo...",
        "..oO.O..OO.O..",
        "..BB.B..BB.B..",
    ],
    "sit": [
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
    ],
}
# 풀쾡이: long and low, leaf spikes down the back, always looks cross.
PULK_ROWS = {
    "down": [
        "..x.......x...",
        ".xOx.....xOx..",
        ".xOOxLlLxOOx..",
        ".OOOOOOOOOOO..",
        ".OxGGOOOGGxO..",
        ".OOeOOOOOeOO..",
        "..OOOBnBOOO...",
        "...OBBBBBO....",
        "..LOOBBBOOL...",
        "..lOOOOOOOl...",
        "...OOOOOOO....",
        "...OO.O.OO....",
        "...BB.B.BB....",
    ],
    "up": [
        "..x.......x...",
        ".xOx.....xOx..",
        ".xOOxLlLxOOx..",
        ".OOOOOOOOOOO..",
        ".OOOOOOOOOOO..",
        ".OOOOOOOOOOO..",
        "..OOOOLOOOO...",
        "...OOlLlOO....",
        "..OOLlLlLOO...",
        "..OOlLlLlOO...",
        "...OOLlLOO....",
        "...OO.x.OO....",
        "...oo.x.oo....",
    ],
    "side": [
        "..............",
        "..L.L.L..x.x..",
        ".LlLlLlL.xOx..",
        "LlOOOOOOOOOOx.",
        "xOOOOOOOOOGeOn",
        "x.OxOxOOOOBBB.",
        "..OOOOOOOOBB..",
        "..OO.OO..OO...",
        "..BB.BB..BB...",
    ],
    "sit": [
        "..x.......x...",
        ".xOx.....xOx..",
        ".xOOxLlLxOOx..",
        ".OOOOOOOOOOO..",
        ".OxGGOOOGGxO..",
        ".OOeOOOOOeOO..",
        "..OOOBnBOOO...",
        "...OBBBBBO....",
        "..LOBBBBBOL...",
        "..lOOBBBOOl...",
        "..OOOOOOOOO.xx",
        "..OOOOOOOOOxx.",
        "..BB.BBB.BB...",
    ],
}
# 고등어: a round blue loaf with a silver belly, a fin down his back and a fish's tail.
GODEUNG_ROWS = {
    "down": [
        "..............",
        "..x.......x...",
        ".xOx.....xOx..",
        ".OOOOOOOOOOO..",
        "OOOOOOOOOOOOO.",
        "OOGeOOOOOGeOO.",
        "OOOOOBnBOOOOO.",
        ".OOOBBBBBOOO..",
        "OOOBBBBBBBOOO.",
        "OOOBBBBBBBOOO.",
        ".OOOBBBBBOOO..",
        "..BB.....BB...",
    ],
    "up": [
        "..............",
        "..x.......x...",
        ".xOx..L..xOx..",
        ".OOOOOlOOOOO..",
        "OOOxOOLOOxOOO.",
        "OOOOxOlOxOOOO.",
        "OOOOOOLOOOOOO.",
        ".OOxOOlOOxOO..",
        "OOOOOOOOOOOOO.",
        "OOOOOOOOOOOOO.",
        ".OOOOLLLOOOO..",
        "..oo.lLl.oo...",
    ],
    "side": [
        "..............",
        ".......L......",
        "......LlL..x.x",
        "L...OOOOOOOxOx",
        "lL.OOxOOxOOOOO",
        "LlOOOOOOOOOGeO",
        "lLOOOOOOOOOOOn",
        "L.OBBBBBBBBBB.",
        "...OBBBBBBBB..",
        "...BB.....BB..",
    ],
    "sit": [
        "..............",
        "..x.......x...",
        ".xOx.....xOx..",
        ".OOOOOOOOOOO..",
        "OOOOOOOOOOOOO.",
        "OOGeOOOOOGeOO.",
        "OOOOOBnBOOOOO.",
        ".OOOBBBBBOOO..",
        "OOOBBBBBBBOOO.",
        "OOOBBBBBBBOOOL",
        ".OOOBBBBBOOOlL",
        "..BBBBBBBBB.L.",
    ],
}
KITTENS = {"norangi": (NORANGI_ROWS, NORANGI), "pulkwaengi": (PULK_ROWS, PULK), "godeungeo": (GODEUNG_ROWS, GODEUNG)}


def kitten_frames(rows, pal):
    """{direction: [stand, step, other step], 'sit': [sit]}: a step lifts the body a pixel and moves the paws."""
    out = {}
    for d in ("down", "up", "side"):
        r = rows[d]
        stand = grid(r, pal)
        feet = r[-1]
        a = r[:-1] + [_paws(feet, 0)]
        b = r[:-1] + [_paws(feet, 1)]
        out[d] = [stand, grid(["." * len(r[0])] + a[:-1] + [a[-1]], pal), grid(["." * len(r[0])] + b[:-1] + [b[-1]], pal)]
    out["sit"] = [grid(rows["sit"], pal)]
    return out


def _paws(row, odd):
    """Every other paw lifted: the paw pixels of one pair are moved a pixel outward."""
    cells = list(row)
    runs, i = [], 0
    while i < len(cells):
        if cells[i] != ".":
            j = i
            while j < len(cells) and cells[j] != ".":
                j += 1
            runs.append((i, j))
            i = j
        else:
            i += 1
    for n, (i, j) in enumerate(runs):
        if n % 2 == odd:
            for k in range(i, j):
                cells[k] = "."
    return "".join(cells)


# ---- the inn cats ------------------------------------------------------------------------------------------------
ALOY = palette(key({"g": "8a8c90", "G": "b4b6b8", "P": "f0b890", "p": "d8946a", "W": "f6f2ea", "w": "d8d2c6",
                    "E": "8c9040", "n": "e89890"}, "3a3436"), EYES,
               key({"R": "d8582a", "r": "a8302a", "Y": "f0c060"}, "4a1414"))
# 에일로이 on her bolster: small and round, grey cap and cheeks, a peach blaze, white muzzle and chest, peach ears.
ALOY_ROWS = [
    ["..P......P......", ".PpP....PpP.....", ".gGgPPPgGgg.....", "gGGgPPPgGGgg.RR.", "gGeEgPgEeGgg.RrR", "ggGgWWWgGggg.RYR",
     ".gWWWnWWWgg..RrR", "..gWWWWWgg...RrR", ".gWWWWWWWggg.RRr", "gWWWWWpWWWgg.RrR", "gWWWWppWWWWggRRr", ".wWWWWWWWWWwwrr.",
     "..wwWWw.wWWw...."],
    ["..P......P......", ".PpP....PpP.....", ".gGgPPPgGgg.....", "gGGgPPPgGGgg.RR.", "gGeEgPgEeGgg.RrR", "ggGgWWWgGggg.RYR",
     ".gWWWeWWWgg..RrR", "..gWWnWWgg...RrR", ".gWWWWWWWggg.RRr", "gWWWWWpWWWgg.RrR", "gWWWWppWWWWggRRr", ".wWWWWWWWWWwwrr.",
     "..wwWWw.wWWw...."],
]
THEO = palette(key({"D": "4a3224", "d": "2e1e16", "W": "f6f4ee", "w": "d6d2c8", "E": "b8d8a0", "n": "e8a8a0"}, "2a2420"), EYES)
# 티오 sitting up very straight: long white fur, a dark cap split by a white blaze, dark ears (one tip white).
THEO_ROWS = [
    "..W.......d.....",
    ".dDd.....dDd....",
    ".dDDDdWdDDDd....",
    ".DDDDWWWDDDD....",
    ".WEeWWWWWEeW....",
    ".WWWWWnWWWWW....",
    "..WWWWWWWWW.....",
    "...wWWWWWw......",
    "..WWWWWWWWW.....",
    "..WWWWWWWWW.....",
    "..WWWwWWWWW.....",
    "..WWWwWWWWWD....",
    "..WWWwWWWWWDd...",
    "..WWWwWWWWWDD...",
    "..WWWwWWwWWDd...",
    "..WWWwWWwWWDDd..",
    "..WWWwWWwWWW.Dd.",
    "..WW.WWW.WW..dD.",
    "..ww.www.ww.dDd.",
]
# 티오 behind the rice chest: only the top of his head, looking over it.
THEO_PEEK = [
    "..W.......d.....",
    ".dDd.....dDd....",
    ".dDDDdWdDDDd....",
    ".DDDDWWWDDDD....",
    ".WEeWWWWWEeW....",
]


def grid(rows, pal):
    """Strings to an RGBA array with a coloured outline (no outline below the last row: it stands on the ground)."""
    h, w = len(rows), max(len(r) for r in rows)
    out = np.zeros((h + 1, w + 2, 4), np.uint8)
    line = {}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in pal:
                col, ln = pal[ch]
                out[y + 1, x + 1, :3] = col
                out[y + 1, x + 1, 3] = 255
                line[(y + 1, x + 1)] = ln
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
    return out


# The step-1 still used these names.
PLAYER_DOWN = BODY["down"] + LEGS["down"][0]
KEYS = YOU


def still_sprites():
    return grid(PLAYER_DOWN, YOU), grid(NORANGI_ROWS["sit"], NORANGI)


def build(out_dir):
    """Writes one strip per walker plus walkers.json: frame size, feet, and which frames make each pose.
    Side frames face right; the game mirrors them for left."""
    import json
    import os
    from PIL import Image
    os.makedirs(out_dir, exist_ok=True)
    who = {"you": person_frames(YOU), "jeongho": person_frames(JEONGHO, JEONGHO_HEAD)}
    for k, (rows, pal) in KITTENS.items():
        who[k] = kitten_frames(rows, pal)
    who["aloy"] = {"idle": [grid(ALOY_ROWS[0], ALOY)], "talk": [grid(ALOY_ROWS[1], ALOY)]}
    who["theo"] = {"idle": [grid(THEO_ROWS, THEO)], "peek": [grid(THEO_PEEK, THEO)]}
    from road_people import PEOPLE  # imported here because it uses the grids above
    who.update(PEOPLE)
    meta = {}
    for name, poses in who.items():
        flat = [f for fs in poses.values() for f in fs]
        w, h = max(f.shape[1] for f in flat), max(f.shape[0] for f in flat)
        strip = np.zeros((h, w * len(flat), 4), np.uint8)
        index, i = {}, 0
        for pose, fs in poses.items():
            index[pose] = []
            for f in fs:
                fh, fw = f.shape[:2]
                x0 = i * w + (w - fw) // 2
                strip[h - fh:, x0:x0 + fw] = f
                index[pose].append(i)
                i += 1
        Image.fromarray(strip).save(os.path.join(out_dir, f"{name}.png"))
        meta[name] = {"frameWidth": w, "frameHeight": h, "feet": {"x": w // 2, "y": h - 1}, "poses": index}
    with open(os.path.join(out_dir, "walkers.json"), "w") as fh:
        json.dump({"$comment": "Map-size people and cats. Side frames face right; mirror them for left. feet = the pixel that stands on the ground.",
                   "walkers": meta}, fh, indent=1)
    print({k: (v["frameWidth"], v["frameHeight"]) for k, v in meta.items()})


if __name__ == "__main__":
    import os
    build(os.path.join(os.path.dirname(__file__), "../../public/assets/walkers"))
