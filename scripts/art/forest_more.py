"""Plan 03's five: chestnut burr and the hedgehog it grows into, the village guardian post a pine cone grows into,
the owl and the straw shoe that come out at night."""
from starters import *
def spikes(s,name,ramps,cx,cy,rx,ry,n,l0,l1,a0,a1,w=3.4,seed=1,root=.62,jit=.16,lean=0,bias=0,sq=1):
    """A fan of tapering spines from an ellipse, outermost first. Angles in degrees, 0 = right, 270 = up."""
    R=random.Random(seed); A=[a0+(a1-a0)*(i+.5)/n for i in range(n)]
    for i in sorted(range(n),key=lambda i:(i*7)%n):
        a=math.radians(A[i]+R.uniform(-1,1)*(a1-a0)/n*.35); q=1-jit+2*jit*R.random(); b=a+math.radians(lean)
        x0,y0=cx+rx*root*math.cos(a),cy+ry*root*math.sin(a); L_=(l0+(l1-l0)*R.random())*q
        x1,y1=cx+rx*math.cos(a)+L_*math.cos(b),cy+(ry*math.sin(a)+L_*math.sin(b))*sq
        s.add(f'{name}{i}',ramps[i%len(ramps)],T([(x0,y0),((x0+x1)/2,(y0+y1)/2),(x1,y1)],[w,w*.8,.7],24),r=2,bias=bias)
def bam(blink=False,by=0,shiny=False,**k):
    """밤송이: a burr split open, three chestnut children inside. The middle one does the talking."""
    S1=Ramp('2f3416','6f7a2a','a3ad3f','cfd362','eff0a0') if not shiny else Ramp('3c1f3e','7c4a86','ab73b4','d3a2d8','f4d8f4')
    S2=Ramp('2f3416','545f22','828c34','adb650','d6da80') if not shiny else Ramp('3c1f3e','5f3768','87558f','b181b8','d8b0dc')
    IN=Ramp('5c4a26','c9b98a','e9dfb8','f8f3da','fffdf0')
    CH=Ramp('2e120e','5e2416','8c3c20','b85e30','e8a468') if not shiny else Ramp('2a2040','4a3a78','6e5cac','9a88d4','d0c4f4')
    BS=Ramp('6a4426','cfa272','ecc99a','fbe6c4','fff4de')
    s=Spr(100,96,ox=8,oy=8); b=by
    s.add('f1',CH,E(33,81,7,4),r=3); s.add('f2',CH,E(53,82,8,4.4),r=3)
    spikes(s,'a',(S1,S2),42,46+b,30,29,58,9,18,0,360,w=3.9,seed=3)
    s.add('body',S2,E(42,46+b,31,30),ball=(42,46+b,36,36),cuts=HC)
    spikes(s,'b',(S1,S2,S1),42,46+b,23,22,36,7,13,-155,62,w=3.7,seed=9,root=.8)
    spikes(s,'c',(S1,S2),42,46+b,20,24,16,6,11,60,122,w=3.7,seed=5,root=.9)
    # the split: cream lining
    s.add('in',IN,S((8,47+b),(15,33+b),(28,27+b),(42,28+b),(55,35+b),(60,47+b),(54,60+b),(41,67+b),(25,67+b),(13,60+b),t=.8),r=6,cuts=(.1,.36,.7))
    # the two at the sides, then the middle one in front
    s.add('n1',CH,S((13,45+b),(18,36+b),(25,33+b),(29,40+b),(28,56+b),(20,60+b),(13,54+b),t=.8),r=6); s.add('n2',CH,S((43,40+b),(46,34+b),(53,38+b),(57,47+b),(53,57+b),(45,61+b),(41,55+b),t=.8),r=6)
    s.paint('n1',BS,E(20,60+b,9,5)); s.paint('n2',BS,E(49,61+b,9,5))
    s.add('nm',CH,S((34,29+b),(41,37+b),(48,46+b),(48,58+b),(41,65+b),(27,65+b),(21,58+b),(21,46+b),(28,37+b),t=.7),ball=(34,50+b,17,19),cuts=HC)
    s.paint('nm',BS,S((18,62+b),(27,58+b),(41,58+b),(51,62+b),(46,70+b),(23,70+b))); s.pline(34,24+b,34,29+b,'%02x%02x%02x'%CH.line); s.px(35,25+b,hx(CH.c[2])); s.px(35,27+b,hx(CH.c[2]))
    p=dict(K='1a0a0c',W=W,o='f0c48c')
    if blink: s.pline(24,49+b,29,49+b,'1a0a0c'); s.pline(37,49+b,43,49+b,'1a0a0c')
    else: s.stamp([".KKKK.","KWWKKK","KWWKKK","KKKKKK","KKKKoK",".KKKK."],23,46+b,p); s.stamp([".KKKKK.","KWWKKKK","KWWKKKK","KKKKKKK","KKKKKoK",".KKKKK."],37,46+b,p)
    for x,y in ((21,53),(22,53),(44,53),(45,53)): s.px(x,y+b,'ee8a6a')
    for x,y in ((23,42),(24,42),(25,43),(26,43),(43,42),(42,42),(41,43),(40,43)): s.px(x,y+b,'1a0a0c')   # wary, not angry
    s.stamp([".KK.","K..K"],31,55+b,p)
    # the little ones: one asleep, one peeping
    s.pline(16,48+b,19,48+b,'1a0a0c'); s.px(15,47+b,'1a0a0c'); s.px(20,47+b,'1a0a0c')
    if blink: s.pline(50,48+b,53,48+b,'1a0a0c')
    else: s.stamp(["KKK","KWK","KKK"],50,46+b,p)
    if shiny: star(s,30,38+b)
    return s.out()
