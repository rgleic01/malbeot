"""Plan 03's people on the road, map size, as pixel grids like walkers.py: a child gathering chestnuts, a woodcutter with
logs on his carrying frame, a woman digging herbs, and a taffy seller with his tray. Side frames face right."""
from walkers import LEGS, SKIN, EYES, SHOES, grid, key, palette

CHILD = palette(SKIN, EYES, key({"H": "2e2026", "h": "1e1418", "I": "4a363c"}, "140c10"),
                key({"Y": "f0c048", "y": "c8942c", "k": "96691c"}, "4a2c10"),  # mustard jacket
                key({"R": "c04038", "r": "8e2a2c"}, "3e1214"),  # skirt and ribbon
                key({"B": "b07c3c", "b": "7e5426", "n": "7a2e18", "N": "a84a28"}, "3a2010"),  # basket, chestnuts
                key({"W": "f4eee0", "w": "c4bba6"}, "4a443a"))
CHILD_BODY = {
    "down": ["....hHHHHHh.....", "...hHIIHHHHh....", "..hHIHHHHHHHh...", "..hHHHHHHHHHh...", "..hHSSSSSSSHh...", "..hHSeSSSeSHh...", "..hHSeSSSeSHh...",
             "..hhSSSSSSShh...", "...hsSttSSsh....", "....YWWWWYy.....", "...YYYWWYYyk....", "..SYYYYYYYyyk...", "..bBnNnNnBbyS...", "..bBBNnNBBbk....", "...bBBBBBb......",
             "...RRRRRRRr.....", "..RRRRRRRRrr...."],
    "up": ["....hHHHHHh.....", "...hHIIHHHHh....", "..hHIHHHHHHHh...", "..hHHHHHHHHHh...", "..hHHHHHHHHHh...", "..hHHHHHHHHHh...", "..hHHRRHRRHHh...",
           "..hhHHRRRHHhh...", "...hHHHHHHHh....", "....YYYYYYy.....", "...YYYYYYYyk....", "..YYYYYYYYyyk...", "..SYYYYYYYyyS...", "...YYYYYYyyk....", "...yyyyyyyk.....",
           "...RRRRRRRr.....", "..RRRRRRRRrr...."],
    "side": ["....hHHHHHh.....", "...hHIIHHHHh....", "...hHIHHHHHh....", "...hHHHHHHHh....", "...hHHHSSSSh....", "...hHHHSSeS.....", "...hHHHSSeSS....",
             "...hhHHSSSS.....", "....hHhSSs......", "....yYYWW.......", "...kyYYYYY......", "...kyYYYYYSB....", "...kyYYYSSBnNb..", "....yYYYyBBBBb..", "....kyyyy.bbb...",
             "....rRRRRR......", "...rrRRRRRR....."]}
CHILD_LEGS = {
    "down": [["....SSS.sss.....", "....WWW.www....."], ["....SSS.www.....", "....WWW........."], ["....WWW.sss.....", "........www....."]],
    "side": [["....ssSSS.......", "....wwWWWW......"], ["...sss.SSS......", "...www.WWWW....."], [".....sSSS.......", "....wwWWWW......"]]}
CHILD_LEGS["up"] = CHILD_LEGS["down"]

WOOD = palette(SKIN, EYES, SHOES, key({"H": "4a4044", "h": "2e262a", "g": "7a7076"}, "1a1416"),
               key({"D": "f0e8d4", "d": "c8bca0"}, "4a4234"),  # headband
               key({"J": "8a5a34", "j": "6a4226", "k": "4a2c18", "Q": "b07a48"}, "24140a"),  # waistcoat
               key({"P": "d8ccb0", "p": "b0a284"}, "4a402c"),  # pale trousers and sleeves
               key({"L": "a8743e", "l": "7a4e28", "O": "e0b878", "f": "5a3a20"}, "2a180c"))  # logs and frame
