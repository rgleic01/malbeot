"""The innkeepers, drawn from photos of the real Aloy and Theo (December 2026).
에일로이: small, round, dilute calico (grey, peach and white), olive eyes, brick-pink nose. She does not get up.
태오: long, lanky, long-haired and white, with a dark cap split by a white blaze, a dark rump and a dark tail. Very polite."""
from starters import *
WHT=Ramp('6e5f5c','cfc3ba','eae1d7','faf6ef','ffffff')
def tuft(s,ramp,pts,c=1):
    for x0,y0,x1,y1 in pts: s.pline(round(x0),round(y0),round(x1),round(y1),hx(ramp.c[c]))
def aloy(blink=False,by=0,tail=0,talk=False,**k):
    GY=Ramp('3a3234','5f5654','847a77','a69c97','c9c0b9'); PE=Ramp('7a4a34','c48e68','deae88','f1cca8','fbe6d0'); NO=Ramp('5a2a22','a85a48','c87864','e09a84')
    SK=Ramp('5a1f1a','a8361f','d9572a','f08a44','ffbd78'); CE=Ramp('1e4a44','3f8a7c','6db5a0','a6dcc6','d8f4e6'); GD=Ramp('6a3a10','c48a24','f0c04a','ffe89a')
    s=Spr(150,118,ox=6,oy=8); b=by
    # the silk bolster she leans on, and a mat
    s.add('mat',CE,S((4,96),(20,91),(112,91),(134,95),(134,101),(112,103),(20,103),(4,101),t=.5),r=4,cuts=(.25,.55,.9)); s.paint('mat',SK,L((10,98),(128,98),w=1.4),flat=2)
    s.add('bol',SK,S((104,30),(118,24),(132,32),(136,60),(132,88),(116,95),(100,90),(96,60),t=.9),ball=(114,56,26,40)); s.paint('bol',CE,E(119,59,9,17),shift=1); s.paint('bol',GD,E(119,59,4,8),flat=2); s.paint('bol',SK,E(119,59,2,5),flat=1)
    # tail, lying where it likes
    s.add('tl',GY,T([(34,88),(18,90),(8,84+tail*.5),(5,75-tail)],[9,9,8.5,6]),r=5); s.paint('tl',PE,L((20,82),(17,97),w=4),L((9,76),(1,80),w=4))
    # far leg
    s.add('lg2',PE,T([(54,78),(38,78),(25,77)],[17,14,11]),r=7); s.paint('lg2',GY,E(44,72,7,7)); s.add('ft2',WHT,E(21,75,7.4,8.4,-12),r=5)
    # round body, slumped
    s.add('body',WHT,S((82,42),(98,46),(106,60),(105,80),(92,93),(66,96),(46,92),(38,80),(42,66),(56,55),(70,48)),ball=(72,68,38,30),cuts=(.06,.34,.74,.94))
    s.paint('body',GY,S((96,50),(110,58),(110,84),(98,92),(95,76),(99,64)),E(48,84,8,8)); s.paint('body',PE,E(99,82,7,9),E(56,92,10,5),E(42,74,5,6))
    s.pline(58,74,66,77,hx(WHT.c[0])); s.pline(66,77,76,77,hx(WHT.c[0])); s.pline(62,84,72,86,hx(WHT.c[0]))
    # near leg and foot, toes up
    s.add('lg1',WHT,T([(66,90),(48,90),(34,89)],[18,15,12]),r=7); s.paint('lg1',GY,E(56,86,7,6)); s.paint('lg1',PE,E(42,94,8,4))
    s.add('ft1',WHT,E(29,87,8,9.4,-10),r=5); s.add('pd',PK,E(27,89,3.4,3.2),r=3,line=False,flat=2)
    for x,y in ((22,83),(25,80),(30,80)): s.px(x,y,hx(PK.c[1])); s.px(x+1,y,hx(PK.c[1]))
    # arm hanging down
    s.add('a2',WHT,T([(100,52),(106,66),(103,80),(100,88)],[13,12,11,9]),r=6); s.paint('a2',GY,S((94,64),(114,62),(112,80),(96,79),t=.6)); s.add('p2',WHT,E(99,90,7,5),r=4); s.pline(96,91,96,94,hx(WHT.line)); s.pline(100,91,100,94,hx(WHT.line))
    # head: grey cap and cheeks, a peach blaze, a white muzzle
    s.add('er',PE,P((94,18+b),(104,-4+b),(110,2+b),(111,26+b)),r=5); s.paint('er',PK,P((98,17+b),(104,3+b),(107,8+b),(107,23+b)),shift=0)
    s.add('el',PE,P((62,24+b),(58,2+b),(63,-3+b),(80,14+b)),r=5); s.paint('el',PK,P((65,20+b),(62,5+b),(65,3+b),(75,14+b)),shift=0)
    s.add('head',WHT,S((60,24+b),(70,14+b),(86,11+b),(101,14+b),(112,26+b),(114,38+b),(107,49+b),(92,55+b),(76,54+b),(63,48+b),(57,36+b),t=.95),ball=(85,33+b,30,23),cuts=(.06,.36,.78,.95))
    s.paint('head',GY,S((58,22+b),(72,9+b),(100,8+b),(114,24+b),(108,24+b),(97,23+b),(85,20+b),(72,23+b),(62,32+b),t=.7),S((52,32+b),(64,30+b),(67,38+b),(65,46+b),(58,50+b)),S((102,30+b),(118,26+b),(118,48+b),(107,50+b),(100,42+b)))
    s.paint('head',PE,S((74,14+b),(80,20+b),(82,32+b),(80,41+b),(74,42+b),(71,34+b),(70,22+b),t=.7),S((95,22+b),(103,20+b),(107,28+b),(100,30+b),t=.7),E(86,44+b,5,3))
    for x in (77,82,88,93): s.pline(x,12+b,x-1,17+b,hx(GY.c[0]))
    eye=dict(K=K,W=W,G='a9ad4c',g='dfe28e',d='6c7026',w='faf6ef')
    if blink: s.pline(61,35+b,69,36+b,K); s.pline(83,36+b,94,35+b,K); s.pline(62,36+b,68,37+b,K); s.pline(84,37+b,93,36+b,K)
    else:
        # heavy lids: one eyebrow of an animal who has been kept waiting
        s.stamp(["KKK.......","KKKKKKK...",".KKKKKKKKK",".KddKKddK.",".KGGKKGGK.",".KGGKKGgK.","..KgKKgK..","...KKKK..."],60,30+b,eye); s.stamp([".........KKK",".....KKKKKKK","..KKKKKKKKK.",".KdddKKdddK.",".KGGGKKGGGK.",".KGGGKKGWgK.","..KGgKKggK..","...KKKKKK..."],83,30+b,eye)
    s.stamp(["nNNNn",".NNN.","..D.."],72,42+b,dict(N=hx(NO.c[1]),n=hx(NO.c[2]),D=hx(NO.line)))
    if talk: s.stamp(["K.......K",".KKKKKKK.",".KRRRRRK.","..KrrrK..","...KKK..."],70,46+b,dict(K='4a1a18',R='8e2f3c',r='f08a86'))
    else: s.stamp(["....K....",".KKK.KK..","K......KK"],70,46+b,dict(K='4a2a24'))
    for x0,y0,x1,y1 in ((66,45,55,43),(66,47,56,49),(92,46,106,44),(92,48,105,50)): s.pline(x0,y0+b,x1,y1+b,'ffffff')
    # the purse she keeps the soup money in
    s.pline(72,53+b,78,58,hx(SK.line)); s.pline(92,54+b,84,58,hx(SK.line)); s.add('pu',SK,S((77,59),(85,59),(89,67),(85,73),(77,73),(73,67),t=.8),r=4); s.paint('pu',GD,E(81,67,2.6,2.6),flat=2); s.add('pk',GD,E(81,58.5,4,1.8),r=2)
    # paw on her hip
    s.add('a1',WHT,T([(74,58),(60,56),(47,62),(52,71)],[12,11.5,10.5,9]),r=6); s.paint('a1',PE,S((56,47),(68,48),(66,66),(56,64),t=.6)); s.paint('a1',GY,L((55,47),(53,66),w=3.4)); s.add('p1',WHT,E(54,72.5,7,5,18),r=4); s.pline(52,74,51,77,hx(WHT.line)); s.pline(56,75,55,78,hx(WHT.line))
    return s.out()