def hedgehog(blink=False,by=0,shiny=False,sniff=0,**k):
    """고슴도치: low and wide, nose first, wearing the whole autumn on its back."""
    S1=Ramp('33220f','7a5a24','b18a3a','dcb95c','fbe9a4') if not shiny else Ramp('1c2c4c','3f5f94','6a8cc0','a0bfe4','e0f0ff')
    S2=Ramp('33220f','57401c','7e6028','a5823a','cfae62') if not shiny else Ramp('1c2c4c','2c4470','46649a','6a8ac0','9cbadf')
    SG=Ramp('2f3416','6f7a2a','a3ad3f','cfd362','eff0a0') if not shiny else Ramp('2a2050','5a4a94','8674c4','b4a6e6','e4dcff')
    FU=Ramp('4a2c1a','a87850','d3a77a','eccba2','fbe6c8') if not shiny else Ramp('4a3a4c','b09ab4','d6c4d8','eee2ee','ffffff')
    CR=Ramp('6a4a30','e0c8a0','f4e4c4','fdf6e4','ffffff') if not shiny else Ramp('4a3a4c','c8bcd4','e6def0','f8f4fc','ffffff')
    CH=Ramp('2e120e','6e2a18','a0482a','cc7440','f6c088'); LR=Ramp('5a1a14','b23a20','de6a2c','f59a46','ffcf7c')
    s=Spr(164,130,ox=10,oy=16); b=by; q=sniff
    # far legs
    s.add('fl0',FU,T([(44,84),(40,94),(37,99)],[11,9,9]),r=5,bias=-.2); s.add('bl0',FU,T([(98,86),(103,95),(100,100)],[12,9,9]),r=5,bias=-.2)
    s.add('hump',S2,S((38,62+b),(50,40+b),(80,28+b),(112,38+b),(128,64+b),(124,84),(90,90),(46,86),t=.9),r=16,cuts=(.2,.6,.95),bias=-.25)
    # spines like thatch: long ones at the back first, each row lying over the roots of the one behind it
    R=random.Random(12); C3=(S1,S2,S1,SG)
    for row,(k_,n,l,w) in enumerate(((.98,27,25,5.6),(.86,25,23,5.6),(.72,23,21,5.4),(.58,20,19,5.2),(.44,16,17,5),(.30,12,15,4.8),(.17,9,13,4.8))):
        for m_ in sorted(range(n),key=lambda q_:(q_*5)%n):
            u=(m_+.5+R.uniform(-.25,.25))/n; a=math.radians(182+186*u); x0,y0=80+46*k_*math.cos(a),84+b*(1-u*.6)+53*k_*math.sin(a)
            d=a+math.radians(22-10*u+R.uniform(-6,6)); L_=l*(.85+.3*R.random())
            s.add(f'q{row}{m_}',C3[(m_*3+row)%4],T([(x0-math.cos(d)*4,y0-math.sin(d)*4),(x0+math.cos(d)*L_*.5,y0+math.sin(d)*L_*.5),(x0+math.cos(d)*L_,y0+math.sin(d)*L_)],[w,w*.8,.7],22),r=2)
    s.add('belly',FU,S((40,90),(54,85),(78,82),(102,85),(114,91),(104,98),(74,102),(46,98),t=1),r=9,cuts=(.10,.36,.80)); s.paint('belly',CR,E(77,100,27,6))
    s.add('bl',FU,S((102,78),(118,78),(125,88),(122,98),(108,100),(99,92)),r=7); s.add('bp',FU,S((94,97),(108,94),(121,98),(121,104),(92,104),(90,101),t=.7),r=4)
    s.add('fl',FU,T([(56,80),(54,90),(50,97)],[13,11,10]),r=5); s.add('fp',FU,S((42,95),(54,93),(60,98),(59,104),(38,104),(37,100),t=.7),r=4)
    for x in (43,48,53): s.pline(x,102,x-1,104,hx(FU.c[0]))
    for x in (97,103,109): s.pline(x,102,x-1,104,hx(FU.c[0]))
    # raised front paw
    s.add('up',FU,T([(42,80+b),(29,88+b),(17,83+b-q)],[11,9.5,9]),r=4); [s.pline(x,79+b-q,x-1,76+b-q,hx(FU.c[0])) for x in (13,17,21)]
    # face: a wedge with a turned-up nose
    s.add('ear2',FU,E(33,42+b,7,8),r=4); s.add('head',FU,S((2,57+b-q),(10,51+b-q),(22,45+b),(36,40+b),(50,46+b),(56,60+b),(50,74+b),(36,79+b),(20,73+b),(8,64+b-q),t=.8),r=13,cuts=(.12,.42,.80,.95))
    s.paint('head',CR,S((2,60+b-q),(16,60+b),(30,62+b),(44,68+b),(46,78+b),(30,82+b),(14,74+b)))
    s.add('nose',Ramp('1f1218','2e1c24','5a3a48','9a7088'),E(3,56+b-q,4.6,3.9),ball=(3,56+b-q,5,5),cuts=(.2,.6,.9))
    spikes(s,'d',(S1,SG,S2),50,55+b,16,20,17,11,17,205,350,w=5.4,seed=31,lean=16,root=.55)
    s.add('ear',FU,S((42,46+b),(41,36+b),(49,33+b),(56,38+b),(55,48+b),t=.9),r=4); s.paint('ear',PK,E(49,42+b,3.6,4.6),flat=1)
    p=dict(K=K,W=W,o='c8782c')
    if blink: s.pline(24,55+b,33,55+b,K); s.pline(25,56+b,32,56+b,hx(FU.c[0]))
    else: s.stamp(["..KKKK..",".KWWKKK.","KKWWKKKK","KKKKKKoK","KKKKKooK",".KKKooK.","..KKKK.."],25,51+b,p)
    for i,(x0,y0,x1,y1) in enumerate(((23,49,33,45),(23,48,33,44))): s.pline(x0,y0+b,x1,y1+b,hx(S2.line))   # one eyebrow, raised
    s.pline(9,66+b-q,18,70+b,hx(FU.line)); s.pline(18,70+b,27,69+b,hx(FU.line)); s.px(28,68+b,hx(FU.line)); s.stamp(["W","W"],14,69+b,p)
    for x,y in ((32,64),(33,64),(34,64),(33,65),(34,65)): s.px(x,y+b,'f0957a')
    for x0,y0,x1,y1 in ((12,63,4,67),(13,65,6,71)): s.pline(x0,y0+b-q,x1,y1+b-q,'fff4de')
    # what it's carrying: two chestnuts and two leaves
    for x,y,r_ in ((92,26,9),(116,44,8)):
        s.add('nut',CH,S((x-r_,y+3+b),(x-r_*.6,y-r_*.5+b),(x,y-r_*1.15+b),(x+r_*.6,y-r_*.5+b),(x+r_,y+3+b),(x+r_*.5,y+r_*.75+b),(x-r_*.5,y+r_*.75+b),t=.7),ball=(x,y+b,r_+1,r_+1),cuts=HC); s.paint('nut',CR,E(x,y+r_*.8+b,r_*.8,r_*.35),flat=1)
    s.add('lf',LR,S((62,22+b),(56,12+b),(63,14+b),(65,4+b),(70,13+b),(78,9+b),(75,18+b),(80,24+b),(71,24+b),(68,30+b),t=.35),r=4); s.pline(69,28+b,68,14+b,hx(LR.c[0])); s.pline(68,19+b,62,16+b,hx(LR.c[0])); s.pline(68,20+b,75,15+b,hx(LR.c[0]))
    if shiny: star(s,84,56+b)
    return s.out()
