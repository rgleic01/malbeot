"""Wild spirits of the first forest: pine cone, worn-out broom, loach, toad, magpie, firefly."""
from starters import *
def sol(blink=False,by=0,shiny=False,**k):
    BR=Ramp('3a1f16','6b3d22','97602f','c48a45','e6b76a') if not shiny else Ramp('24323e','44606e','6a8c98','9cbcc0','d4e8e4')
    IN=Ramp('3a1f16','4a2818','5e3520','704226','825030') if not shiny else Ramp('24323e','2c3e4c','38505e','466472','567886')
    GN=Ramp('17371f','2a6a35','449346','76bd52','b9e07a'); CR=Ramp('6b4a2c','d8b27c','f3d8a6','fdeecb','fffaea')
    s=Spr(84,92,ox=2,oy=6); b=by
    s.add('fr',CR,E(52,79,8,4.5),r=4); 
    s.add('body',IN,E(41,48+b,28,30),ball=(41,48+b,34,36))
    rows=[(74,3,13,14),(66,4,22,15),(56,5,28,15),(45,6,30,15),(34,5,26,14),(24,4,19,13),(16,2,9,12)]
    for ri,(y,n,hw,sz) in enumerate(rows):
        for i in sorted(range(n),key=lambda i:-abs((i+.5)/n*2-1)):
            u=(i+.5)/n*2-1; x=41+u*hw; w=sz*(1-.30*abs(u))*.60; h=sz*.80; tl=u*7; yy=y+b-abs(u)*3
            s.add(f's{ri}{i}',BR,S((x-w*.8,yy-h*.55),(x+w*.8,yy-h*.55),(x+w+tl*.3,yy-h*.02),(x+tl,yy+h*.80),(x-w+tl*.3,yy-h*.02),t=.55),r=4,bias=.08-.20*u)
            tx,ty=round(x+tl*.9),round(yy+h*.52)
            for dx,dy in ((0,0),(-1,-1),(0,-1)): s.px(tx+dx,ty+dy,BR.c[-1] if u<.3 else BR.c[2])
    s.add('fl',CR,E(27,80.5,9,4.8),r=4)
    # face hollow
    s.add('face',CR,S((13,47+b),(17,39+b),(26,38+b),(31,42+b),(37,38+b),(48,39+b),(53,47+b),(50,57+b),(38,62+b),(23,61+b),(15,56+b)),ball=(32,49+b,26,18),cuts=(.12,.42,.82))
    pal=dict(K=K,W=W,d='6a3a1c',p='f0906a')
    if blink: s.pline(18,50+b,24,50+b,K); s.pline(37,50+b,44,50+b,K)
    else:
        s.stamp(["..KKK..",".KWWKK.","KKWWKKK","KKKKKKK","KKKKKWK",".KKKKK.","..KKK.."],18,44+b,pal); s.stamp(["..KKKK..",".KWWKKK.","KKWWKKKK","KKKKKKKK","KKKKKKWK",".KKKKKK.","..KKKK.."],37,44+b,pal)
    s.stamp(["K...K","KRRRK",".KrK."],28,53+b,dict(K='6a2a24',R='8e2f3c',r='f08a86'))
    for x,y in ((16,54),(17,54),(47,54),(48,54),(49,54)): s.px(x,y+b,'f0a07a')
    # twig with needles, blown to one side
    TW=Ramp('3a1f16','6b3d22','97602f','c48a45')
    s.add('tw',TW,T([(41,12+b),(44,5+b),(51,1+b)],[5,4,3]),r=2)
    for x0,y0,x1,y1 in ((50,1,68,-1),(50,2,69,5),(49,3,65,11),(47,4,58,14),(50,1,64,-2)):
        s.add('n',GN,T([(x0,y0+b),((x0+x1)/2,(y0+y1)/2-1.5+b),(x1,y1+b)],[2.2,2.4,1.2]),r=1.5,line=False)
    if shiny: star(s,62,54+b)
    return s.out()
