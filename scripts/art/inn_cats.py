"""The innkeepers. DRAFT: markings are guesses until Rob sends photos of Aloy and Theo."""
from starters import *
def aloy(blink=False,by=0,**k):
    """\uc5d0\uc77c\ub85c\uc774: dilute calico, in charge"""
    WH=Ramp('54506a','bdb8cc','e2deea','f7f5fa','ffffff'); GY=Ramp('3c3e54','6c7088','8e93aa','b2b7ca','d2d6e4'); PE=Ramp('7a5444','d0a488','ecc8aa','fae2cc','fff4e6'); AP=Ramp('3a2030','8e2c48','c2445e','e2707e','f7a6a6')
    s=Spr(112,98,ox=6,oy=3); b=by
    s.add('tail',GY,T([(66,84),(80,86),(92,87),(102,85)],[7,7.5,7,5]),r=4); s.paint('tail',PE,E(88,87,5,6))
    s.add('body',WH,S((38,56),(32,64),(32,78),(36,88),(62,89),(75,85),(74,73),(66,62),(54,54)),r=11)
    s.add('haunch',WH,E(62,78.5,13,10.5),ball=(62,78,15,13)); s.paint(['body','haunch'],GY,E(68,68,11,9),E(72,80,5,6)); s.paint(['body','haunch'],PE,E(57,82,8,6),E(58,61,5,4))
    s.add('foot',WH,S((53,86),(59,83.5),(67,85),(68,89),(53,90)),r=4)
    s.add('legR',WH,T([(50,68),(50,78),(49.5,86)],[11,10,9.5]),r=5); s.paint('legR',PE,E(52,70,8,7)); s.add('pawR',WH,E(49,87.3,6.5,4),r=4)
    s.add('legL',WH,T([(38,68),(31,76),(25,81)],[11,9.5,8.5]),r=5)
    WD=Ramp('3a2016','7a4a26','a87238','cf9c58','ecc88a')
    s.add('ladle',WD,T([(19,90),(18,74),(17,60)],[3.4,3.2,3.2]),r=2); s.add('bowl',WD,E(16,56,8.5,6.5),r=4); s.paint('bowl',WD,E(15.5,54.5,5.5,3.2),flat=0)
    s.add('pawL',WH,E(22,82,6,4.4,-20),r=4)
    s.add('kr',AP,S((28,59),(58,58),(57,65),(48,69),(42,76),(36,70),(29,66),t=.6),r=6); s.paint('kr',WH,E(35,65,1.4,1.4),E(42,67,1.4,1.4),E(49,64,1.4,1.4),E(42,72,1.2,1.2),flat=2)
    s.add('earR',GY,S((50,24+b),(56,12+b),(66,4+b),(70,16+b),(68,32+b),t=.7),r=6); s.paint('earR',PK,S((57,22+b),(60,14+b),(65,10+b),(66,18+b),(65,28+b),t=.7))
    s.add('earL',PE,S((18,30+b),(15,16+b),(17,4+b),(27,10+b),(36,22+b),t=.7),r=6); s.paint('earL',PK,S((20,26+b),(18,16+b),(19,10+b),(25,15+b),(30,23+b),t=.7))
    s.add('head',WH,S((20,26+b),(30,19+b),(42,17+b),(56,20+b),(66,28+b),(70,38+b),(74,42+b),(69,46+b),(72,52+b),(65,53+b),(58,58+b),(44,61+b),(28,60+b),(19,55+b),(12,55+b),(15,48+b),(10,44+b),(14,40+b),(15,33+b),t=.8),ball=(42,39+b,34,26),cuts=(.10,.40,.80,.955))
    s.paint('head',GY,S((38,14+b),(60,14+b),(78,30+b),(76,46+b),(62,48+b),(50,44+b),(42,34+b),(40,24+b))); s.paint('head',PE,S((8,24+b),(26,16+b),(36,18+b),(33,30+b),(26,38+b),(16,46+b),(8,42+b)))
    pal=dict(K=K,W=W,G='c8b83a',g='f0e67a',d='8a7a22')
    if blink: s.pline(18,43+b,25,43+b,K); s.pline(42,43+b,51,43+b,K)
    else:
        s.stamp(["KK.........","KKKKK......",".KKKKKKKKK.",".dKKKKKKdK.",".GGKWWKGgK.",".GGKWKKGgK.",".GGKKKKggK.","..ggKKggK..","...KKKKK..."],16,36+b,pal); s.stamp([".........KKK.",".....KKKKKKK.","..KKKKKKKKKK.",".KddKKKKKddK.",".KdGGKWWKGgK.",".KGGGKWKKGgK.",".KGGGKKKKggK.","..KggGKKggK..","...KKKKKKK..."],40,36+b,pal)
    s.stamp(["ppp","PpP",".P."],31,47+b,dict(p='f08c94',P='b8505f')); s.stamp(["....K....",".KKKKKKK.","K.......K"],28,50+b,dict(K='54506a'))
    return s.out()