def jangseung(blink=False,by=0,shiny=False,sway=0,**k):
    """장승: the post that guards the village. It used to roll; now nothing moves it."""
    WD=Ramp('2c1810','6e4224','9c6636','c8904e','eec284') if not shiny else Ramp('1e2c34','4c6a72','7a9a9c','aac6c2','dcf0e8')
    DK=Ramp('2c1810','4a2a18','6a4026','875634','a87246') if not shiny else Ramp('1e2c34','33484e','4c686c','688688','8ca8a6')
    CO=Ramp('2c1810','5a331c','85522a','b27a3c','dca65c') if not shiny else Ramp('4a2414','a0521e','d07c2c','f2ac48','ffe08a')
    GN=Ramp('17371f','2a6a35','449346','76bd52','b9e07a') if not shiny else Ramp('5a2030','a83c54','d4647a','f29aa4','ffd4d4')
    RD=Ramp('4a1420','97243a','cc3b46','ee6a5c','ffa58c'); WH=Ramp('5a4a3a','d8c8a8','f0e6cc','fffaf0','ffffff'); RP=Ramp('5a4420','b8944c','dcc07c','f4e2ac','fff6d4')
    s=Spr(130,166,ox=12,oy=10); b=by; q=sway
    # roots for feet
    for pts in (((38,132),(24,140),(12,145)),((62,132),(78,140),(92,144)),((50,134),(48,142),(44,147)),((56,134),(66,142),(70,148)),((42,134),(32,144),(26,148))): s.add('rt',DK,T(list(pts),[13,9,3.5]),r=4)
    # branch arms with needle tufts
    s.add('a1',DK,T([(30,98),(14,92),(4,78+q)],[8,6.5,5]),r=3); s.add('a2',DK,T([(70,96),(86,96),(98,84-q)],[8,6.5,5]),r=3)
    for cx,cy,sg in ((3,76+q,-1),(99,82-q,1)):
        for a in range(-70,71,20):
            r_=math.radians(-90+a*.95+sg*14); s.add('nd',GN,T([(cx,cy),(cx+8*math.cos(r_),cy+8*math.sin(r_)),(cx+17*math.cos(r_),cy+17*math.sin(r_))],[3,2.8,1]),r=1.6)
    # trunk
    s.add('tr',WD,S((27,48),(26,80),(29,112),(31,136),(50,140),(68,136),(72,112),(75,80),(74,48),(50,44),t=.5),r=17,cuts=(.10,.40,.80,.95))
    for x0,y0,x1,y1 in ((35,96,36,112),(44,124,44,138),(57,124,56,138),(66,96,65,112)): s.paint('tr',DK,L((x0,y0),(x1,y1),w=1.4))
    s.paint('tr',DK,E(66,131,2.4,3.4))
    # sacred rope with paper strips
    s.add('rp',RP,T([(27,113),(38,119),(51,121),(64,119),(74,113)],[6,6,6.4,6,6]),r=2.6)
    for x in range(28,75,5): y=113+round(7.5*(1-((x-50)/25)**2)); s.pline(x-1,y+3,x+2,y-3,hx(RP.c[0]))
    for x,y in ((33,120),(46,123),(60,121)): s.add('pp',WH,P((x,y),(x+6,y),(x+6,y+5),(x+9,y+6),(x+8,y+13+q),(x+3,y+12+q),(x+3,y+7),(x,y+6)),flat=2)
    # carved face: brow, bulging eyes, long nose, all its teeth
    s.add('br',DK,S((22,58+b),(32,49+b),(46,53+b),(50,57+b),(55,53+b),(68,49+b),(77,57+b),(76,64+b),(64,58+b),(52,65+b),(48,65+b),(36,59+b),(24,65+b),t=.6),r=4)
    for cx,rx in ((35,10.5),(64,10.5)): s.add('eb',WH,E(cx,69+b,rx,9),ball=(cx,69+b,rx+1,10),cuts=(.05,.3,.6))
    p=dict(K=K,W=W,R='cc3b46')
    if blink:
        for cx in (35,64): s.paint('eb',WD,E(cx,69+b,12,11),shift=0); s.pline(cx-9,71+b,cx+9,71+b,hx(WD.line)); s.pline(cx-7,72+b,cx+7,72+b,hx(WD.line))
    else:
        for cx in (32,61): s.stamp([".KKKK.","KKKKKK","KWWKKK","KWWKKK","KKKKKK",".KKKK."],cx-2,66+b,p)
    s.add('ns',WD,S((46,60+b),(54,60+b),(56,76+b),(61,85+b),(56,90+b),(43,90+b),(38,85+b),(44,76+b),t=.7),r=6); s.px(43,87+b,hx(WD.line)); s.px(44,87+b,hx(WD.line)); s.px(55,87+b,hx(WD.line)); s.px(56,87+b,hx(WD.line))
    s.add('mo',RD,S((27,86+b),(38,92+b),(50,94+b),(62,92+b),(73,86+b),(71,99+b),(60,105+b),(50,106+b),(40,105+b),(29,99+b),t=.7),flat=0)
    for i,x in enumerate(range(31,70,6)): d=round(4*(1-((x+3-50)/22)**2)); s.add('tt',WH,P((x,90+d+b),(x+5,90+d+b),(x+5,97+d+b),(x,97+d+b)),flat=2 if i%2 else 3)
    s.pline(30,96+b,70,96+b,hx(RD.line))
    for x,y in ((27,80),(26,81),(28,81),(27,82),(72,80),(71,81),(73,81),(72,82)): s.px(x,y+b,'e06a5a')
    # needle beard
    for x0,x1 in ((36,32),(42,39),(48,47),(54,55),(60,64)): s.add('bd',GN,T([(x0,104+b),((x0+x1)/2,109+b),(x1,115+b+q)],[4.2,3.4,1]),r=2)
    # its old self, worn as a hat
    s.add('hb',CO,S((18,48+b),(30,40+b),(50,37+b),(70,40+b),(82,48+b),(72,54+b),(50,51+b),(28,54+b),t=.7),r=4)
    rows=[(45,6,31,14),(37,6,28,14),(29,5,24,13),(21,4,18,12),(13,3,11,11),(6,1,0,10)]
    for ri,(y,n,hw,sz) in enumerate(rows):
        for i in sorted(range(n),key=lambda i:-abs((i+.5)/n*2-1)):
            u=(i+.5)/n*2-1; x=50+u*hw; w=sz*(1-.28*abs(u))*.60; h=sz*.78; tl=u*6; yy=y+b-abs(u)*2
            s.add(f'c{ri}{i}',CO,S((x-w*.8,yy-h*.55),(x+w*.8,yy-h*.55),(x+w+tl*.3,yy-h*.02),(x+tl,yy+h*.80),(x-w+tl*.3,yy-h*.02),t=.55),r=4,bias=.06-.18*u); s.px(round(x+tl*.9),round(yy+h*.5),hx(CO.c[-1]))
    for x0,y0,x1,y1 in ((51,2,66,-8),(51,3,69,-2),(50,1,58,-10),(51,4,67,4)): s.add('hn',GN,T([(x0,y0+b),((x0+x1)/2,(y0+y1)/2-1.5+b),(x1,y1+b)],[2.6,2.6,1.1]),r=1.5)
    if shiny: star(s,40,124)
    return s.out()