def broom(blink=False,by=0,shiny=False,wisp=0,**k):
    ST=Ramp('4a2a16','a06a2c','cf9a44','ecc56a','fbe6a0') if not shiny else Ramp('2c2434','5c4c6c','87749a','b5a4c4','e2d8ec')
    DK=Ramp('4a2a16','6e4420','8f5e2a','b07c38','c89848') if not shiny else Ramp('2c2434','3e3450','54466c','6c5c88','8474a4')
    RD=Ramp('4a1420','97243a','cc3b46','ee6a5c','ffa58c') if not shiny else Ramp('123a3a','1c6a64','2f9a8a','62c8ae','b0ecd2')
    GF=Ramp('1c4a86','2f86d8','57c4f0','a6eefa','f0ffff')
    s=Spr(92,100,ox=4,oy=2); b=by; q=wisp
    # ghost wisps
    for (x,y,sz) in ((10,34+q,1),(74,24-q,1.15),(70,72+q,.8)):
        s.add('w',GF,S((x,y-9*sz),(x+5*sz,y-1*sz),(x+4*sz,y+5*sz),(x,y+7*sz),(x-4.5*sz,y+5*sz),(x-4*sz,y-1*sz),t=.8),r=4,cuts=(.1,.35,.7))
        s.paint('w',GF,E(x,y+3*sz,2.2*sz,2.8*sz),flat=3)
    # bristle skirt, worn short on one side
    s.add('sk',ST,P((24,50+b),(20,62+b),(14,79+b),(19,77+b),(19,84+b),(25,79+b),(27,88+b),(32,81+b),(36,91+b),(40,82+b),(45,90+b),(48,80+b),(54,85+b),(55,76+b),(62,78+b),(60,70+b),(66,69+b),(58,58+b),(54,50+b)),r=13)
    for x0,y0,x1,y1 in ((28,56,22,74),(33,56,30,79),(38,56,37,82),(43,56,45,81),(47,56,53,75),(51,56,60,68)): s.paint('sk',DK,L((x0,y0+b),(x1,y1+b),w=1.5))
    # stick arms
    s.add('ar',DK,T([(55,52+b),(66,48+b),(72,40+b+q)],[4,3.4,3]),r=2); s.pline(72,39+b+q,76,36+b+q,DK.c[1]); s.pline(72,39+b+q,72,34+b+q,DK.c[1]); s.pline(72,39+b+q,68,36+b+q,DK.c[1])
    s.add('al',DK,T([(24,53+b),(14,55+b),(8,49+b-q)],[4,3.4,3]),r=2); s.pline(8,48+b-q,4,46+b-q,DK.c[1]); s.pline(8,48+b-q,7,43+b-q,DK.c[1]); s.pline(8,48+b-q,12,44+b-q,DK.c[1])
    # handle as a topknot
    s.add('hd',ST,S((34,18+b),(33,8+b),(36,1+b),(43,1+b),(46,8+b),(45,18+b)),r=6)
    for x in (37,41): s.paint('hd',DK,L((x,2+b),(x,17+b),w=1.3))
    s.add('b0',RD,S((32,15+b),(47,15+b),(47,20+b),(32,20+b),t=.5),r=3)
    # head bundle
    s.add('head',ST,S((26,24+b),(33,19+b),(46,19+b),(54,25+b),(57,37+b),(54,49+b),(40,53+b),(25,50+b),(21,38+b)),ball=(39,36+b,24,23),cuts=(.10,.40,.80,.95))
    for x0,x1 in ((31,28),(36,35),(43,45),(48,53)): s.paint('head',DK,L((x0,20+b),(x1,28+b),w=1.4))
    s.add('b1',RD,S((23,48+b),(40,51+b),(56,47+b),(57,52+b),(40,57+b),(23,53+b),t=.6),r=3)
    s.add('kn',RD,S((22,50+b),(14,47+b),(15,54+b),(21,53+b),t=.6),r=2); s.add('kn2',RD,S((23,53+b),(17,60+b),(20,62+b),(25,55+b),t=.6),r=2)
    pal=dict(K=K,W=W,G='ffd84a',g='fff2a0',d='d8901c')
    if blink: s.pline(26,38+b,33,38+b,K); s.pline(42,38+b,51,38+b,K)
    else:
        s.stamp(["K.......","KKKK....","dGGKKKK.","GGKKGGgK","GGKWGggK",".GKKggK.","..KKKK.."],25,32+b,pal); s.stamp([".......KKK","...KKKKKKK",".KKKKGGGdK",".KGGKKGGgK",".KGGKWGggK","..KgKKggK.","...KKKKK.."],41,32+b,pal)
    s.stamp(["K.........K","KKWWKWWKWKK",".KRRRRRRRK.","..KRrrrRK..","...KrrrK...","....rrr....","....Rr....."],30,41+b,dict(K='4a1a18',W=W,R='8e2f3c',r='f07a80'))
    if shiny: star(s,50,66+b)
    return s.out()
