"""The three starter families, all nine forms. Every function returns a transparent picture facing left.
blink, by (head bob), tail, fl (flame frame), bub: animation. shiny=True: the 별난 colours."""
from sprite_kit import *
import random
W='fffdf4';K='1f1218'
PK=Ramp('8a2f3a','d9656a','f59a92','ffc2b3','ffd9cc')
RED=dict(K='5a1a20',R='8e2438',r='e8707a',W=W,w='e8dcc8')
HC=(.10,.40,.80,.955)
def hx(t): return '%02x%02x%02x'%t
def star(s,x,y):
    for dx,dy,c in ((0,-2,'fff6b0'),(0,-1,'ffe45c'),(-2,0,'fff6b0'),(-1,0,'ffe45c'),(0,0,'ffffff'),(1,0,'ffe45c'),(2,0,'fff6b0'),(0,1,'ffe45c'),(0,2,'fff6b0')): s.px(x+dx,y+dy,c)
def ring(cx,cy,r0,r1,n,a0=0,a1=360,jit=.18,seed=1,lean=.35,sq=1):
    """spiky ring (mane, flames): list of points"""
    R=random.Random(seed); p=[]
    for i in range(n):
        a=math.radians(a0+(a1-a0)*i/n); st=math.radians((a1-a0)/n)
        p.append((cx+r0*math.cos(a),cy+r0*sq*math.sin(a))); q=r1*(1-jit+2*jit*R.random()); p.append((cx+q*math.cos(a+st*lean),cy+q*sq*math.sin(a+st*lean)))
    return p
def pal(eye): return dict(K=K,W=W,G=eye[0],g=eye[1],d=eye[2])
FIRE=dict(OR=Ramp('5a1f1a','b04420','dd6a22','f38f31','ffb85a'),ST=Ramp('5a1f1a','6e2219','8c2d1a','ad3c1c','c9501f'),EM=Ramp('8a1f14','d93a18','ff7a1f','ffb02e','ffe884'),CR=Ramp('7a3a24','ecb67c','fbdcaa','fff2d4','fffaea'),SO=Ramp('2a1620','3a2028','553038','74484a','946a62'),eye=('8fc23a','d6ea62','567f22'))
FIRE_S=dict(OR=Ramp('2c2a4e','5b5f94','8388bd','aab2dd','d3dbf5'),ST=Ramp('2c2a4e','34315f','433f78','565294','6a68aa'),EM=Ramp('1c4a86','2a7fd0','43b4ee','8be2fa','e4fbff'),CR=Ramp('4a4870','b9bcdc','dadcf0','f1f2fc','ffffff'),SO=Ramp('1c1a34','2a2848','3c3a62','55527e','726f9c'),eye=('f0a62c','ffe07a','b36a18'))
GRS=dict(BR=Ramp('2c2a1c','5c5530','83773f','a99a58','cbbd7c'),SP=Ramp('2c2a1c','332f1e','443d24','5a4f2d','6f6238'),LF=Ramp('17371f','2a6a35','449346','76bd52','b9e07a'),PL=Ramp('4a5a1e','86a03a','b4c653','d9e07c','f5f3b4'),CR=Ramp('4f4a30','c9bf90','e6dfb8','f7f3da','fffdf0'),eye=('e8a92c','ffdf74','a8691a'))
GRS_S=dict(BR=Ramp('3e2230','7d4a5e','a96b7c','cf929c','eebfc0'),SP=Ramp('3e2230','4c2438','642f49','7c3f5b','93506d'),LF=Ramp('5e2414','b04a1c','dd7a26','f5ab3e','ffdf86'),PL=Ramp('7a3a1c','cf7a2e','eda54a','fccb78','fff0c0'),CR=Ramp('6a4450','dcb9b6','f0d7d0','fbeee8','fffaf6'),eye=('5ec2c8','bff0ec','2f7f8c'))
WTR=dict(BL=Ramp('14304a','2c628a','418db0','68b4cb','a3dde0'),ST=Ramp('14304a','173a5c','1d4c74','28638e','357ba4'),SI=Ramp('3c5a74','a4bfcd','cfe0e4','ecf5f4','ffffff'),FN=Ramp('14304a','1f6f86','2fa3a6','63cfbd','b5f0da'),eye=('4fb8d8','b8f0f4','276f9c'))
WTR_S=dict(BL=Ramp('5a3a1c','b07a2c','dba53e','f3cb62','fff0a8'),ST=Ramp('5a3a1c','6e4420','8c5a26','aa722c','c28a38'),SI=Ramp('7a6440','dccba2','f0e6c8','fbf7e6','ffffff'),FN=Ramp('6a2a1c','c0502c','e67c48','f8a97a','ffdcb8'),eye=('c86ab0','f6c0e6','8c3a7c'))
class C:
    def __init__(s,d): s.__dict__.update(d)
def foxtail(s,PL,cx,cy,rx,ry,rot=0,t=0,seed=7,n=34):
    R=random.Random(seed); s.add('plume',PL,E(cx,cy,rx,ry,rot),r=min(rx,ry)); m=s.lay['plume'].copy()
    for y in range(s.h):
        for x in range(s.w):
            if m[y,x]:
                q=(x*2+y*3)%8
                if q==0: s.I[y,x]=min(3,s.I[y,x]+1)
                elif q in (4,5): s.I[y,x]=max(0,s.I[y,x]-1)
    ca,sa=math.cos(math.radians(rot)),math.sin(math.radians(rot))
    for i in range(n):
        u=i/(n-1); a=math.radians(200+u*320); ex,ey=rx*math.cos(a),ry*math.sin(a)
        if ey>ry*.8: continue
        ln=R.choice((3,4,5)); dx,dy=math.cos(a)*ln*.8,-ln*.8; x0,y0=cx+ex*ca-ey*sa,cy+ex*sa+ey*ca; x1,y1=x0+dx*ca-dy*sa,y0+dx*sa+dy*ca
        s.pline(round(x0),round(y0),round(x1),round(y1),PL.c[1+(i%3>0)])
# ================= kittens =================
def noran(tail=0,blink=False,by=0,fl=0,shiny=False,word=False):
    c=C(FIRE_S if shiny else FIRE); s=Spr(92,94,ox=6,oy=6); b=by; t=tail
    s.add('tail',c.OR,T([(54,73),(68,79),(77,71),(75+t,58)],[7,9,9.5,6]),r=5); s.paint('tail',c.ST,L((66,86),(69,72),w=3),L((84,74),(71,69),w=3)); s.paint('tail',c.SO,E(75+t,55,7,6.5))
    # ring of fire he calls a mane
    s.add('mn2',c.EM,P(*ring(40,31+b,24,32+fl,15,-90,270,.14,3+fl,.7)),r=12,cuts=(.20,.62,.96),bias=-.12)
    s.add('mn',c.EM,P(*ring(40,32+b,20,26+fl,13,-80,280,.14,8+fl,.7)),r=9,cuts=(.05,.30,.66),line=False,bias=.12)
    # far arm, legs
    s.add('ar',c.OR,T([(52,55+b),(64,61+b),(55,69)],[7,7,6.5]),r=4)
    for x,xx in ((36,32),(49,52)): s.add('l',c.OR,T([(x,68),(x+(xx-x)*.4,78)],[11,9]),r=5); s.add('p',c.SO,E(xx-2,81,7.5,4.2),r=4)
    s.add('body',c.OR,S((32,48+b),(25,58),(27,70),(36,77),(48,77),(56,69),(54,55),(48,47+b)),ball=(41,64,23,24))
    s.paint('body',c.ST,T([(58,60),(47,62)],[4,1.4]),T([(57,67),(47,68)],[4,1.4]),T([(54,74),(46,74)],[3.4,1.2]))
    s.add('bib',c.CR,P((26,48+b),(23,58),(29,59),(29,67),(35,63),(39,71),(43,62),(49,64),(47,54),(52,48+b)),r=8,bias=.14)
    s.add('al',c.OR,T([(29,55+b),(17,60+b),(27,70)],[7.4,7.4,6.8]),r=4); s.paint('al',c.ST,L((15,66+b),(22,58+b),w=2.2)); s.add('hp',c.SO,E(28,70.5,4.4,3.8),r=3); s.add('hp2',c.SO,E(54.5,69.5,4,3.6),r=3)
    # small head, chin up
    s.add('er',c.OR,P((44,19+b),(54,2+b),(60,25+b)),r=4); s.paint('er',PK,P((48,19+b),(53.5,8+b),(57,22+b)))
    s.add('el',c.OR,P((20,23+b),(21,1+b),(35,17+b)),r=4); s.paint('el',PK,P((23,21+b),(23.5,8+b),(31,17+b)))
    s.add('head',c.OR,S((22,24+b),(32,17+b),(46,17+b),(56,24+b),(59,34+b),(55,43+b),(44,49+b),(30,49+b),(20,43+b),(18,33+b),t=.95),ball=(38,32+b,25,19),cuts=HC)
    s.paint('head',c.CR,E(27,40+b,10,7),E(33,43+b,12,7)); s.paint('head',c.ST,P((36,15+b),(40,15+b),(38,24+b)),P((29,16+b),(33,16+b),(32,23+b)),P((44,16+b),(48,17+b),(43,24+b)),T([(61,32+b),(52,33+b)],[3.6,1.2]),T([(59,40+b),(51,39+b)],[3.6,1.2]))
    p=pal(c.eye)
    if blink: s.pline(20,31+b,27,30+b,K); s.pline(39,30+b,48,31+b,K)
    else: # one lid lower than the other
        s.stamp(["KKKKKKKK.","KKKKKKKKK",".dGKWKdK.",".GGKKKgK.","..ggggK.."],18,28+b,p); s.stamp(["...KKKKKK.",".KKKKKKKKK","KKdGKWKGdK",".KGGKKKGgK",".KgGKKGggK","..KggggKK."],38,26+b,p)
        s.pline(38,22+b,46,21+b,c.ST.line and hx(c.ST.c[0])); s.pline(38,23+b,45,22+b,hx(c.ST.c[0]))
    s.stamp(["ppp",".P."],24,35+b,dict(p='e8707a',P='b8414f'))
    if word: s.stamp([".KKKKKKK.",".KRRRRRK.","..KrrrK..","...KKK..."],22,40+b,RED)
    else: s.stamp(["K...........K","KKK.......KKK",".KWWKKKKKWWK.","..KWWWWWWKK..","...KKKKKK...."],20,39+b,dict(K='6a2a20',W=W))
    if shiny: star(s,50,72)
    return s.out()