def owl(blink=False,by=0,shiny=False,wind=0,tilt=0,**k):
    """부엉이: up all night, minding everybody's business. It only ever closes one eye."""
    BR=Ramp('24180f','5a4028','84623c','ac8856','d8b884') if not shiny else Ramp('14283a','2f5a74','4f86a0','82b4c4','c4e4e8')
    DK=Ramp('24180f','38261a','523a26','6e5034','8c6a46') if not shiny else Ramp('14283a','1f3c54','2f5670','46728c','6a94a8')
    CR=Ramp('5a4430','d8c49c','efe2c2','fcf6e4','ffffff'); OR=Ramp('6a2c08','e8821c','ffb02c','ffd45c','fff0a8') if not shiny else Ramp('4a1c4a','c04a9c','ee78c0','ffaedc','ffe4f4')
    BE=Ramp('1c1820','3a343c','5c545c','8c8488'); WD=Ramp('3a7a74','6fb8a8','a4dcc8','d6f5e6','f4fffa')
    s=Spr(130,126,ox=14,oy=12); b=by; q=wind; g=tilt
    # tail and far wing
    s.add('tl',DK,S((56,84),(72,82),(86,98),(90,108),(80,110),(62,100),t=.6),r=5)
    # body wrapped in its own wings, like a coat
    s.add('body',BR,S((22,56+b),(34,46+b),(60,46+b),(78,58+b),(84,78),(76,96),(56,104),(36,102),(22,90),(16,72+b)),ball=(48,74,38,34),cuts=(.10,.40,.80,.95))
    s.paint('body',CR,S((24,56+b),(44,54+b),(52,70),(48,92),(36,102),(24,92),(17,74)))
    for y,xs in ((66,(23,30,37,44)),(74,(20,27,34,41,47)),(82,(24,31,38,45)),(90,(28,35,42))):
        for x in xs: [s.px(x+dx,y+dy+(b if y<76 else 0),hx(DK.c[2])) for dx,dy in ((-2,-1),(-1,0),(0,1),(1,0),(2,-1),(-1,-1),(1,-1),(0,0))]
    s.add('wg',BR,S((52,52+b),(68,50+b),(82,62+b),(90,80),(92,98),(84,104),(76,96),(68,102),(62,92),(54,94),(48,78),(46,62+b),t=.8),r=10)
    for i,(x0,y0,x1,y1) in enumerate(((60,64,80,72),(58,72,83,82),(57,80,85,91))): s.paint('wg',DK,T([(x0,y0),((x0+x1)/2,y0+6),(x1,y1)],[3,4,3]),shift=0)
    for x0,y0,x1,y1 in ((84,102,80,90),(76,95,73,84),(68,100,66,88)): s.pline(x0,y0,x1,y1,hx(BR.line))
    s.paint('wg',CR,S((52,52+b),(62,51+b),(60,58+b),(52,62+b),t=.8),shift=0)
    # feet
    for x in (34,50):
        s.add('ft',OR,S((x-8,103),(x,99),(x+7,103),(x+7,107),(x-8,107),t=.6),r=3)
        for d in (-6,-1,4): s.pline(x+d,105,x+d-1,108,hx(BE.c[0]))
    # head, tilted when it's listening
    s.add('hd',BR,S((14,34+b),(18,20+b),(34,13+b),(54,13+b),(68,20+b),(73,34+b),(68,50+b),(52,58+b),(32,58+b),(18,50+b)),ball=(42,35+b,33,26),cuts=HC)
    # ear tufts like enormous eyebrows
    s.add('e1',DK,S((34,27+b),(24,18+b),(10,10+b),(-2,8+b+g),(4,16+b+g),(12,24+b),(24,31+b),t=.7),r=4); s.add('e2',DK,S((46,27+b),(56,17+b),(70,8+b),(84,5+b-g),(78,14+b-g),(70,23+b),(58,31+b),t=.7),r=4)
    s.add('fc1',CR,E(28,37+b,14.5,14),r=6,cuts=(.05,.3,.62)); s.add('fc2',CR,E(56,37+b,15,14),r=6,cuts=(.05,.3,.62))
    for cx in (28,56):
        for a in range(20,341,32):
            r_=math.radians(a); s.px(round(cx+12.4*math.cos(r_)),round(37+b+12*math.sin(r_)),hx(CR.c[0]))
    p=dict(K=K,W=W,O=hx(OR.c[2]),o=hx(OR.c[1]),y=hx(OR.c[3]),d=hx(OR.line))
    eye=["....dddddd....","..ddyyyyyydd..",".dyyyOOOOOood.",".dyOOKKKKOood.","dyOOKKKKKKOood","dyOKWWWKKKKOod","dyOKWWWKKKKOod","dyOKWWKKKKKOod","dOOKKKKKKKKood","dOOKKKKKKKKood","dOOOKKKKKKoood",".dOOoKKKKoood.",".dooooooooood.","..ddoooooodd..","....dddddd...."]
    s.stamp(eye,21,29+b,p)
    if blink: [s.pline(50,y+b,62,y+b,hx(CR.c[1])) for y in (36,37)]; s.pline(49,38+b,63,38+b,K); s.pline(50,39+b,62,39+b,K); [s.px(x,40+b,K) for x in (49,53,57,60,63)]
    else: s.stamp(eye,49,29+b,p)
    s.add('bk',BE,S((38,43+b),(42,40+b),(46,43+b),(45,49+b),(41,54+b),(39,49+b),t=.7),r=2.6); s.px(41,44+b,hx(BE.c[-1]))
    # the night wind under it
    for pts in (((0,94+q),(8,87+q),(18,91+q),(15,97+q),(9,94+q)),((90,112-q),(102,106-q),(112,111-q),(107,117-q),(101,113-q)),((-6,60-q),(1,55-q),(8,58-q))): s.add('wd',WD,T(list(pts),[1.4,3,3.4,2.6,1.4][:len(pts)]),r=2,cuts=(.2,.5,.8))
    if shiny: star(s,70,60+b)
    return s.out()