def loach(blink=False,by=0,shiny=False,wig=0,**k):
    BR=Ramp('2a2a1e','5a5230','86794a','b3a56c','dccf9a') if not shiny else Ramp('4a1c2c','a03c4c','d8646a','f69a90','ffd2c0')
    SP=Ramp('2a2a1e','3c3622','544c2e','6e643e','88804e') if not shiny else Ramp('4a1c2c','6e2438','8c3248','aa4a5c','c46470')
    CR=Ramp('5a5230','c9c09a','e6e0bc','f7f3da','ffffff'); WA=Ramp('2c6a8c','4a9cc0','7cc8dc','b8e8ee','f0ffff')
    s=Spr(104,72,ox=2,oy=2); q=wig
    s.add('pud',WA,S((8,62),(30,56),(64,56),(94,61),(92,67),(60,70),(22,69)),r=5,cuts=(.3,.6,.85))
    s.add('tf',BR,S((84,24+q),(93,10+q),(98,18+q),(96,28+q),(99,37+q),(88,35+q),t=.7),r=4); s.pline(88,28+q,95,20+q,BR.c[0]); s.pline(88,30+q,95,31+q,BR.c[0])
    pts=[(16,36),(27,38),(39,46),(51,53),(63,49-q),(72,37-q),(81,27),(90,26+q)]; ws=[24,29,24,20,17,14,11,7]
    s.add('df',BR,S((66,38-q),(66,27-q),(74,24-q),(76,32-q),t=.7),r=4)
    s.add('body',BR,T(pts,ws,110),r=11,cuts=(.14,.44,.80,.93))
    s.paint('body',CR,T([(10,47),(24,50),(36,57),(51,62),(68,56-q),(78,43-q),(86,33),(92,30+q)],[9,11,9,8,7,5,4,2],110))
    for x,y,r_ in ((40,37,2.6),(47,43,2.8),(55,45,2.4),(61,42-q,2.6),(66,36-q,2.2),(44,49,2.2),(74,28,2),(82,23,1.8),(34,31,2)): s.paint('body',SP,E(x,y,r_,r_*.8))
    s.add('pf',BR,S((34,53),(41,55),(44,62),(37,60),t=.7),r=3)
    pal=dict(K=K,W=W,Y='f6e27a')
    if blink: s.pline(8,30,14,30,K); s.pline(23,28,30,28,K)
    else:
        s.stamp(["..KKKK..",".KWWWWK.","KWWWWWWK","KWWKKWWK","KWWKKWWK",".KWWWWK.","..KKKK.."],7,25,pal); s.stamp(["..KKKKK..",".KWWWWWK.","KWWWWWWWK","KWWWWKKWK","KWWWWKKWK",".KWWWWWK.","..KKKKK.."],22,22,pal)
    s.stamp([".KKK.","KRRRK","KRRRK",".KKK."],13,40,dict(K='3c3622',R='7a3038'))
    for p in (((9,42),(2,40),(-1,45)),((10,45),(4,49),(3,55)),((21,42),(28,40),(32,44)),((21,45),(28,48),(29,54))):
        s.pline(*p[0],*p[1],BR.line and '%02x%02x%02x'%BR.c[0]); s.pline(*p[1],*p[2],'%02x%02x%02x'%BR.c[0])
    for x,y in ((86,54),(90,50),(8,56),(4,60)): s.px(x,y,'b8e8ee'); s.px(x,y+1,'7cc8dc')
    if shiny: star(s,54,50)
    return s.out()