def pulk(tail=0,blink=False,by=0,shiny=False,word=False,**k):
    """the pounce: chest on the floor, bottom in the air"""
    c=C(GRS_S if shiny else GRS); s=Spr(130,104,ox=8,oy=12); b=by; t=tail; w=t-1
    s.add('h2',c.BR,T([(80,46),(76,62),(70,74)],[13,8,6]),r=4,bias=-.32); s.add('hp2',c.CR,E(67,80,6.4,3.4),r=3,bias=-.25)
    s.add('stem',c.LF,T([(90+w,34),(101+w,34),(107+w,26),(106+t*2,18)],[4.6,4,3.6,3.2]),r=2); foxtail(s,c.PL,107+t*2.4,6,6.4,12,10+t*5)
    # slope of the back from rump to shoulder
    s.add('body',c.BR,S((30,60+b),(38,50+b),(50,46+b),(62,38),(74,29),(88,28),(97,36+w*.4),(98,48),(90,56),(76,57),(64,63),(56,73),(42,79),(30,75+b)),r=12)
    s.add('hq',c.BR,E(87,45,12.5,13.5),ball=(86,44,16,17)); s.add('h1',c.BR,T([(90,54),(99,65),(94,77)],[13,8,6.4]),r=4); s.add('hp1',c.CR,E(90.5,80,7.4,3.5),r=3)
    s.paint('body',c.CR,T([(44,80),(58,73),(66,63),(77,58)],[5,5,4,2]))
    for x,y,r_ in ((58,46,-35),(66,40,-35),(74,34,-30),(83,32,-10),(92,35,20),(68,49,-30),(60,56,-30),(77,42,-20),(86,40,0),(94,45,60),(82,49,10),(91,53,40),(75,50,-20),(52,53,-30),(51,64,-20)): s.paint(['body','hq'],c.SP,E(x,y,2.9,1.6,r_))
    s.paint(['h1'],c.SP,L((91,64),(104,67),w=2),L((90,71),(101,72),w=2))
    # arms flat out in front
    s.add('f2',c.BR,T([(44,70),(32,75),(18,77)],[9,7.4,6.4]),r=4,bias=-.25); s.add('fp2',c.CR,E(13,78,6.6,3.6),r=3,bias=-.15)
    s.add('f1',c.BR,T([(54,74),(42,79),(28,80.5)],[10,8,7]),r=4); s.paint('f1',c.SP,L((44,74),(47,84),w=2),L((37,75),(39,85),w=2)); s.add('fp1',c.CR,E(23,80.6,7.4,3.9),r=3)
    for x in (19,22): s.pline(x,81,x,83,hx(c.CR.c[0]))
    # leaf ears, swept back
    s.add('er',c.LF,S((37,42+b),(41,28+b),(52,18+b),(67,13+b),(64,27+b),(56,39+b),(48,47+b),t=.7),r=5)
    s.add('el',c.LF,S((14,43+b),(8,33+b),(6,17+b),(17,23+b),(26,32+b),(29,40+b),t=.7),r=5)
    for q in ((43,41,64,16),(50,33,49,24),(56,26,55,19),(52,31,60,30),(23,38,8,20),(17,31,10,31),(14,27,15,23)): s.pline(q[0],q[1]+b,q[2],q[3]+b,hx(c.LF.c[0]))
    s.add('head',c.BR,S((13,43+b),(21,37+b),(33,36+b),(44,41+b),(50,49+b),(57,52+b),(51,56+b),(55,62+b),(47,63+b),(41,69+b),(28,72+b),(16,70+b),(8,64+b),(1,64+b),(5,58+b),(0,54+b),(7,50+b),t=.75),ball=(29,53+b,29,21),cuts=HC)
    s.paint('head',c.CR,E(21,66+b,11,6),E(29,67+b,11,5.5)); s.paint('head',c.CR,P((21,34+b),(24,34+b),(24,48+b),(22,49+b)),P((34,34+b),(37,35+b),(32,48+b),(30,48+b)),T([(57,52+b),(42,55+b)],[3,1.4]))
    s.paint('head',c.SP,P((25.5,34+b),(32.5,34+b),(29,46+b),(27,46+b)),P((17,37+b),(20,35+b),(20,48+b),(18.5,48+b)),P((38.5,35+b),(42,38+b),(35.5,49+b),(33.5,48+b)),T([(56,61+b),(43,59+b)],[4,1.4]),E(45,46+b,2.2,1.6),T([(0,64+b),(10,60+b)],[3.4,1.2]))
    p=pal(c.eye)
    if blink: s.pline(10,56+b,18,57+b,K); s.pline(30,57+b,41,54+b,K)
    else: # locked on target
        s.stamp(["KKK.......","KKKKKK....","KKKKKKKKK.",".GGKWWKKK.",".GGKWKKGgK","..gGKKKgK.","...ggggK.."],9,50+b,p); s.stamp(["..........KK",".......KKKKK","...KKKKKKKKK",".KKKKKKKKKK.",".KGGKWWKGgK.","KKGGKWKKGgK.",".KgGGKKGgK..","..KKggggK..."],30,48+b,p)
    s.stamp(["ppp","PpP"],20,60+b,dict(p='d98676',P='8f4a44'))
    if word: s.stamp([".KKKK.","KRRRRK",".KKKK."],18,65+b,RED)
    else: s.stamp(["...KK...",".KK..KK.","K......K",".......W"],18,63+b,dict(K='4a3a24',W=W))
    if shiny: star(s,85,47)
    return s.out()
