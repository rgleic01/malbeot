"""Wild spirits of the first forest: pine cone, worn-out broom, loach."""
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