def toad(blink=False,by=0,shiny=False,puff=0,**k):
    TD=Ramp('33261a','675028','937540','bd9f5c','e2cd8e') if not shiny else Ramp('1e3a3c','3a7470','5fa096','8fc8b6','c8ecd8')
    WT=Ramp('33261a','8a5a2c','b87c3e','dca458','f4d08a') if not shiny else Ramp('1e3a3c','c06a4a','e08e62','f6b888','ffe0c0')
    CR=Ramp('5c4a2e','cdb98a','e8dab0','f8f0d4','fffdf0') if not shiny else Ramp('3a5a5a','c4d4c4','e0ebdc','f6faf0','ffffff')
    JR=Ramp('241210','4a2218','6e3520','96502c','bd7a48','f0c48c'); IN=Ramp('241210','2e1712','3c1f18','4c2a1e','5e3626'); MS=Ramp('17371f','2f6a34','4e9446','7dbb55','b9e07a')
    s=Spr(112,90,ox=4,oy=4); b=by; p=puff
    # broken jar on its back, inside first
    s.add('jin',IN,S((44,20),(58,11),(80,11),(95,24),(101,46),(96,64),(70,68),(50,52),t=.8),r=9,cuts=(.3,.6,.9))
    # far feet
    s.add('ff',TD,S((16,66),(4,71),(2,75),(24,75),(28,68),t=.7),r=4,bias=-.15)
    # body
    s.add('body',TD,S((8,42+b),(13,30+b),(26,25+b),(44,25+b),(60,29),(78,40),(90,56),(90,70),(74,75),(30,75),(14,68),(7,55+b)),ball=(46,50,50,32),cuts=(.10,.40,.80,.94))
    # throat and belly
    s.paint('body',CR,E(27-p*.5,60+b*.5,22+p,11+p),E(44,69,24,9))
    # jar shell with a jagged broken edge
    s.add('jar',JR,P((55,24),(60,15),(65,21),(69,10),(80,11),(91,19),(99,32),(102,47),(100,61),(93,69),(84,63),(80,68),(74,57),(68,59),(66,47),(59,46),(62,36),(54,33)),ball=(80,40,27,33),cuts=(.12,.42,.80))
    s.paint('jar',JR,L((61,28),(80,25),(98,34),w=1.6),L((65,52),(82,50),(101,53),w=1.6),shift=-1); s.paint('jar',JR,E(76,20,5,2.4,-10),flat=4); s.paint('jar',JR,E(71,31,1.6,4,20),flat=4)
    s.paint('jar',MS,S((79,9),(92,17),(99,31),(95,33),(91,27),(88,28),(86,21),(82,21),(80,16),(75,15),(74,10),t=.6),shift=0)
    for x,y in ((93,37),(97,39),(84,25),(90,31),(71,13)): s.paint('jar',MS,E(x,y,1.3,1),flat=2)
    for x,y in ((80,12),(86,16),(91,22),(95,28)): s.px(x,y,'b9e07a')
    # hind leg
    s.add('th',TD,S((68,58),(82,54),(94,62),(95,73),(80,77),(66,73)),r=9); s.add('hf',TD,S((58,72),(76,71),(90,74),(90,78),(54,78),(52,75),t=.7),r=4)
    for x in (55,60,65): s.px(x,78,TD.line and '%02x%02x%02x'%TD.c[0])
    # front leg
    s.add('fl',TD,T([(40,58+b*.5),(35,68),(36,74)],[11,9,8]),r=5); s.add('fp',TD,S((36,71),(22,75),(20,78),(44,78),(45,73),t=.7),r=4)
    for x in (24,29,34): s.pline(x,76,x-1,78,'%02x%02x%02x'%TD.c[0])
    # eye bumps
    s.add('eb2',TD,E(20,25+b,9,9),r=6); s.add('eb',TD,E(44,24+b,10.5,10),r=7)
    s.paint(['body'],TD,E(32,30+b,9,3),shift=0)
    pal=dict(K=K,W=W,Y='ffd24a' if not shiny else 'ff9ab0',y='fff0a0' if not shiny else 'ffe0e8',o='d98a1c' if not shiny else 'c85a78')
    if blink:
        s.pline(14,26+b,25,26+b,K); s.pline(37,25+b,50,25+b,K); s.pline(15,27+b,24,27+b,'%02x%02x%02x'%TD.c[0]); s.pline(38,26+b,49,26+b,'%02x%02x%02x'%TD.c[0])
    else:
        s.stamp(["KKKKKKKKK.","KYYYYYYYoK","KYKKKKKYoK","KyKWKKKYoK",".KYYYYYoK.","..KKKKKK.."],14,22+b,pal); s.stamp(["KKKKKKKKKKK.","KYYYYYYYYYoK","KYYKKKKKYYoK","KyKKWKKKKYoK","KyYKKKKKYYoK",".KYYYYYYYoK.","..KKKKKKKK.."],38,20+b,pal)
    # wide patient mouth
    m='%02x%02x%02x'%TD.line; pts=[(5,49),(10,46),(20,45),(32,45),(44,46),(54,49),(58,53)]
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]): s.pline(x0,y0+b,x1,y1+b,m)
    s.px(59,54+b,m); s.px(4,50+b,m); s.px(17,38+b,m); s.px(22,38+b,m)
    s.px(56,56+b,'e8966a'); s.px(55,56+b,'e8966a'); s.px(54,57+b,'e8966a'); s.px(55,57+b,'e8966a')
    for x,y,r_ in ((55,38,2.3),(60,46,1.8),(31,36,1.6),(50,54,1.6),(78,63,2.4),(86,66,1.8),(74,68,1.6),(62,41,1.4),(10,38,1.4)): s.paint(['body','th'],WT,E(x,y+(b if x<62 else 0),r_,r_*.85),flat=2); s.px(round(x-1),round(y-1+(b if x<62 else 0)),'%02x%02x%02x'%WT.c[3])
    if shiny: star(s,81,62)
    return s.out()