def godeung(tail=0,blink=False,by=0,shiny=False,word=False,bub=0,**k):
    c=C(WTR_S if shiny else WTR); s=Spr(96,72,ox=4,oy=8); b=by; t=tail
    s.add('fl',c.FN,S((70,40),(70,28+t),(66,16+t),(75,20+t),(80,25+t),(85,18+t),(91,14+t),(88,28+t),(80,40),t=.7),r=5)
    for q in ((74,37,71,24),(76,37,78,28),(78,37,86,22)): s.pline(q[0],q[1],q[2],q[3]+t,hx(c.FN.c[0]))
    s.add('df',c.FN,S((50,16+b),(56,6+b),(67,7+b),(65,20+b),t=.7),r=4); s.pline(55,14+b,61,8+b,hx(c.FN.c[0])); s.pline(60,15+b,64,11+b,hx(c.FN.c[0]))
    # one round bean, no neck, no hurry
    s.add('er',c.BL,S((26,14+b),(30,4+b),(38,1+b),(40,13+b),t=.8),r=4); s.paint('er',c.FN,S((29,13+b),(32,6+b),(37,5+b),(37,12+b),t=.8),shift=1)
    s.add('el',c.BL,S((9,22+b),(7,12+b),(11,6+b),(19,14+b),t=.8),r=4); s.paint('el',c.FN,S((11,19+b),(10,13+b),(12,10+b),(16,15+b),t=.8),shift=1)
    s.add('body',c.BL,S((8,22+b),(18,13+b),(34,10+b),(52,12+b),(68,20+b*.6),(77,33),(78,46),(70,55),(50,58),(26,58),(9,54),(3,42),(3,31+b),t=1.0),ball=(39,34+b*.5,42,28),cuts=HC)
    def wave(x,y0,y1,w=2.7,a=1.7): return L(*[(x+a*math.sin(i*1.5),y0+(y1-y0)*i/6) for i in range(7)],w=w)
    s.paint('body',c.ST,wave(22,11+b,20+b,2.4,1.2),wave(28,9+b,20+b,2.4,1.2),wave(44,9+b,30),wave(52,10+b,34),wave(60,13+b,37),wave(68,18+b,39),wave(75,26,42))
    s.paint('body',c.SI,E(24,56,26,16),E(46,60,34,11))
    for x in (13,31): s.add('p',c.SI,E(x,58.5,6,3.6),r=3)
    s.add('p',c.SI,E(60,58.5,8,3.4),r=3)
    s.add('cf',c.FN,S((42,36+b),(52,33+b),(50,38+b),(55,42+b),(48,44+b),(44,46+b),t=.6),r=3)
    p=pal(c.eye)
    if blink: s.pline(7,33+b,13,33+b,K); s.pline(27,33+b,35,33+b,K); s.px(6,32+b,K); s.px(14,32+b,K); s.px(26,32+b,K); s.px(36,32+b,K)
    else: # looking up at nothing
        s.stamp(["..KKKK..",".KWWWKK.","KKWWWKKK","KKWWKKKK","KKKKKKGK","KGKKKGgK",".KGGggK.","..KKKK.."],6,27+b,p); s.stamp(["...KKKK...",".KKWWWKKK.",".KWWWWKKK.","KKWWWKKKKK","KKKKKKKKGK","KGKKKKKGgK",".KGGKGggK.","..KKKKKK.."],27,26+b,p)
    s.stamp(["ppp",".P."],19,35+b,dict(p='f08c94',P='b8505f'))
    if word: s.stamp([".KKK.","KRRRK","KrrrK",".KKK."],18,39+b,RED)
    else:
        s.stamp(["K.......K",".KKKKKKK.",".KRRRRRK.","..KrrrK..","...KKK..."],16,37+b,RED)
        for x,y,q in ((25,40,'dff8ff'),(25,41,'8fd8ee'),(25,42,'8fd8ee'),(24,43,'8fd8ee'),(25,43,'dff8ff'),(26,43,'8fd8ee'),(24,44,'8fd8ee'),(25,44,'dff8ff'),(26,44,'5cb0d2'),(25,45,'5cb0d2')): s.px(x,y+b,q)
    for x,y in ((5,38),(6,38),(7,38),(38,38),(39,38),(40,38)): s.px(x,y+b,'f0a0a8' if not shiny else 'f0a878')
    if shiny: star(s,60,44)
    return s.out()
def fl1(x,y,ln,ang,w,bend=.35):
    """one flame: base at x,y, tongue of length ln along ang (deg), curling by bend"""
    a=math.radians(ang); ux,uy=math.cos(a),math.sin(a); nx,ny=-uy,ux
    q=lambda u,v:(x+ux*ln*u+nx*(w*v+bend*ln*u*u*.5),y+uy*ln*u+ny*(w*v+bend*ln*u*u*.5))
    return S(q(-.12,-.45),q(.2,-.62),q(.55,-.36),q(1.0,0),q(.62,.22),q(.3,.58),q(-.12,.45),t=.8)
def tiger(blink=False,by=0,fl=0,tail=0,shiny=False,**k):
    c=C(FIRE_S if shiny else FIRE); bk=Ramp('1a0c12','24121a','321a20','432428','563034') if not shiny else Ramp('10102a','16163a','22224c','323264','44447c')
    s=Spr(196,164,ox=10,oy=18); b=by; t=tail; R=random.Random(3+fl)
    # tail with a burning tip
    for a,l,w in ((-120,20,9),(-90,27,11),(-62,20,9)): s.add('tf',c.EM,fl1(170+t,22,l+R.random()*4,a,w,.2),r=5,cuts=(.1,.4,.72))
    s.add('tail',c.OR,T([(150,84),(170,86),(178,66),(168,48),(170+t,26)],[14,14,13,12,9]),r=6)
    for x0,y0,x1,y1 in ((160,96,166,76),(188,82,168,72),(186,58,166,60),(178,42,158,46),(180,30,160,32)): s.paint('tail',bk,L((x0,y0),(x1,y1),w=4.4))
    # far legs
    s.add('h2',c.OR,T([(120,98),(125,118),(116,131)],[24,15,13]),r=6,bias=-.32); s.add('hp2',c.CR,E(110,134,13,6),r=4,bias=-.25)
    s.add('f2',c.OR,T([(64,88),(44,99),(28,103)],[28,22,18]),r=7,bias=-.12); 
    for q in (((58,82),(54,96)),((46,86),(42,102)),((36,90),(33,104))): s.paint('f2',bk,T(q,[4.6,1.4]))
    # fire along the spine
    for x,y,l,a,w in ((158,74,22,-48,13),(146,62,28,-52,15),(132,52,34,-55,17),(116,44,40,-58,19),(100,38,42,-62,20)): s.add('sf',c.EM,fl1(x,y,l+R.random()*7,a,w,.3),r=7,cuts=(.12,.42,.74))
    s.add('body',c.OR,S((58,62),(72,42),(96,35),(120,44),(142,56),(160,76),(160,98),(140,109),(112,110),(88,114),(64,100)),r=26,cuts=(.16,.44,.80))
    s.add('hq',c.OR,E(143,91,22,24),ball=(141,88,27,30)); s.add('h1',c.OR,T([(147,104),(157,118),(148,131)],[24,16,14]),r=6)
    s.add('hp1',c.CR,E(142,134.5,15,6.6),r=5)
    s.add('sh',c.OR,S((74,56),(92,48),(108,60),(112,82),(104,104),(88,110),(72,98),(68,76)),ball=(90,76,28,36)); s.add('f1',c.OR,T([(90,92),(93,112),(86,128)],[31,24,20]),r=9)
    s.add('fp1',c.CR,E(80,132.5,18,8.4),r=6)
    for i,x in enumerate((67,74,82)):
        s.pline(x,134,x-1,139,hx(c.CR.c[0])); s.add('cl',c.CR,P((x-5,137),(x-1,137),(x-5,142)),r=2,flat=3,line=False)
    # stripes: black outside, still burning inside
    B=['body','hq','sh','f1','h1']
    for q in (((108,40),(112,54),(108,66)),((122,46),(127,60),(122,74)),((136,54),(140,66),(134,80)),((150,64),(150,76),(142,86)),((162,80),(154,88),(144,94)),((164,96),(154,102),(146,104)),((160,112),(152,116),(147,117)),((92,48),(96,60),(92,70)),((112,74),(104,78),(94,80)),((112,88),(104,92),(94,94)),((106,104),(98,106),(90,106)),((104,116),(96,118),(88,118)),((118,108),(118,98),(114,88)),((130,108),(128,98),(122,90))):
        s.paint(B,bk,T(q,[7.6,6,1.4])); s.paint(B,c.EM,T([q[0],q[1]],[2.4,1.0]),flat=2)
    # mane: three sheets of fire, blown back
    for rr,n,lo,cu,bi,se in ((40,17,.75,(.18,.60,.97),-.10,5),(33,15,.62,(.06,.34,.72),.10,9)):
        for i in range(n):
            a=-138+205*i/(n-1); aa=math.radians(a); x=60+rr*.62*math.cos(aa); y=54+rr*.62*math.sin(aa); ln=rr*lo*(.85+.4*R.random())*(1.25 if -130<a<10 else .8)
            s.add('mn',c.EM,fl1(x,y,ln,a*.72-22,16,.3),r=7,cuts=cu,bias=bi,line=(i%2==0))
    # ears
    s.add('er',c.OR,S((70,30+b),(74,14+b),(86,10+b),(92,20+b),(86,36+b),t=.9),r=5); s.paint('er',bk,P((82,6+b),(98,12+b),(94,28+b),(88,18+b))); s.paint('er',PK,S((75,29+b),(78,19+b),(84,18+b),(84,32+b)))
    s.add('el',c.OR,S((28,34+b),(24,18+b),(32,10+b),(42,15+b),(46,28+b),t=.9),r=5); s.paint('el',bk,P((20,22+b),(26,8+b),(36,8+b),(28,18+b))); s.paint('el',PK,S((31,31+b),(29,21+b),(33,17+b),(40,26+b)))
    # cheek ruff
    s.add('ruff',c.CR,P((30,60+b),(26,74+b),(34,76+b),(32,90+b),(44,88+b),(50,100+b),(58,91+b),(68,98+b),(72,87+b),(84,89+b),(82,76+b),(95,74+b),(88,62+b),(97,54+b),(86,46+b),(60,40+b)),r=11,bias=.04)
    # open jaw
    s.add('jaw',c.CR,S((26,78+b),(29,90+b),(40,97+b),(54,94+b),(64,82+b),(60,70+b),(36,70+b),t=.9),r=7,bias=-.05)
    MO=Ramp('4a1220','5e1626','8e2438','c04858','e8808a'); s.paint('jaw',MO,S((25,64+b),(27,80+b),(34,89+b),(50,88+b),(59,78+b),(60,62+b)),flat=0); s.paint('jaw',MO,S((33,84+b),(38,79+b),(48,79+b),(52,86+b),(44,90+b),(35,89+b)),flat=2); s.paint('jaw',MO,L((37,82+b),(47,81+b),w=1.6),flat=3)
    # skull and muzzle
    s.add('head',c.OR,S((30,42+b),(38,30+b),(54,25+b),(71,29+b),(83,42+b),(86,56+b),(79,69+b),(64,73+b),(50,70+b),(40,66+b),(28,56+b),t=.95),ball=(56,50+b,36,30),cuts=HC)
    s.add('muz',c.CR,S((18,56+b),(24,49+b),(36,48+b),(49,53+b),(60,60+b),(61,70+b),(50,74+b),(38,70+b),(28,74+b),(19,70+b),t=.95),r=9,bias=.06,line=False)
    s.paint('head',c.CR,E(35,38+b,6.5,3.2,-14),E(66,37+b,8.5,3.6,12))
    for y,w in ((30,6),(34.5,5),(39.5,6.5)): s.paint('head',bk,L((50-w,y+b+.8),(50+w,y+b),w=2.3))
    s.paint('head',bk,L((50,30+b),(50,40+b),w=2.3))
    for q in (((90,48),(74,52)),((90,59),(75,60)),((82,70),(70,66)),((80,32),(71,40)),((28,48),(35,49)),((30,37),(35,42))): s.paint(['head','ruff'],bk,T([(q[0][0],q[0][1]+b),(q[1][0],q[1][1]+b)],[5.4,1.4]))
    s.stamp([".ppppppp.","PpppppppP",".PPpppPP.","...PPP..."],19,49+b,dict(p='e8707a',P='a83a4a'))
    s.pline(23,53+b,24,62+b,hx(c.CR.c[0])); s.pline(24,62+b,31,66+b,hx(c.CR.c[0]))
    for x,y in ((38,60),(43,62),(41,66),(47,66)): s.px(x,y+b,hx(c.CR.c[0]))
    # fangs
    for q in (((25,71),(31,71),(28,84)),((48,72),(55,72),(51,86))): s.add('fg',c.CR,P(*[(x,y+b) for x,y in q]),r=2,flat=3)
    for q in (((31,92),(35,90),(32,82)),((47,91),(52,89),(49,81))): s.add('fg',c.CR,P(*[(x,y+b) for x,y in q]),r=2,flat=2)
    for x in (34,37,40,43): s.px(x,73+b,W); s.px(x,74+b,W); s.px(x+1,73+b,W)
    p=pal(c.eye); p['Y']='fff6b0'
    if blink: s.pline(31,46+b,39,47+b,K); s.pline(56,48+b,70,44+b,K)
    else:
        s.stamp(["KK........","KKKKK.....","KKKKKKKK..",".gGGKKKKKK",".gGGKWGGK.","..gGKKGK..","...KKKK..."],31,41+b,p); s.stamp([".............KK","..........KKKKK","......KKKKKKKKK","..KKKKKKKKKGgK.",".KKGGKKWGGGgK..","..KGGKKKGGgK...","...KKGGGGKK....",".....KKKK......"],55,40+b,p)
    # raised paw over everything
    s.add('fp2',c.CR,E(20,104,14,9.5,-8),r=6)
    for x in (12,18,25): s.pline(x,106,x-1,111,hx(c.CR.c[0])); s.add('cl',c.CR,P((x-5,109),(x,110),(x-5,117)),r=2,flat=3)
    if shiny: star(s,140,92)
    return s.out()