def shoe(blink=False,by=0,shiny=False,wisp=0,**k):
    """짚신: one straw shoe, still walking. Whoever wore it is only a chill in the air."""
    ST=Ramp('4a3014','a87c34','d4ac54','f0d282','fdf0bc') if not shiny else Ramp('3a1c24','9c4a50','c8747a','e8a8a4','fcdcd4')
    DK=Ramp('4a3014','765222','987034','b88e48','d8b068') if not shiny else Ramp('3a1c24','6c3038','8c464e','ac6268','cc8486')
    GF=Ramp('1c4a86','2f86d8','57c4f0','a6eefa','f0ffff') if not shiny else Ramp('1c5a3c','2fa868','5cd894','a6f4c4','effff4')
    RD=Ramp('4a1420','97243a','cc3b46','ee6a5c','ffa58c')
    s=Spr(124,112,ox=8,oy=8); b=by; q=wisp
    # the foot that isn't there: a cold flame in the shape of an ankle
    s.add('gh',GF,S((46,64+b),(44,46+b),(48,30+b),(44,18+q),(54,8+q),(56,18+b),(64,2-q),(70,14+b),(80,4+q),(80,20+b),(88,18-q),(84,34+b),(88,50+b),(86,66+b),t=.7),r=12,cuts=(.1,.38,.72))
    s.paint('gh',GF,S((56,62+b),(55,46+b),(61,32+b),(66,22+b),(72,34+b),(77,48+b),(76,62+b),t=.8),flat=3)
    # far edge of the shoe, inside
    s.add('ins',DK,S((36,62+b),(60,56+b),(92,58+b),(101,66+b),(88,74+b),(52,76+b),t=.8),r=6,cuts=(.3,.6,.9))
    s.add('gh2',GF,S((50,72+b),(47,60+b),(50,48+b),(84,48+b),(88,60+b),(84,74+b),t=.8),flat=2,line=False); s.paint('gh2',GF,S((56,74+b),(55,46+b),(76,46+b),(77,74+b),t=.4),flat=3)
    # sole: thick braided straw
    s.add('so',DK,S((4,82+b),(20,90+b),(50,93+b),(84,92+b),(106,84+b),(108,90+b),(98,98+b),(60,101+b),(24,99+b),(6,92+b),t=.8),r=5)
    for i,x in enumerate(range(12,104,7)): y=93+b-round(6*((x-56)/52)**2); s.pline(x,y-1,x+4,y+4,hx(DK.line)); s.px(x+2,y-1,hx(DK.c[3]))
    # upper: a round toe with the face, sides that sweep back to the heel
    s.add('up',ST,S((2,76+b),(5,64+b),(16,55+b),(31,53+b),(44,60+b),(56,72+b),(80,77+b),(96,72+b),(104,62+b),(111,64+b),(111,80+b),(100,90+b),(60,95+b),(20,93+b),(5,86+b),t=.8),r=12,cuts=(.12,.42,.80,.95))
    # straw cords from toe to sides
    for x0,y0,x1,y1 in ((49,67,51,87),(56,73,57,88),(63,76,64,89),(70,78,71,89),(77,79,78,89),(84,78,85,88),(91,76,92,86)): s.paint('up',DK,T([(x0,y0+b),((x0+x1)/2,(y0+y1)/2+b),(x1,y1+b)],[2.2,3.2,1.6]),flat=0)
    for y in (62,68,74,80,86):   # the weave on the toe
        for x in range(8+(y//6)%2*4,44,8): s.paint('up',DK,L((x,y+b),(x+4,y-2.5+b),w=1.3),flat=3)
    for x0,y0,x1,y1 in ((4,70,-3,66),(3,74,-5,73),(8,60,3,55),(108,92,115,95),(104,95,110,100),(110,52,115,46),(106,50,107,43),(30,54,33,47)): s.pline(x0,y0+b,x1,y1+b,hx(ST.c[1]))
    for y0,y1 in ((86,89),): s.paint('up',DK,L((6,y0+b),(40,y1+2+b),(80,y1+1+b),(108,y0-5+b),w=1.4))
    s.add('hl',ST,S((100,64+b),(103,52+b),(110,50+b),(114,58+b),(112,68+b),(105,72+b),t=.8),r=4); s.paint('hl',GF,E(108,59+b,2.4,4),flat=1)
    # loose cords for arms, the left one shading its eyes
    s.add('c1',ST,T([(40,64+b),(38,50+b),(26,44+b),(12,47+b-q)],[4.6,4,3.8,3.2]),r=2); s.pline(12,47+b-q,6,46+b-q,hx(ST.c[2])); s.pline(12,48+b-q,7,51+b-q,hx(ST.c[1])); s.pline(12,46+b-q,8,42+b-q,hx(ST.c[2]))
    s.add('c2',ST,T([(94,76+b),(106,84+b),(116,76+b+q)],[4.4,4,3]),r=2); s.pline(116,75+b+q,121,71+b+q,hx(ST.c[1])); s.pline(116,75+b+q,117,69+b+q,hx(ST.c[2]))
    s.add('kn',RD,S((36,60+b),(41,56+b),(47,60+b),(46,66+b),(39,67+b),t=.8),r=3); s.pline(41,67+b,38,73+b,hx(RD.c[1])); s.pline(45,66+b,48,72+b,hx(RD.c[1]))
    p=dict(K=K,W=W,b=hx(GF.c[2]),t=hx(GF.c[3]))
    if blink: s.pline(10,72+b,16,72+b,K); s.pline(24,71+b,32,71+b,K)
    else: s.stamp(["..KKK..",".KWWKK.","KKWWKKK","KKKKKKK","KKKKbKK",".KbbbK.","..KKK.."],9,66+b,p); s.stamp(["..KKKK..",".KWWKKK.","KKWWKKKK","KKKKKKKK","KKKKKbKK",".KbbbbK.","..KKKK.."],24,65+b,p)
    for x0,y0,x1,y1 in ((9,63,14,61),(33,62,28,60)): s.pline(x0,y0+b,x1,y1+b,hx(ST.line))   # worried brows
    s.stamp([".KK.","K..K"],17,78+b,p)
    s.stamp([".t.","tbt","tbb",".b."],33,72+b,p)   # one tear
    if shiny: star(s,70,84+b)
    return s.out()