def magpie(blink=False,by=0,shiny=False,wing=0,tail=0,**k):
    BK=Ramp('10121e','1c2136','2c3452','44507a','7486b4') if not shiny else Ramp('4a3a34','a88c7a','cdb49c','e8d6bf','fff6e6')
    BU=Ramp('10183a','1f3f8c','2f68c4','4f9ae6','a4dcff') if not shiny else Ramp('6a2438','b83e58','e0647a','f698a0','ffd4d0')
    WH=Ramp('4a5270','b4bcd2','dbe1ee','f6f8fd','ffffff') if not shiny else Ramp('7a5a4c','e2c8b0','f4e2cc','fff6e8','ffffff')
    BE=Ramp('10121e','23263a','3a3e56','5c627e') if not shiny else Ramp('5a2c14','b8641c','e8952e','ffc860')
    WD=Ramp('3a7a74','6fb8a8','a4dcc8','d6f5e6','f4fffa'); IN=Ramp('4a1420','a83244','e06a6a','ffa59a')
    s=Spr(124,116,ox=4,oy=13); b=by; w=wing; t=tail
    # tail: long wedge
    s.add('t3',BK,P((62,66),(70,58),(106,72+t),(111,79+t),(102,80+t)),r=4); s.add('t2',BU,P((62,64),(69,57),(100,64+t),(108,71+t),(98,73+t)),r=4); s.add('t1',BK,P((61,61),(67,54),(92,56+t),(101,62+t),(92,66+t)),r=4)
    # raised far wing (announcing somebody): long feathers from one shoulder, white at the root
    tips=((97,27),(95,15),(88,5),(78,-1),(67,-2))
    for i,(x,y) in enumerate(tips): s.add('fw%d'%i,BK if i%2==0 else BU,T([(55,50+b),((55+x)/2,(50+y)/2+b*.5-w*.4),(x,y-w)],[10,13,6]),r=5,cuts=(.2,.55,.85))
    s.add('fwb',WH,S((48,50+b),(53,34+b),(64,25+b-w*.4),(74,28-w*.4),(76,36),(68,47),(58,54),t=.8),r=6)
    # legs
    for x,xx in ((40,38),(52,51)): s.add('lg',BE,T([(x,76),(xx,86),(xx,91)],[4,3,3]),r=2); s.pline(xx-7,92,xx+4,92,'%02x%02x%02x'%BE.c[1]); s.pline(xx-6,91,xx-2,91,'%02x%02x%02x'%BE.c[1]); s.pline(xx-8,93,xx+5,93,'%02x%02x%02x'%BE.line)
    # round body
    s.add('body',WH,S((30,46+b),(44,42+b),(58,48),(67,60),(64,74),(50,81),(34,79),(25,68),(24,55+b)),ball=(43,62,24,22),cuts=(.10,.36,.70,.93))
    s.paint('body',BK,S((22,42+b),(48,38+b),(56,50),(50,60),(44,55),(39,63),(34,56),(29,61),(22,56+b),t=.5))
    s.paint('body',BK,S((58,66),(68,60),(68,78),(54,82),t=.8))
    # near wing, folded, with blue flight feathers
    s.add('nw',BK,S((44,50),(56,48),(69,58),(80,68),(68,70),(54,68),(45,60)),r=6); s.paint('nw',BU,P((50,60),(62,58),(84,69),(66,72),(54,69))); s.paint('nw',WH,S((46,50),(55,48),(60,53),(52,58),(46,56),t=.8))
    for x0,y0,x1,y1 in ((56,62,72,67),(55,65,68,69)): s.pline(x0,y0,x1,y1,'%02x%02x%02x'%BU.c[0])
    # head
    s.add('cr',BK,P((36,22+b),(47,10+b),(45,19+b),(55,14+b),(50,23+b),(58,23+b),(48,31+b)),r=3)
    s.add('head',BK,S((20,30+b),(26,20+b),(38,17+b),(49,23+b),(53,35+b),(47,47+b),(33,50+b),(22,44+b)),ball=(37,33+b,18,18),cuts=HC)
    # open beak
    s.add('bl',BE,P((21,39+b),(8,44+b),(13,46+b),(24,46+b)),r=2); s.add('mo',IN,P((22,34+b),(9,42+b),(23,43+b)),flat=1); s.add('bu',BE,P((23,28+b),(13,28+b),(5,34+b),(13,36+b),(23,38+b)),r=3)
    s.pline(11,40+b,18,40+b,'e06a6a'); s.pline(10,41+b,16,41+b,'ffa59a'); s.px(16,31+b,'%02x%02x%02x'%BE.line)
    p=dict(K=K,W=W,Y='ffd84a',o='e09a20')
    if blink: s.pline(28,31+b,37,31+b,'8a9ac4' if not shiny else K); s.pline(29,32+b,36,32+b,'8a9ac4' if not shiny else K)
    else: s.stamp(["..KKKKK..",".KWWWWWK.","KWWKKKWWK","KWKKWKKWK","KWKKKKKWK","KWWKKKWWK",".KWWWWWK.","..KKKKK.."],28,26+b,p)
    # the wind it rides in on
    for q in (((66,90),(80,84),(96,88),(92,95),(85,91)),((4,86),(14,80),(24,84),(21,89),(16,87))): s.add('wd',WD,T(list(q),[1.4,3,3.4,2.6,1.4]),r=2,cuts=(.2,.5,.8))
    if shiny: star(s,37,69)
    return s.out()