WOOD_BODY = {
    "down": ["..OLLOLLOLLO....", ".LOLLLHHHHLLOL..", "..fhHHHHHHHHhf..", "..fDDDDDDDDDdf..", "..fhSSSSSSSShf..", "..fhSSSSSSSShf..", "..fSSeSSSSeSsf..", "..fSSeSSSSeSsf..",
             "..fHgSSttSSgHf..", "..fhHggggggHhf..", "...fhHHgHHHhf...", "....fhHHHHhf....", "...PPJhHHhJpp...", "..PPJJJhhJJjpp..", "..PPJJJPPJJjpp..", "..PPJJJPPJJjpp..",
             "..PPJJJPPJjjpp..", "..PPJJJPPJjkpp..", "..PPJJJPPJjkpp..", "..SSjjjPPjkkss..", "..sSkkkkkkkkss..", "...kkkkkkkkkk..."],
    "up": ["..OLLOLLOLLO....", ".LLLLLLLLLLLLL..", ".OLLLLLLLLLLLO..", ".llllllllllllll.", ".LLLLLLLLLLLLL..", ".OLLLLLLLLLLLO..", ".llllllllllllll.", ".LLLLLLLLLLLLL..",
           ".OLLLLLLLLLLLO..", ".llllllllllllll.", "..f.hHHHHHh.f...", "..f..hHHHh..f...", "...fPJJJJJjf....", "..PPfJJJJjfpp...", "..PPfJJJJjfpp...", "..PPffffffffpp..",
           "..PPfJJJJjfpp...", "..PPfJJJJjfpp...", "..PPfJJJJjfpp...", "..SSfjjjjkfss...", "..sSfkkkkkfss...", "...kfkkkkkfk...."],
    "side": [".OLLO...........", "OLLLLO.HHHH.....", "lLLLLlHHHHHHh...", "OLLLLODDDDDDd...", "lLLLLlhHSSSSS...", "OLLLLOhHSSSeS...", "lLLLLlhHSSSeSS..", "OLLLLOhHgSSSSS..",
             "lLLLLl.HHggtS...", "OLLLLO.hHHHgg...", "lLLLLlf.hHHHh...", ".ffffff..hhh....", "...f..JJJhJ.....", "...f.kJJPJJJ....", "...ffkJPPPJJ....", "...f.kJPPPJJ....",
             "...f.kJPPPJJ....", "...f.kjPPPjj....", "...ffkjPPpjj....", "...f.kjjSSjk....", "...f.kkkSskk....", "...f.kkkkkkk...."]}

HERB = palette(SKIN, EYES, SHOES, key({"H": "3a2a2e", "h": "261a1e", "g": "5e4a50"}, "160e12"),
               key({"D": "faf6ea", "d": "d4ccb8"}, "5a5444"),  # headscarf
               key({"G": "a8c890", "j": "7ea46c", "k": "587c4c"}, "24361e"),  # celadon jacket
               key({"P": "4a5c94", "p": "36457a", "q": "26325c"}, "121a38"),  # indigo skirt
               key({"B": "c09450", "b": "8a6430", "L": "5aa04a", "l": "3a7436", "F": "f0a0b0"}, "3a2812"))  # basket and herbs
HERB_BODY = {
    "down": ["................", ".....dDDDd......", "....dDDDDDDd....", "...dDDDDDDDDd...", "...dDDDDDDDdd...", "...hHhSSSShHh...", "...hSSSSSSSSh...", "...hSeSSSSeSh...", "...SSeSSSSeSs...",
             "...sSSSSSSSss...", "....sSSttSss....", ".....ssssss.....", "....GDDDDDDj....", "...GGGDDDDGjk...", "..GGGGGDDGGjjk..", "..GGGGGGGGGjjk..", "..GGPPPPPPPpjk..", "..SSPPLPlLFpps..",
             "..sbBLlLBLlBbs..", "...bBBbBBbBBb...", "...PbBBBBBBbp...", "..PPPbbbbbbpqq.."],
    "up": ["................", ".....dDDDd......", "....dDDDDDDd....", "...dDDDDDDDDd...", "...dDDDDDDDdd...", "...dDDDDDDDdd...", "...ddDDDDDddd...", "....hdDDDdh.....", "....hHdDdHh.....",
           "....hHHgHHh.....", ".....hHHHh......", ".....ssssss.....", "....GGGGGGGj....", "...GGGGGGGGjk...", "..GGGGGGGGGjjk..", "..GGGGGGGGGjjk..", "..GGPPPPPPPpjk..", "..SSPPPPPPPpps..",
           "..s.PPPPPPPpq...", "...PPPPPPPPpq...", "...PPPPPPPPpqq..", "..PPPPPPPPPppq.."],
    "side": ["................", ".....dDDDd......", "....dDDDDDd.....", "...ddDDDDDDd....", "...ddDDDDDDd....", "...hdDDhSSSS....", "...hHdhSSSeS....", "...hHhhSSSeSS...", "....hhSSSSSSS...",
             ".....hsSSSSs....", "......sssts.....", "......ssss......", ".....jGGDDG.....", "....kjGGGDG.....", "....kjGGGGG.....", "....kkGGGGGSLl..", "....qpPPGGSSBLl.", "....qpPPPSs.bBBb",
             "....qpPPPPP.bBb.", "...qppPPPPP.....", "...qppPPPPPP....", "..qqppPPPPPP...."]}