def _theo_head(s,cx,cy,blink,look=0,low=False):
    WH=Ramp('6e6064','cdc4c6','e9e2df','faf7f2','ffffff'); BK=Ramp('17110f','2c221d','463529','6b533c','977a56'); X,Y=cx,cy
    # ears held out sideways, apologising
    s.add('er',BK,P((X+13,Y-15),(X+38,Y-25),(X+40,Y-20),(X+27,Y-1)),r=5); s.paint('er',WH,P((X+27,Y-23),(X+42,Y-28),(X+42,Y-16),(X+32,Y-12))); s.paint('er',PK,P((X+20,Y-12),(X+33,Y-19),(X+26,Y-5)))
    s.add('el',BK,P((X-14,Y-15),(X-36,Y-28),(X-38,Y-23),(X-27,Y-2)),r=5); s.paint('el',PK,P((X-20,Y-13),(X-32,Y-22),(X-26,Y-6)))
    s.add('ck',WH,P(*ring(X,Y+3,25,32,30,15,165,.14,5,.5,.80)),r=8,line=False)
    s.add('head',WH,S((X-24,Y-10),(X-12,Y-19),(X+2,Y-21),(X+16,Y-18),(X+26,Y-9),(X+29,Y+4),(X+22,Y+15),(X+8,Y+23),(X-6,Y+23),(X-20,Y+15),(X-27,Y+4),t=.95),ball=(X,Y,32,25),cuts=(.04,.30,.70,.94),line=False)
    s.paint(['head','ck'],BK,S((X-34,Y-12),(X-16,Y-24),(X-6,Y-22),(X-7,Y-12),(X-13,Y-4),(X-22,Y+1),(X-33,Y+5),t=.7),S((X+34,Y-10),(X+17,Y-23),(X+9,Y-21),(X+12,Y-11),(X+19,Y-4),(X+27,Y-3),t=.7))
    tuft(s,BK,((X-7,Y-14,X-8,Y-10),(X-24,Y+2,X-25,Y+5),(X+12,Y-11,X+13,Y-8),(X+20,Y-4,X+21,Y-2)),1); tuft(s,BK,((X-22,Y-14,X-18,Y-17),(X-25,Y-7,X-20,Y-10),(X+18,Y-17,X+22,Y-13)),3)
    e=dict(K=K,W=W,G='9aa57c',g='cbd3ac',d='5c6448')
    l=look
    if blink: s.pline(X-17,Y+3,X-8,Y+4,K); s.pline(X+6,Y+4,X+16,Y+3,K); s.pline(X-16,Y+4,X-9,Y+5,K); s.pline(X+7,Y+5,X+15,Y+4,K)
    else:
        def eye(x,y,w):
            rows=['.'+'K'*(w-2)+'.']+['K'+'d'*(w-2)+'K']+['K'+'G'*(w-2)+'K']*2+['K'+'g'*(w-2)+'K']+['.'+'K'*(w-2)+'.']
            s.stamp(rows,x,y,e); m=x+w//2-1+l*2
            for yy in range(1,5): s.px(m-1,y+yy,K) if yy in (2,3) else None; s.px(m,y+yy,K); s.px(m+1,y+yy,K)
            s.px(m,y+2,W)
        eye(X-18,Y+0,11); eye(X+6,Y+0,12)
        s.pline(X-18,Y-4,X-11,Y-6,hx(WH.c[0])); s.pline(X+17,Y-4,X+10,Y-6,hx(WH.c[0]))
    if not low:
        s.paint('head',PK,S((X-2,Y+7),(X+1,Y+7),(X+3,Y+11),(X-4,Y+11),t=.6),flat=3); s.stamp(["pPPPp",".PPP.","..D.."],X-3,Y+11,dict(P='d9808a',p='f0a8a8',D='7a3a40')); s.stamp(["...K...",".KK.KK."],X-4,Y+14,dict(K='6e5054'))
        for x0,y0,x1,y1 in ((-12,12,-30,10),(-12,14,-29,17),(12,12,31,10),(12,14,30,17)): s.pline(X+x0,Y+y0,X+x1,Y+y1,'ffffff')
    return WH,BK