def firefly(blink=False,by=0,shiny=False,glow=0,flap=0,**k):
    PL=Ramp('1f1420','3a2434','573449','7c4c5e','b27c80') if not shiny else Ramp('14283c','24507a','3c7aa6','68aace','aee0f0')
    RD=Ramp('5a1420','b4303c','e2564c','ff8a68','ffc49a') if not shiny else Ramp('3a2060','6c44a8','9a6cd0','c69cee','ecd2ff')
    LN=Ramp('8a3a10','f08a1c','ffbe34','ffdc62','fff0a0') if not shiny else Ramp('1c6a5a','3cc49a','78e8b8','a8f4cc','d8ffe6')
    FL=Ramp('8a3a10','ff7a1f','ffffff') if not shiny else Ramp('1c6a5a','2f9adf','ffffff')
    WG=Ramp('5a7a8a','a4c8d0','cfe8ea','eefafa','ffffff'); CR=Ramp('6a3a34','eab694','f8d8b8','fff0dc','fffaf0')
    s=Spr(106,118,ox=4,oy=10); b=by; g=glow; f=flap
    # wings
    s.add('w2',WG,S((50,40+b),(62,22+b-f),(80,12+b-f*2),(88,20+b-f*2),(78,36+b-f),(60,46+b)),r=6,cuts=(.15,.45,.75)); s.add('w1',WG,S((48,44+b),(66,38+b+f),(88,38+b+f*2),(90,48+b+f*2),(74,54+b+f),(54,52+b)),r=6,cuts=(.15,.45,.75))
    for q in (((56,40),(70,27-f),(82,19-f*2)),((58,47),(74,45+f),(86,44+f*2))): s.pline(round(q[0][0]),round(q[0][1]+b),round(q[1][0]),round(q[1][1]+b),'a4c8d0'); s.pline(round(q[1][0]),round(q[1][1]+b),round(q[2][0]),round(q[2][1]+b),'a4c8d0')
    # lantern tail
    s.add('cap',PL,S((40,56+b),(60,55+b),(64,62+b),(38,63+b),t=.7),r=4)
    s.add('ln',LN,S((37,62+b),(50,59+b),(64,61+b),(72,72+b),(70,85+b),(58,92+b),(44,91+b),(34,83+b),(32,71+b)),ball=(52,77+b,24+g,20+g),cuts=(.02,.22,.52,.80))
    for x0,xm,x1 in ((41,35,44),(47,44,49),(54,54,54),(60,65,58)): s.paint('ln',LN,L((x0,61+b),(xm,76+b),(x1,91+b),w=1.2),shift=-1)
    s.paint('ln',FL,S((53,65+b-g),(59,76+b),(57,85+b),(48,85+b),(45,77+b),(49,73+b),t=.8),flat=0); s.paint('ln',FL,S((52,74+b-g),(55,80+b),(52,84+b),(49,80+b),t=.8),flat=1)
    s.add('lb',PL,S((45,89+b),(60,90+b),(57,95+b),(48,95+b),t=.7),r=3); s.add('ts',RD,T([(52,94+b),(51,99+b)],[3,4]),r=2)
    # small body, arms, legs
    s.add('body',PL,S((32,42+b),(50,40+b),(58,50+b),(54,60+b),(38,60+b),(30,51+b)),r=8); s.paint('body',CR,E(36,53+b,6,6))
    s.add('lg',PL,T([(36,58+b),(30,64+b),(32,69+b)],[4,3.4,3.4]),r=2)
    s.add('a1',PL,T([(33,47+b),(22,50+b),(16,45+b-f)],[4.4,3.8,4.4]),r=3); s.add('a2',PL,T([(46,50+b),(38,57+b),(28,55+b)],[4.4,3.8,4.4]),r=3)
    # red collar, as real fireflies have
    s.add('cl',RD,S((24,40+b),(38,43+b),(56,38+b),(60,44+b),(46,51+b),(30,50+b),(21,45+b)),r=5); s.paint('cl',PL,S((37,41+b),(43,41+b),(43,52+b),(38,52+b),t=.6))
    # head
    for x0,y0,xm,ym,x1,y1 in ((29,14,22,4,13,3),(42,12,44,2,53,-3)): s.add('an',PL,T([(x0,y0+b),(xm,ym+b),(x1,y1+b)],[2.6,2.2,2]),r=1.5); s.add('at',LN,E(x1,y1+b,3.2,3.2),r=2.4,cuts=(.05,.3,.6))
    s.add('head',PL,S((16,24+b),(24,13+b),(38,10+b),(50,16+b),(55,28+b),(49,39+b),(34,43+b),(21,38+b)),ball=(36,26+b,20,18),cuts=HC)
    s.paint('head',CR,S((14,28+b),(24,22+b),(33,25+b),(43,22+b),(51,29+b),(46,38+b),(32,42+b),(20,37+b),t=.8))
    p=dict(K=K,W=W,Y='ffe070',o='ff9a2c')
    if blink: s.pline(19,29+b,25,28+b,K); s.pline(36,28+b,44,29+b,K); s.pline(20,30+b,24,29+b,K); s.pline(37,29+b,43,30+b,K)
    else: s.stamp(["..KKK..",".KKKKK.","KKWWKKK","KKWWKKK","KKKKKoK","KKKKooK",".KooKK.","..KKK.."],18,23+b,p); s.stamp(["..KKKK..",".KKKKKK.","KKWWKKKK","KKWWKKKK","KKKKKKoK","KKKKKooK",".KKooKK.","..KKKK.."],36,23+b,p)
    s.stamp(["K......K",".KRRRRK.","..KrrK.."],26,34+b,dict(K='4a1a18',R='8e2f3c',r='f08a86'))
    for x,y in ((17,33),(18,33),(46,33),(47,33)): s.px(x,y+b,'ff9a8a')
    for x,y in ((24,78),(80,70),(78,86),(28,90),(66,99)): 
        if (x+g)%2==0: s.px(x,y,'ffe676' if not shiny else 'baf8d4'); s.px(x,y-1,'fffbd0')
    if shiny: star(s,66,82+b)
    return s.out()