def theo(blink=False,by=0,peek=0,**k):
    """\ud0dc\uc624: big, white with black spots, behind the jar"""
    WH=Ramp('54506a','bdb8cc','e2deea','f7f5fa','ffffff'); BK=Ramp('16141e','26242e','3a3844','545260','6e6c7c'); JR=Ramp('2a1812','5a3420','824e2c','aa7040','d8a066')
    s=Spr(120,104,ox=4,oy=2); b=by
    s.add('tail',BK,T([(92,90),(104,84),(108,70),(102,58)],[9,11,12,9]),r=5)
    s.add('body',WH,S((50,52),(44,72),(50,97),(92,97),(102,88),(100,70),(88,56),(70,50)),r=14); s.paint('body',BK,E(92,66,11,10),E(76,88,9,7),E(74,58,6,5))
    s.add('foot',WH,E(88,95.5,10,4.6),r=4)
    s.add('earR',BK,S((74,24+b),(84,16+b),(98,17+b),(94,28+b),(88,38+b),t=.7),r=5); s.paint('earR',PK,S((80,26+b),(86,20+b),(94,20+b),(88,31+b),t=.7))
    s.add('earL',BK,S((38,32+b),(28,22+b),(24,14+b),(38,14+b),(50,21+b),t=.7),r=5); s.paint('earL',PK,S((38,28+b),(32,21+b),(30,17+b),(38,18+b),(45,23+b),t=.7))
    s.add('head',WH,S((40,28+b),(50,20+b),(64,17+b),(78,20+b),(88,29+b),(93,41+b),(97,47+b),(91,49+b),(90,57+b),(78,62+b),(62,64+b),(46,61+b),(36,52+b),(33,42+b),t=.85),ball=(63,40+b,34,26),cuts=(.10,.40,.80,.955))
    s.paint('head',BK,S((70,12+b),(90,18+b),(98,36+b),(86,42+b),(74,34+b),(68,24+b)),S((30,20+b),(50,14+b),(54,22+b),(46,31+b),(34,36+b)),E(58,57+b,3.2,2.4))
    pal=dict(K=K,W=W,G='9ed08a',g='d8f4c0')
    if blink: s.pline(42,44+b,49,44+b,K); s.pline(66,44+b,75,44+b,K)
    else:
        s.stamp(["...KKKK...",".KKGGGGKK.","KGGGGGGGgK","KGGKKKGGgK","KGGKWKGGgK","KGGKKKGGgK","KgGGGGGggK",".KKggggKK.","...KKKK..."],40,39+b,pal); s.stamp(["....KKKK....","..KKGGGGKK..",".KGGGGGGGgK.","KGGGKKKGGGgK","KGGGKWKGGGgK","KGGGKKKGGGgK",".KgGGGGGggK.","..KKggggKK..","....KKKK...."],64,39+b,pal)
    s.stamp(["ppp","PpP",".P."],55,50+b,dict(p='f08c94',P='b8505f')); s.stamp(["...K...",".K.K.K.","K.K.K.K"],53,53+b,dict(K='54506a'))
    s.stamp(["8","8","."],35,32+b,{'8':'8fd8ee'}); 
    # onggi jar
    s.add('jar',JR,S((8,62),(3,76),(9,96),(18,100),(44,100),(53,96),(59,76),(54,62),(44,57),(18,57),t=.9),ball=(31,76,34,28),cuts=(.10,.38,.78,.93))
    s.add('rim',JR,S((14,54),(48,54),(50,58),(46,61),(16,61),(12,58),t=.6),r=4); s.paint('jar',JR,L((4,74),(20,78),(42,78),(58,74),w=1.4),shift=-1); s.paint('jar',JR,L((6,85),(20,89),(42,89),(56,85),w=1.4),shift=-1)
    s.add('pw',WH,E(44,56,6.5,4.6),r=3); s.add('pw2',WH,E(20,55.5,6,4.4),r=3)
    return s.out()