BL_=Ramp('6a1f3a','c04a78','ee86a8','ffc0d0','fff0f4')
def blossom(s,x,y,r=3.2,R=BL_,n=''):
    for i in range(5):
        a=math.radians(-90+72*i); s.add('bl'+n,R,E(x+r*.95*math.cos(a),y+r*.95*math.sin(a),r*.78,r*.78),r=2,line=False,cuts=(.05,.3,.72))
    s.px(round(x),round(y),'ffe27a'); s.px(round(x)-1,round(y),'f0b040')
def leopard(blink=False,by=0,tail=0,shiny=False,**k):
    c=C(GRS_S if shiny else GRS); GO=Ramp('3a2a16','8a6a2e','bf9a48','e6c876','f8e8ae') if not shiny else Ramp('3e2230','8d5a74','bf86a0','e4b6c4','f8dce0')
    RO=Ramp('3a2a16','3e2a1c','563a24','72502e','8a683e') if not shiny else Ramp('3e2230','4c2438','642f49','7c3f5b','93506d'); WD=Ramp('24161c','4a2e34','6e4a48','94695c','b88e78'); BM=BL_ if not shiny else Ramp('1c4a6a','4a94c0','8accea','c8f0fa','ffffff')
    s=Spr(190,168,ox=8,oy=28); b=by; t=tail
    # long tail over the back, ending in blossom
    tp=[(146,76),(164,80),(174,62),(166,40),(150,30+t),(140,16+t)]; s.add('tail',GO,T(tp,[9,9,9,8.4,7.4,5]),r=4)
    for x0,y0,x1,y1 in ((156,72,156,88),(168,66,182,72),(164,52,178,50),(156,40,170,34),(144,38+t,152,24+t)): s.paint('tail',RO,L((x0,y0),(x1,y1),w=3))
    for x,y,r in ((141,12+t,4),(134,18+t,3.2),(146,20+t,3),(137,5+t,3)): blossom(s,x,y,r,BM)
    # far legs
    s.add('h2',GO,T([(122,84),(127,106),(117,131)],[18,10,8]),r=5,bias=-.32); s.add('hp2',c.CR,E(112,134.5,9.5,4.6),r=3,bias=-.25)
    s.add('f2',GO,T([(62,86),(47,96),(40,112)],[15,11,8]),r=5,bias=-.2); s.add('fp2',c.CR,E(37.5,116,6.4,5.4,20),r=3,bias=-.1)
    # long lean body
    s.add('body',GO,S((56,62),(72,54),(94,54),(116,58),(138,58),(152,70),(150,86),(132,90),(110,84),(90,90),(70,98),(56,88)),r=18)
    s.add('hq',GO,E(138,79,17,19),ball=(136,77,21,24)); s.add('h1',GO,T([(143,88),(154,108),(143,131)],[21,11,9]),r=5); s.add('hp1',c.CR,E(137.5,134.5,11,5),r=3)
    s.add('sh',GO,E(70,78,17,20),ball=(69,76,21,25)); s.add('f1',GO,T([(71,88),(72,110),(67,131)],[18,11.5,9.4]),r=5); s.add('fp1',c.CR,E(62.5,134.5,10.5,5),r=3)
    s.paint('body',c.CR,T([(70,99),(90,92),(110,86),(130,92)],[5,5,4,3]))
    for x,y,w in ((59,134,0),(63,135,0),(134,134,0),(138,135,0)): s.pline(x,y,x,y+3,hx(c.CR.c[0]))
    # plum-blossom rosettes: a ring of dark petals round a pink heart
    B=['body','hq','sh','h1','f1']
    for x,y,r in ((92,64,3.4),(104,70,3.6),(116,66,3.4),(98,79,3.2),(112,79,3.2),(128,66,3.2),(134,78,3.8),(146,74,3.2),(142,90,3.2),(128,86,2.8),(84,74,3.2),(70,74,3.4),(60,82,2.8),(76,86,3),(86,86,2.8),(69,98,2.6),(150,100,2.4),(120,56,2)):
        for i in range(5):
            a=math.radians(-90+72*i+x*7); s.paint(B,RO,E(x+r*math.cos(a),y+r*math.sin(a),1.55,1.55))
        s.paint(B,BM,E(x,y,1.5,1.5),flat=1)
    for y in (106,114,122): s.paint(['f1'],RO,L((62,y),(70,y+1),w=2)); s.paint(['h1'],RO,L((148,y-4),(158,y-3),w=2))
    # neck
    s.add('neck',GO,T([(68,76),(57,58),(49,42+b)],[30,25,21]),r=9); s.paint('neck',c.CR,T([(50,86),(43,66),(37,50+b)],[13,10,8]))
    # cloak of leaves over the shoulders
    def leaf(x,y,ln,ang,w):
        a=math.radians(ang); ux,uy=math.cos(a),math.sin(a); nx,ny=-uy,ux; q=lambda u,v:(x+ux*ln*u+nx*w*v,y+uy*ln*u+ny*w*v)
        s.add('lf',c.LF,S(q(0,0),q(.3,-.52),q(.65,-.42),q(1,0),q(.65,.42),q(.3,.52),t=.85),r=4,bias=-.02); A,B_=q(.12,0),q(.86,0); s.pline(round(A[0]),round(A[1]),round(B_[0]),round(B_[1]),hx(c.LF.c[0]))
    for x,y,l,a,w in ((96,50,26,62,13),(86,48,28,74,13),(106,54,20,48,11),(76,50,30,88,14),(66,54,28,104,13),(60,60,24,122,12),(92,46,24,38,12),(80,44,24,58,12),(70,44,26,78,13),(62,46,24,98,12),(74,38,20,34,11),(66,38,20,62,11)): leaf(x,y+(b if y<48 else 0),l,a,w)
    # antlers: plum branches in flower
    s.add('a2',WD,T([(60,24+b),(72,10+b),(86,4+b),(102,-10+b)],[6,5,4,2.2]),r=2); s.add('a2',WD,T([(74,9+b),(76,-6+b),(84,-18+b)],[3.6,3,1.6]),r=2); s.add('a2',WD,T([(88,3+b),(100,6+b),(110,2+b)],[3,2.4,1.4]),r=2)
    s.add('a1',WD,T([(40,22+b),(32,8+b),(20,2+b),(10,-12+b)],[6,5,3.8,2.2]),r=2); s.add('a1',WD,T([(30,7+b),(34,-8+b),(30,-20+b)],[3.6,3,1.6]),r=2); s.add('a1',WD,T([(20,2+b),(8,4+b),(0,-1+b)],[2.8,2.2,1.4]),r=2)
    for x,y,r in ((102,-11,3.6),(84,-19,3.4),(111,1,3),(94,-3,2.8),(77,-3,2.6),(10,-13,3.4),(30,-21,3.4),(-1,-1,2.8),(33,-6,2.6),(22,0,3),(70,12,2.6),(87,5,2.6)): blossom(s,x,y+b,r,BM)
    # small proud head
    s.add('er',GO,S((58,28+b),(62,15+b),(70,12+b),(74,20+b),(68,34+b),t=.85),r=4); s.paint('er',RO,P((67,10+b),(77,14+b),(76,26+b),(70,19+b))); s.paint('er',PK,S((62,28+b),(64,20+b),(68,19+b),(67,30+b)))
    s.add('el',GO,S((28,32+b),(25,19+b),(30,13+b),(37,18+b),(42,27+b),t=.85),r=4); s.paint('el',RO,P((21,22+b),(27,11+b),(33,12+b),(27,19+b))); s.paint('el',PK,S((30,29+b),(29,21+b),(31,19+b),(36,26+b)))
    s.add('head',GO,S((29,32+b),(37,25+b),(50,23+b),(62,27+b),(69,36+b),(74,43+b),(68,45+b),(69,52+b),(60,54+b),(50,59+b),(38,60+b),(29,55+b),(24,46+b),(25,38+b),t=.85),ball=(48,41+b,28,22),cuts=HC)
    s.paint('head',c.CR,E(35,53+b,10,6.5),E(42,55+b,10,5.5)); s.paint('head',c.CR,P((37,24+b),(39.5,23+b),(39.5,36+b),(38,36+b)),P((49,22+b),(52,23+b),(47,36+b),(45.5,36+b)),E(33,39+b,3.5,1.8,-20),E(56,37.5+b,5,2,14))
    for q in ((43,27),(44,31),(33,30),(56,28),(61,32),(65,38),(60,46),(63,49),(41,24.5)): s.paint('head',RO,E(q[0],q[1]+b,1.6,1.4))
    s.paint('head',RO,T([(30,45+b),(28,52+b)],[1.8,1.8]),T([(53,47+b),(50,54+b)],[2,1.6]))
    p=pal(c.eye)
    if blink: s.pline(28,43+b,34,44+b,K); s.pline(45,44+b,55,42+b,K)
    else:
        s.stamp(["KK......","KKKKK...","KKKKKKK.",".GKWKGK.",".GKKKgK.","..ggg..."],27,40+b,p); s.stamp([".........KK","......KKKKK","..KKKKKKKK.",".KGGKWKGgK.","..KGKKKgK..","...KgggK..."],45,39+b,p)
    s.stamp(["ppppp",".PpP.","..P.."],31,48+b,dict(p='d98676',P='8f4a44')); s.stamp(["....K....","....K....",".KKKKKKK.","K.......K"],29,51+b,dict(K='5a3a24'))
    # loose petals
    for x,y in ((20,40),(12,62),(90,20),(118,30),(160,110),(98,112),(26,92),(172,96)): s.stamp([".rR","Rr."],x,y,dict(R=hx(BM.c[1]),r=hx(BM.c[2])))
    if shiny: star(s,146,82)
    return s.out()