def theo(blink=False,by=0,tail=0,look=0,**k):
    WH=Ramp('6e6064','cdc4c6','e9e2df','faf7f2','ffffff'); BK=Ramp('17110f','2c221d','463529','6b533c','977a56')
    s=Spr(120,142,ox=6,oy=6); b=by
    # long body, sitting up very straight
    s.add('hn',WH,S((62,92),(80,88),(92,100),(96,116),(88,128),(62,129),t=.9),r=11); s.paint('hn',BK,S((76,82),(98,92),(102,112),(92,116),(84,102),t=.8))
    s.add('body',WH,S((38,52),(66,50),(76,68),(82,92),(80,116),(66,127),(40,127),(32,112),(32,84),(33,66)),r=13,cuts=(.14,.40,.78,.95)); s.paint('body',BK,S((70,56),(80,70),(86,88),(80,92),(74,78),(68,66),t=.8))
    s.add('ruff',WH,P(*ring(52,62,18,27,22,-10,190,.18,9,.5,.95),(34,52),(70,52)),r=9,line=False,cuts=(.10,.34,.72,.94))
    tuft(s,WH,((44,76,42,84),(52,80,51,89),(60,77,61,85),(38,70,35,77),(66,72,68,79)),0)
    # two long, careful front legs
    s.add('l2',WH,T([(60,88),(60,106),(59,124)],[13,11,10]),r=5); s.add('l1',WH,T([(44,88),(45,106),(45,124)],[13,11,10]),r=5)
    s.add('p2',WH,E(59,127,8,4.6),r=4); s.add('p1',WH,E(44,127,8,4.6),r=4)
    for x in (41,45,56,60): s.pline(x,127,x,130,hx(WH.line))
    # tail wrapped round his feet, so as not to be in anyone's way
    s.add('tl',BK,T([(92,118),(88,131),(68,133),(44,133),(26,130),(17,122-tail)],[11,13,13,12.5,11,7]),r=6); tuft(s,BK,((30,125,26,122),(46,127,42,124),(62,127,58,124),(78,126,75,123),(84,133,88,137)),2)
    _theo_head(s,52,34+b,blink,look)
    return s.out()