HERB_LEGS = {
    "down": [["..PPPPPPPPPppq..", "..PPPPPPPPPppq..", "..PPPpPPPpPppq..", "..PPPpPPPpPppq..", "...WWWW..wwww...", "................"],
             ["..PPPPPPPPPppq..", "..PPPPPPPPPppq..", "..PPPpPPPpPppq..", "..PPPpPPPpPppq..", "...WWWW..ww.....", "................"],
             ["..PPPPPPPPPppq..", "..PPPPPPPPPppq..", "..PPPpPPPpPppq..", "..PPPpPPPpPppq..", "....WW...wwww...", "................"]],
    "side": [["..qqppPPPPPP....", "..qqppPPPPPP....", "..qqppPpPPPP....", "..qqppPpPPPP....", ".....WWWWWW.....", ".....WWWWWWW...."],
             ["..qqppPPPPPP....", "..qqppPPPPPPP...", ".qqqppPpPPPPP...", ".qqqppPpPPPPP...", "...www...WWW....", "...www...WWWW..."],
             ["..qqppPPPPPP....", "..qqppPPPPPP....", "..qqppPpPPPP....", "..qqppPpPPPP....", ".....wwWWWW.....", ".....wwWWWWW...."]]}
HERB_LEGS["up"] = HERB_LEGS["down"]

YEOT = palette(SKIN, EYES, SHOES, key({"H": "2a1c22", "h": "1c1216"}, "120a0e"),
               key({"D": "ecca7a", "d": "c49a4a", "x": "96702e"}, "4a3210"),  # straw hat
               key({"J": "3e8a86", "j": "2c6a6c", "k": "1e4a50", "Q": "e8e0cc"}, "0e2a30"),  # teal waistcoat
               key({"R": "e05a3a", "r": "a83a2a"}, "4a1612"),  # neckerchief
               key({"P": "6a5a4e", "p": "4c4038"}, "221a16"),
               key({"T": "a8743e", "t": "b07c62", "u": "6e4826", "Y": "fbf4e0", "y": "e4d2a8"}, "2e1c0c"),  # tray and taffy
               key({"M": "c8d0d8", "m": "8a94a0"}, "2a323a"))  # his big scissors
YEOT_BODY = {
    "down": ["................", ".....DDDDd......", "....DDDDDDdd....", "....DDDDDDdd....", "....xxxxxxxx....", ".DDDDDDDDDDDDDd.", "..xxhSSSSSShxx..", "...hSSSSSSSSh...", "...SSeSSSSeSs...", "...SSeSSSSeSs...",
             "...SSStttSSss...", "....sSStSSss....", ".....ssssss.....", "....RRRRRRRr....", "...QJJRrRJJkQ...", "..QQJJJrJJjkQQ..", "..QQJJJJJJjkQQM.", "..SuuuuuuuuuuS.M", "..STYyYyYyYyTsMm",
             "...TyYyYyYyYT.m.", "...uTTTTTTTTu...", "....uuuuuuuu...."],
    "up": ["................", ".....DDDDd......", "....DDDDDDdd....", "....DDDDDDdd....", "....xxxxxxxx....", ".DDDDDDDDDDDDDd.", "..xxhHHHHHHhxx..", "...hHHHHHHHHh...", "...hHHHHHHHHh...", "...shHHHHHHhs...",
           "....hHHHHHHh....", ".....hHHHHh.....", ".....ssssss.....", "....RRRRRRRr....", "...QJJJRJJJkQ...", "..QQJJJJJJjkQQ..", "..QQuJJJJJjuQQ..", "..QQJuJJJjukQQ..", "..QQJJuJJukkQQ..",
           "..SQJJJuujkkQs..", "..s.JJuJJukk.s..", "....kuKKKkuk....".replace("K", "k")],
    "side": ["................", ".....DDDDd......", "....DDDDDDd.....", "....DDDDDDd.....", "....xxxxxxx.....", "..DDDDDDDDDDDd..", "...xhHSSSSSx....", "...hHHSSSSeS....", "...hHHSSSSeSS...", "...hhHSSSSSSS...",
             "....hsSSSttS....", ".....sSSSSs.....", "......ssss......", ".....RRRRRr.....", "....kJJRrQJ.....", "....kJJQQQJ.....", "....kJJQQQJyYyY.", "....kJJjQQSYyYyT", "....kkJJQSSuuuu.",
             "....kkJJJJuu....", ".....kkJJJk.....", ".....kkkkkk....."]}


def frames(body, legs, pal):
    out = {}
    for d, rows in body.items():
        out[d] = []
        for i, l in enumerate(legs[d]):
            r = rows + l
            if i:  # a one-pixel bob on each step
                r = ["." * 16] + r[:-1]
            out[d].append(grid(r, pal))
    return out


PEOPLE = {
    "bamjumneun": frames(CHILD_BODY, CHILD_LEGS, CHILD),
    "namukkun": frames(WOOD_BODY, LEGS, WOOD),
    "yakcho": frames(HERB_BODY, HERB_LEGS, HERB),
    "yeotjangsu": frames(YEOT_BODY, LEGS, YEOT),
}