def haetae(blink=False,by=0,tail=0,shiny=False,**k):
    c=C(WTR_S if shiny else WTR); GD=Ramp('5a3410','b87a20','e8b03a','ffd86a','fff4b8'); RC=Ramp('4a1420','97243a','cc3b46','ee6a5c','ffa58c'); HN=Ramp('5a5a6a','b0a890','dcd2b0','f6efd6','ffffff')
    s=Spr(192,168,ox=12,oy=26); b=by; t=tail
    # the tail is a breaking wave
    s.add('tail',c.BL,T([(122,122),(148,122),(164,104),(164,80),(150,58)],[22,26,28,26,20]),r=11)
    s.add('wv',c.FN,S((162,88),(172,66),(170,42+t),(154,24+t),(134,20+t),(120,30+t),(120,44+t),(130,50+t),(138,44+t),(134,38+t),(142,36+t),(148,46+t),(144,62),(136,72),(142,88),(152,94),t=.95),r=9)
    for q in (((166,78),(166,50+t),(150,32+t),(134,28+t)),((158,82),(159,56+t),(146,40+t))): s.paint('wv',c.SI,T(q,[2,2.6]+[2]*(len(q)-2)),flat=2)
    for x,y,r in ((128,21,6),(119,28,5.4),(116,38,5),(120,47,4.4),(138,17,6),(148,19,5)): s.add('fm',c.SI,E(x,y+t,r,r*.92),r=4,cuts=(.05,.3,.62))
    for x,y,r in ((112,18,2.4),(108,28,1.8),(114,10,1.6)): s.add('dr',c.SI,E(x,y+t,r,r),r=2,cuts=(.05,.3,.62))
    # haunch, body
    s.add('body',c.BL,S((58,66),(50,92),(58,124),(92,134),(126,132),(142,114),(136,88),(112,70),(84,58)),r=24)
    s.add('hq',c.BL,E(118,110,25,25),ball=(116,107,31,32)); s.add('hp',c.SI,E(103,134,20,7.4),r=5)
    # fish scales, kept from the mackerel days
    for ry in range(9):
        for rx in range(10):
            x=74+rx*8+(ry%2)*4; y=68+ry*7.4
            s.paint(['body','hq'],c.ST,lambda q,x=x,y=y:(q.set_line_width(1.5),q.arc(x,y,4.4,.15,2.99),q.stroke()))
    # shoulder fins
    s.add('sf',c.FN,S((92,84),(108,66),(124,62),(116,74),(130,76),(118,84),(126,94),(110,94),(98,98),t=.6),r=6)
    for q in ((98,88,118,67),(100,90,122,79),(102,92,118,91)): s.pline(*q,hx(c.FN.c[0]))
    # pillar legs
    s.add('f2',c.BL,T([(56,86),(52,110),(50,130)],[27,23,21]),r=8,bias=-.08); s.add('fp2',c.SI,E(46,134.5,16,7.4),r=5)
    s.add('f1',c.BL,T([(86,88),(88,110),(86,130)],[31,26,23]),r=9); s.add('fp1',c.SI,E(82,134.5,18,8),r=5)
    for x in (38,45,52,74,82,90): s.pline(x,134,x,140,hx(c.SI.c[0]))
    for y in (100,108,116): s.paint(['f1','f2'],c.ST,L((40,y+3),(47,y),w=2.4),L((97,y+1),(104,y+3),w=2.4))
    s.add('bib',c.SI,S((44,70),(46,92),(58,104),(72,104),(82,92),(82,70)),r=12,bias=.08)
    for i in range(4): s.paint('bib',c.BL,L((48,82+i*6),(63,86+i*6),(79,82+i*6),w=1.3),flat=2)
    # mane of stone curls
    def curl(x,y,r,f=1,bi=0):
        s.add('cu',c.FN,E(x,y,r,r),ball=(x,y,r*1.25,r*1.25),bias=bi)
        pts=[(x+f*(r*.72*(1-u))*math.cos(u*8.2+.6),y+(r*.72*(1-u))*math.sin(u*8.2+.6)) for u in np.linspace(0,1,22)]
        for (a0,b0),(a1,b1) in zip(pts,pts[1:]): s.pline(round(a0),round(b0),round(a1),round(b1),hx(c.FN.c[0]))
    for i in range(10): a=math.radians(-120+232*i/9); curl(64+45*math.cos(a),46+41*math.sin(a)+b,10.5,1,-.12)
    for x,y in ((18,66),(22,80),(34,90)): curl(x,y+b,9,-1,.05)
    for i in range(9): a=math.radians(-128+226*i/8); curl(62+34*math.cos(a),46+31*math.sin(a)+b,9.6,1,.04)
    # head
    s.add('er',c.FN,S((78,30+b),(88,14+b),(102,8+b),(100,20+b),(108,26+b),(94,36+b),(84,40+b),t=.7),r=5); s.pline(86,32+b,98,14+b,hx(c.FN.c[0])); s.pline(90,34+b,102,25+b,hx(c.FN.c[0]))
    s.add('el',c.FN,S((26,36+b),(16,24+b),(8,20+b),(12,30+b),(6,36+b),(18,42+b),(26,46+b),t=.7),r=5); s.pline(24,38+b,12,25+b,hx(c.FN.c[0]))
    s.add('hn',HN,T([(48,24+b),(46,8+b),(52,-10+b),(62,-20+b)],[13,10,6.4,2.4]),r=5)
    for y,x0,x1 in ((14,40,53),(5,42,54),(-3,46,56)): s.pline(x0,y+b,x1,y+1+b,hx(HN.c[0]))
    s.add('head',c.BL,S((24,36+b),(34,24+b),(52,20+b),(72,24+b),(86,36+b),(90,52+b),(84,68+b),(70,78+b),(50,80+b),(32,76+b),(22,66+b),(19,50+b),t=.98),ball=(52,46+b,44,36),cuts=HC)
    # brows: two curls each
    s.add('br',c.FN,S((62,35+b),(68,26+b),(80,25+b),(88,32+b),(80,33+b),(72,38+b),t=.8),r=4,bias=.1); s.add('br',c.FN,S((42,36+b),(36,27+b),(27,27+b),(21,34+b),(28,35+b),(34,39+b),t=.8),r=4,bias=.1)
    # lion's muzzle, open in a delighted grin
    MO=Ramp('16202e','2c1420','5e1a30','b03a54','ee8894')
    s.add('jaw',c.SI,S((22,64+b),(26,80+b),(38,89+b),(54,90+b),(68,83+b),(76,66+b),(50,60+b),t=.95),r=8,bias=-.02)
    s.paint('jaw',MO,S((25,62+b),(29,76+b),(40,84+b),(54,84+b),(66,77+b),(72,62+b),t=.95),flat=0); s.paint('jaw',MO,S((36,82+b),(40,76+b),(50,74+b),(60,77+b),(59,83+b),(48,87+b),t=.95),flat=2); s.paint('jaw',MO,L((42,79+b),(54,78+b),w=1.7),flat=3)
    s.add('mz2',c.SI,E(60,61+b,17,10.5),ball=(60,60+b,19,13)); s.add('mz1',c.SI,E(34,61+b,15,10),ball=(34,60+b,17,13),line=False)
    s.pline(47,57+b,47,66+b,hx(c.SI.c[0])); 
    for x,y in ((26,60),(30,63),(34,60),(56,62),(61,60),(66,63)): s.px(x,y+b,hx(c.SI.c[0]))
    s.stamp(["...ppppppppp...",".ppppppppppppp.","ppPPPpppppPPPpp","pPPPPPpppPPPPPp",".pPPPpppppPPPp.","...ppppppppp...","......ppp......"],39,47+b,dict(p='e88a94',P='8a3448'))
    for q in (((26,69),(34,70),(31,83)),((61,70),(69,68),(65,82))): s.add('fg',HN,P(*[(x,y+b) for x,y in q]),r=2,flat=3)
    for x in range(37,59,4): s.add('th',HN,P((x,70+b),(x+3.4,70+b),(x+3.4,73.5+b),(x,73.5+b)),r=2,flat=3)
    # great round guardian eyes
    p=pal(c.eye)
    if blink: s.pline(26,43+b,37,43+b,K); s.pline(56,43+b,70,43+b,K); s.pline(26,42+b,37,42+b,K); s.pline(56,42+b,70,42+b,K)
    else:
        s.stamp(["...KKKKKK...",".KKWWWWWWKK.","KWWGGGGGWWWK","KWGGKKKGGWWK","KGGKWWKKGGWK","KGGKWWKKGGWK","KGGKKKKKGgWK","KWGGKKKGgWWK",".KWggggggWK.","..KKWWWWKK..","....KKKK...."],25,35+b,p)
        s.stamp(["....KKKKKKK....","..KKWWWWWWWKK..",".KWWGGGGGGWWWK.","KWWGGKKKKGGWWWK","KWGGKWWKKKGGWWK","KWGGKWWKKKGGWWK","KWGGKKKKKKGgWWK","KWGGKKKKKKGgWWK","KWWGGKKKKGgWWWK",".KWWgggggggWWK.","..KKWWWWWWWKK..","....KKKKKKK...."],56,34+b,p)
    # still thinking about lunch
    for x,y,q in ((71,74,'dff8ff'),(71,75,'8fd8ee'),(71,76,'8fd8ee'),(70,77,'8fd8ee'),(71,77,'dff8ff'),(72,77,'5cb0d2'),(70,78,'8fd8ee'),(71,78,'dff8ff'),(72,78,'5cb0d2'),(70,79,'8fd8ee'),(71,79,'8fd8ee'),(72,79,'5cb0d2'),(71,80,'5cb0d2')): s.px(x,y+b,q)
    # bell on a red cord
    s.add('cd',RC,T([(30,86+b),(44,94),(62,97),(80,91),(90,80+b)],[4.4,4.4,4.4,4.4,4.4]),r=2); s.add('be',GD,E(60,105,9,9),ball=(60,104,11,11)); s.pline(52,106,68,106,hx(GD.c[0])); s.pline(60,108,60,111,hx(GD.c[0])); s.px(59,108,hx(GD.c[0])); s.px(61,108,hx(GD.c[0]))
    if shiny: star(s,124,104)
    return s.out()