def chest(s,top):
    WD=Ramp('2a1510','5c301c','854a28','ad6c3a','d99a5a'); BR=Ramp('5a3a10','a87820','d8a83c','f8dc84')
    s.add('bx',WD,P((10,top+12),(104,top+12),(104,top+56),(10,top+56)),r=6,cuts=(.05,.4,.97)); s.add('lid',WD,P((4,top+4),(8,top),(106,top),(110,top+4),(110,top+13),(4,top+13)),r=4,cuts=(.05,.3,.85),bias=.1)
    for x in (12,96): s.add('ft',WD,P((x,top+56),(x+8,top+56),(x+7,top+66),(x+1,top+66)),r=3)
    s.paint('bx',WD,L((41,top+13),(41,top+56),w=1.4,cap=False),L((73,top+13),(73,top+56),w=1.4,cap=False),flat=0)
    for x,y,l in ((18,20,14),(22,34,12),(50,24,16),(48,42,14),(80,30,16),(82,46,12)): s.pline(x,top+y,x+l,top+y+1,hx(WD.c[1]))
    s.add('lk',BR,E(57,top+16,6,6),r=3); s.pline(57,top+15,57,top+19,hx(BR.line)); s.add('lk2',BR,P((54,top+22),(60,top+22),(60,top+30),(54,top+30)),r=2)
def theo_hide(blink=False,look=0,up=0,**k):
    """behind the rice chest (뒤주), which is not nearly big enough. up: 0 ears and eyes, 1 a little braver, -1 ear tips only"""
    s=Spr(126,126,ox=6,oy=6); y={-1:57,0:38,1:33}[up]
    BK=Ramp('17110f','2c221d','463529','6b533c','977a56')
    s.add('tl',BK,T([(100,112),(112,104),(114,92),(108,82-look)],[9,11,10,6]),r=5)
    _theo_head(s,56,y,blink,look,low=True); chest(s,48)
    if up>=0:
        WH=Ramp('6e6064','cdc4c6','e9e2df','faf7f2','ffffff')
        for x in (30,82): s.add('pw',WH,E(x,49,7,4.6),r=4); s.pline(x-2,49,x-2,52,hx(WH.line)); s.pline(x+2,49,x+2,52,hx(WH.line))
    return s.out()