def cub(blink=False,by=0,fl=0,tail=0,shiny=False,**k):
    """\uac1c\ud638\uc8fc: teenager with a haircut"""
    c=C(FIRE_S if shiny else FIRE); bk=Ramp('2a1418','381a1c','4e2422','68302a','7e3e34') if not shiny else Ramp('1a1a36','242448','343460','464678','585890')
    s=Spr(142,124,ox=6,oy=14); b=by; t=tail; R=random.Random(5+fl)
    for a,l,w in ((-115,14,7),(-85,20,9),(-55,14,7)): s.add('tf',c.EM,fl1(122+t,30,l+R.random()*3,a,w,.2),r=4,cuts=(.1,.4,.72))
    s.add('tail',c.OR,T([(102,66),(118,68),(126,54),(122+t,34)],[9,10,9.5,7]),r=5)
    for q in ((112,76,114,60),(134,64,118,56),(131,46,114,44)): s.paint('tail',bk,L(q[:2],q[2:],w=3.4))
    s.add('h2',c.OR,T([(92,74),(96,88),(90,99)],[16,10.5,9.5]),r=5,bias=-.3); s.add('hp2',c.CR,E(86,102.5,9.5,4.6),r=3,bias=-.25)
    # strutting far leg, held high
    s.add('f2',c.OR,T([(56,74),(40,76),(32,88)],[15,12.5,11]),r=5,bias=-.1); 
    for q in (((48,69),(48,80)),((38,71),(42,82))): s.paint('f2',bk,T(q,[3.8,1.2]))
    s.add('fp2',c.CR,E(29,92,8.6,6.6,25),r=4,bias=-.05)
    for x,y,l,a,w in ((100,54,15,-48,9),(90,49,19,-52,10),(80,46,22,-55,11)): s.add('sf',c.EM,fl1(x,y,l+R.random()*4,a,w,.3),r=5,cuts=(.12,.42,.74))
    s.add('body',c.OR,S((50,58),(62,48),(80,45),(98,50),(110,62),(110,78),(96,86),(76,84),(60,88),(48,78)),r=17)
    s.add('hq',c.OR,E(100,73,13.5,15),ball=(99,71,17,19)); s.add('h1',c.OR,T([(104,80),(110,91),(105,100)],[16,11,10]),r=5); s.add('hp1',c.CR,E(100,102.8,10.5,5),r=4)
    s.add('sh',c.OR,E(64,72,14,17),ball=(63,70,18,22)); s.add('f1',c.OR,T([(66,80),(67,92),(64,100)],[18,14,12.5]),r=6); s.add('fp1',c.CR,E(59.5,102.6,12,5.6),r=4)
    for x in (55,60): s.pline(x,103,x,107,hx(c.CR.c[0]))
    for q in (((76,45),(80,56),(76,64)),((88,46),(92,58),(88,66)),((112,64),(104,70),(96,72)),((115,74),(106,78),(98,79)),((114,90),(108,91),(102,93)),((79,72),(73,76),(66,77)),((78,82),(71,85),(64,86)),((76,93),(70,95),(64,95)),((84,86),(84,78),(81,72))): s.paint(['body','hq','sh','f1','h1'],bk,T(q,[5.4,4.2,1.2]))
    s.add('bib',c.CR,P((36,58),(38,72),(44,70),(47,82),(53,74),(59,80),(61,68),(66,66),(62,56)),r=7,bias=.1)
    # the haircut
    for x,y,l,a,w in ((64,44,20,-20,12),(62,34,26,-34,14),(56,26,30,-50,15),(48,21,30,-68,15),(41,19,27,-92,13),(35,20,20,-118,10)): s.add('mo',c.EM,fl1(x,y+b,l+R.random()*5,a,w,.34),r=6,cuts=(.12,.42,.74))
    s.add('er',c.OR,S((56,30+b),(61,18+b),(69,17+b),(72,27+b),(66,40+b),t=.85),r=4); s.paint('er',bk,P((66,15+b),(76,20+b),(74,32+b),(69,24+b))); s.paint('er',PK,S((60,30+b),(63,22+b),(67,22+b),(66,34+b)))
    s.add('el',c.OR,S((20,34+b),(16,22+b),(21,14+b),(29,19+b),(34,29+b),t=.85),r=4); s.paint('el',bk,P((12,24+b),(18,12+b),(24,13+b),(19,21+b))); s.paint('el',PK,S((22,31+b),(20,24+b),(23,19+b),(29,28+b)))
    s.add('head',c.OR,S((20,34+b),(29,26+b),(42,24+b),(56,28+b),(65,37+b),(68,46+b),(75,50+b),(68,53+b),(72,60+b),(63,60+b),(54,66+b),(40,69+b),(26,67+b),(17,61+b),(9,60+b),(14,53+b),(8,48+b),(15,43+b),t=.8),ball=(41,46+b,33,26),cuts=HC)
    s.paint('head',c.CR,E(29,60+b,13.5,8.5),E(38,62+b,14,7)); s.paint('head',c.CR,E(23,39+b,4.4,2.4,-16),E(48,38+b,6,2.6,12))
    for y,w in ((29.5,5),(34.5,4.6)): s.paint('head',bk,L((37-w,y+b+.6),(37+w,y+b),w=2.2))
    s.paint('head',bk,L((37,27+b),(37,38+b),w=2.2))
    for q in (((77,50),(60,50)),((74,60),(59,57)),((6,48),(17,48)),((8,60),(18,56))): s.paint('head',bk,T([(q[0][0],q[0][1]+b),(q[1][0],q[1][1]+b)],[4.2,1.2]))
    p=pal(c.eye)
    if blink: s.pline(18,47+b,26,47+b,K); s.pline(42,46+b,53,45+b,K)
    else:
        s.stamp(["KKKKKKKKK.","KKKKKKKKKK",".dGKWKKdK.",".GGKKKGgK.","..gGKGgK..","...KKKK..."],17,43+b,p); s.stamp([".........KKK","...KKKKKKKKK",".KKKKKKKKKKK","KKdGGKWWKGdK",".KGGGKKKKGgK",".KgGGKKKGggK","..KKggGgggK.","....KKKKKK.."],41,40+b,p)
    s.stamp([".ppppp.","PpppppP","..PpP.."],25,53+b,dict(p='e8707a',P='a83a4a'))
    s.stamp(["K................K","KKK............KKK",".KWWKKKKKKKKKKWWK.","..KWWRRRRRRRRWWK..","...KWRrrrrrrRWK...","....KKRrrrRKKK....","......KKKKK......."],20,58+b,RED)
    if shiny: star(s,100,76)
    return s.out()
def wildcat(blink=False,by=0,tail=0,shiny=False,**k):
    """\uc0b4\ucfa1\uc774: all arched back and raised leaves"""
    c=C(GRS_S if shiny else GRS); s=Spr(148,136,ox=8,oy=16); b=by; t=tail; R=random.Random(4)
    s.add('stem',c.LF,T([(108,70),(122,72),(128,56),(124+t,38)],[6,5.4,4.8,4]),r=2); foxtail(s,c.PL,124+t*1.6,20,8.6,19,-6+t*3,n=46)
    s.add('stem2',c.LF,T([(108,72),(116,60),(114,46+t)],[4.6,4,3.4]),r=2); foxtail(s,c.PL,111,32+t,6,13,-16,n=32,seed=9)
    s.add('h2',c.BR,T([(92,70),(88,92),(84,110)],[16,9.4,8]),r=4,bias=-.32); s.add('hp2',c.CR,E(80,114,8.4,4.2),r=3,bias=-.25)
    s.add('f2',c.BR,T([(54,74),(50,94),(52,110)],[13,9,7.6]),r=4,bias=-.3); s.add('fp2',c.CR,E(48,114,8,4.2),r=3,bias=-.25)
    # leaves standing on end all along the back
    def leaf(x,y,ln,ang,w,bi=0):
        a=math.radians(ang); ux,uy=math.cos(a),math.sin(a); nx,ny=-uy,ux; q=lambda u,v:(x+ux*ln*u+nx*w*v,y+uy*ln*u+ny*w*v)
        s.add('lf',c.LF,S(q(-.1,0),q(.3,-.52),q(.65,-.40),q(1,0),q(.65,.40),q(.3,.52),t=.8),r=4,bias=bi); A,B_=q(.1,0),q(.84,0); s.pline(round(A[0]),round(A[1]),round(B_[0]),round(B_[1]),hx(c.LF.c[0]))
    for x,y,l,a in ((48,56,24,-118),(56,46,27,-108),(65,38,30,-98),(75,34,31,-86),(85,36,30,-74),(94,42,27,-62),(102,52,24,-48),(107,62,20,-34)): leaf(x,y,l,a,11)
    s.add('body',c.BR,S((40,66),(48,52),(60,40),(74,33),(90,36),(104,48),(112,64),(110,78),(98,82),(88,72),(76,64),(64,70),(54,82),(42,80)),r=13)
    s.add('hq',c.BR,E(101,70,12,15),ball=(100,68,16,20)); s.add('h1',c.BR,T([(104,80),(110,96),(104,111)],[15,9.4,8]),r=4); s.add('hp1',c.CR,E(100,114.2,9.4,4.4),r=3)
    s.add('f1',c.BR,T([(48,74),(42,94),(38,110)],[16,10,8.4]),r=5); s.add('fp1',c.CR,E(33.5,114,9.4,4.6),r=3)
    for x,y,r_ in ((58,50,-50),(68,44,-30),(79,41,0),(90,46,30),(99,56,50),(106,66,70),(64,58,-40),(75,52,-10),(86,56,30),(95,66,40),(103,76,60),(52,62,-60),(94,78,30),(56,70,-50),(84,64,40)): s.paint(['body','hq'],c.SP,E(x,y,3.3,1.9,r_))
    for q in ((104,90,116,92),(104,98,114,100),(36,86,50,89),(34,95,48,98),(34,102,46,104)): s.paint(['f1','h1'],c.SP,L(q[:2],q[2:],w=2.2))
    for x in (29,33,96,100): s.pline(x,114,x,117,hx(c.CR.c[0]))
    for x in (25,29,33): s.add('cl',c.CR,P((x-3,116),(x+1,116.5),(x-3,120)),r=1,flat=3)
    s.add('ruff',c.CR,P((26,64+b),(24,80+b),(31,77+b),(34,90+b),(41,79+b),(48,86+b),(50,74+b),(56,70+b),(48,58+b)),r=8,bias=.05)
    s.add('er',c.LF,S((44,44+b),(50,28+b),(62,16+b),(78,10+b),(74,26+b),(64,40+b),(54,50+b),t=.7),r=5)
    s.add('el',c.LF,S((14,46+b),(6,34+b),(2,16+b),(15,22+b),(26,32+b),(30,42+b),t=.7),r=5)
    for q in ((50,43,74,14),(58,34,57,24),(65,26,64,17),(60,32,69,30),(23,39,5,20),(17,32,9,32),(13,28,14,23)): s.pline(q[0],q[1]+b,q[2],q[3]+b,hx(c.LF.c[0]))
    s.add('head',c.BR,S((14,44+b),(22,38+b),(34,37+b),(46,42+b),(54,51+b),(63,54+b),(56,58+b),(62,65+b),(52,66+b),(45,72+b),(30,76+b),(16,73+b),(8,66+b),(0,67+b),(5,60+b),(-2,55+b),(7,51+b),t=.75),ball=(30,55+b,31,23),cuts=HC)
    s.paint('head',c.CR,E(20,69+b,12,8),E(30,70+b,13,6.5)); s.paint('head',c.CR,P((21,35+b),(24.5,35+b),(24.5,50+b),(22.5,51+b)),P((35,35+b),(38.5,36+b),(33,50+b),(31,50+b)),T([(62,54+b),(46,57+b)],[3.4,1.4]))
    s.paint('head',c.SP,P((26,35+b),(33.5,35+b),(29.5,48+b),(27.5,48+b)),P((16.5,38+b),(19.5,36+b),(20,50+b),(18.5,50+b)),P((40.5,36+b),(44.5,39+b),(37.5,51+b),(35,50+b)),T([(62,64+b),(47,61+b)],[4.4,1.4]),E(49,48+b,2.4,1.8),T([(-1,66+b),(9,62+b)],[3.6,1.2]))
    p=pal(c.eye)
    if blink: s.pline(10,57+b,19,59+b,K); s.pline(32,59+b,44,55+b,K)
    else:
        s.stamp(["KKK.......","KKKKKKK...","KKKKKKKKK.",".GGKKGKKK.",".gGKKGgKK.","..ggGggK..","...KKKK..."],9,51+b,p); s.stamp(["..........KKK",".......KKKKKK","...KKKKKKKKKK",".KKKKKKKGGgK.",".KKGGKKGGGgK.","..KgGKKGGgK..","...KKgggKK...",".....KKK....."],32,49+b,p)
    s.stamp(["ppppp","PpppP"],17,61+b,dict(p='d98676',P='8f4a44'))
    s.stamp(["K...........K","KK.........KK",".KWRRRRRRRWK.",".KWWRrrrRWWK.","..KRrrrrrRK..","..KWrrrrrWK..","...KKKKKKK..."],14,64+b,dict(RED,K='3a2a1a'))
    if shiny: star(s,100,68)
    return s.out()
def seal(blink=False,by=0,tail=0,shiny=False,bub=0,**k):
    """\ubb3c\ubc94: a seal, somehow, with lunch on its nose"""
    c=C(WTR_S if shiny else WTR); WA=Ramp('2c6a8c','6ab8dc','a8e0f0','dcf6fa','ffffff')
    s=Spr(140,132,ox=8,oy=24); b=by; t=tail
    s.add('fk',c.FN,S((100,92),(112,80+t),(116,64+t),(124,74+t),(128,84+t),(132,94),(122,102),(108,102),t=.75),r=5)
    for q in ((108,94,117,72),(112,96,125,84)): s.pline(q[0],q[1],q[2],q[3]+t,hx(c.FN.c[0]))
    s.add('fl2',c.SI,S((68,82),(80,90),(86,102),(74,106),(62,98),t=.9),r=5,bias=-.2)
    # one big slope of blubber, chest to tail
    s.add('body',c.BL,S((26,52+b),(22,70),(24,90),(34,103),(60,106),(90,106),(110,102),(114,92),(98,80),(82,66),(70,48+b),(56,34+b),(38,34+b)),ball=(56,74,58,50),cuts=HC)
    s.paint('body',c.SI,S((14,62+b),(30,56+b),(42,66),(50,82),(68,98),(100,102),(100,112),(20,112)))
    for x,y,r in ((70,60,3.6),(80,72,4.2),(92,82,3.8),(66,74,3),(78,86,3.4),(100,92,3),(62,50,2.8),(86,94,2.6),(58,62,2.2),(72,68,1.8),(104,88,1.6)): s.paint('body',c.ST,E(x,y,r,r*.8)); s.paint('body',c.BL,E(x,y,r*.42,r*.34),shift=0)
    s.add('df',c.FN,S((80,66),(90,52),(100,52),(96,64),(100,76),t=.7),r=4); s.pline(86,66,95,55,hx(c.FN.c[0]))
    # flippers like little arms
    s.add('fl1',c.BL,S((54,76),(66,84),(74,98),(66,106),(54,104),(46,92),t=.9),r=6); s.paint('fl1',c.FN,S((56,92),(74,92),(78,112),(48,112)))
    for x in (58,63,68): s.pline(x,99,x+1,105,hx(c.FN.c[0]))
    s.add('er',c.BL,S((52,24+b),(57,12+b),(66,10+b),(68,24+b),(62,34+b),t=.8),r=4); s.paint('er',c.FN,S((56,24+b),(59,16+b),(64,14+b),(64,26+b),t=.8),shift=1)
    s.add('el',c.BL,S((20,34+b),(12,24+b),(13,14+b),(24,17+b),(32,26+b),t=.8),r=4); s.paint('el',c.FN,S((20,30+b),(16,23+b),(17,18+b),(24,21+b),(28,27+b),t=.8),shift=1)
    s.add('head',c.BL,S((18,32+b),(30,23+b),(46,22+b),(60,30+b),(67,43+b),(64,57+b),(50,66+b),(32,66+b),(18,59+b),(12,46+b),t=1.0),ball=(38,42+b,33,26),cuts=HC)
    s.paint('head',c.SI,E(26,55+b,13,9.5),E(37,57+b,16,8.5))
    def wave(x,y0,y1,w=2.6,a=1.3): return L(*[(x+a*math.sin(i*1.6),y0+(y1-y0)*i/6) for i in range(7)],w=w)
    s.paint('head',c.ST,wave(33,21+b,32+b),wave(40,21+b,33+b),wave(47,22+b,32+b),L((69,42+b),(60,43+b),w=2.6),L((68,50+b),(60,49+b),w=2.6))
    # happy closed eyes, always
    for x0,x1,y in ((15,22,43),(37,46,43)):
        m=(x0+x1)//2; s.pline(x0,y+b,m-1,y-2+b,K); s.pline(m,y-2+b,x1,y+b,K); s.pline(x0,y+1+b,m-1,y-1+b,K); s.pline(m,y-1+b,x1,y+1+b,K)
    s.stamp([".PPPPP.","PPwPPPP","PPPPPPP",".PPPPP."],21,46+b,dict(P='1d2f44',w='8fb0c4'))
    s.stamp(["K...K...K","KKKK.KKKK"],20,52+b,dict(K='2c4660')); 
    if (not blink): s.stamp(["KRRRK",".KrK."],22,54+b,RED)
    for q in ((17,51,4,47),(17,54,3,55),(18,57,6,62),(37,51,50,48),(37,54,51,55),(36,57,48,61)): s.pline(q[0],q[1]+b,q[2],q[3]+b,hx(c.SI.line) if 0 else '7fa0b4' if not shiny else 'b09a70')
    for x in (13,14,15,48,49,50): s.px(x,49+b,'f0a0a8' if not shiny else 'f0a878')
    # ball of water with a fish going round in it
    g=bub; s.add('ball',WA,E(24,26+b-g,15,15),ball=(24,26+b-g,18,18),cuts=(.02,.34,.80,.95)) if False else None
    s.add('ball',WA,E(22,8-g,16,16),ball=(22,8-g,19,19),cuts=(.02,.34,.80)); 
    s.add('fish',FIRE['EM'] if not shiny else c.BL,S((14,8-g),(20,4-g),(27,7-g),(32,4-g),(32,13-g),(27,10-g),(20,13-g),t=.8),r=3,line=False,cuts=(.15,.5,.8)); s.px(18,8-g,K)
    s.pline(13,1-g,16,-2-g,'ffffff'); s.pline(12,2-g,12,4-g,'ffffff'); s.pline(14,1-g,16,-1-g,'ffffff')
    if shiny: star(s,88,74)
    return s.out()
