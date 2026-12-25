"""Battle backdrop: autumn dusk in a Gangwon pine forest, 428x240, in four layers for parallax."""
from sprite_kit import *
import random, os
WW,HH=428,240; HZ=140   # horizon
B4=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.0
def noise1(n,seed,oct=5,base=40):
    r=np.random.default_rng(seed); o=np.zeros(n); a=1;t=0
    for k in range(oct):
        m=max(2,int(n/base*2**k)+3); p=r.random(m); x=np.linspace(0,m-1.001,n); i=x.astype(int); f=x-i; f=f*f*(3-2*f); o+=a*(p[i]*(1-f)+p[i+1]*f); t+=a; a*=.5
    return o/t
def dith(v,cols):
    """v 0..1 -> palette with ordered dither"""
    h,w=v.shape; n=len(cols)-1; q=v*n; i=np.floor(q).astype(int); f=q-i; th=np.tile(B4,(h//4+1,w//4+1))[:h,:w]
    i=np.clip(i+(f>th),0,n); return np.array([hexc(c) for c in cols],np.uint8)[i]
def sprite_onto(im,sp,x,y):
    a=np.array(sp); h,w=a.shape[:2]; X0,Y0=max(0,x),max(0,y); X1,Y1=min(im.shape[1],x+w),min(im.shape[0],y+h); s=a[Y0-y:Y1-y,X0-x:X1-x]; m=s[...,3]>0; im[Y0:Y1,X0:X1][m]=s[...,:3][m]
def pine(seed,h,flip=False,dark=0):
    R=random.Random(seed); s=Spr(120,150)
    TR=Ramp('2a1820','4a2a2a','74402e','a05c38') if not dark else Ramp('22303a','2e3e44','3c5050','4c625a')
    LF=Ramp('142824','1d3a30','2c5440','467452','6e9660') if not dark else Ramp('22303a','2a3e42','36504c','466458','5a7a64')
    b=h; pts=[(60,148),(56,148-b*.3),(66,148-b*.6),(58,148-b*.9)]; s.add('t',TR,T(pts,[9,7,5.5,3]),r=4)
    br=[(.42,-1,30),(.55,1,32),(.7,-1,26),(.8,1,24),(.95,-1,14),(1.0,1,12)]
    for u,sg,ln in br:
        x=60+(6 if u>.45 and u<.75 else -2); y=148-b*u*.92; X=x+sg*ln; Y=y-5; s.add('b',TR,T([(x,y),((x+X)/2,y-5),(X,Y)],[3,2.4,1.6]),r=2)
        for k in range(3):
            cx=x+sg*ln*(.45+.32*k); cy=Y-3-R.random()*4; rx=11+R.random()*5; ry=5+R.random()*2
            s.add('l',LF,S(*[(cx+rx*math.cos(a)*(1+.12*math.sin(5*a+k)),cy+ry*math.sin(a)*(1+.16*math.cos(4*a))) for a in np.linspace(0,6.283,13)[:-1]]),r=5,cuts=(.25,.5,.78))
    s.add('l',LF,E(57,148-b*.98,13,6),r=5,cuts=(.25,.5,.78))
    im=s.out(); return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
def silvergrass(seed,n=9,h=58):
    R=random.Random(seed); s=Spr(90,80); ST=Ramp('4a3a20','7a6430','a88c44','ceb260'); PL=Ramp('8a7a68','cdbfa8','ece2cc','fffaf0')
    for i in range(n):
        x=45+(i-n/2)*4+R.random()*4; tx=x+(R.random()*22-4); ty=80-h*(.7+R.random()*.3); s.add('s',ST,T([(x,82),((x+tx)/2-2,(82+ty)/2),(tx,ty)],[1.6,1.4,1.1]),r=1,line=False,flat=R.choice((1,2)))
        s.add('p',PL,T([(tx,ty+1),(tx+3,ty-6),(tx+9,ty-11)],[2.4,4.6,1.4]),r=2,line=False,cuts=(.2,.55))
    for i in range(12):
        x=45+R.uniform(-18,18); s.add('g',ST,T([(x,82),(x+R.uniform(-8,8),70),(x+R.uniform(-16,16),60+R.random()*8)],[2.2,1.8,.8]),r=1,line=False,flat=R.choice((0,1,2)))
    return s.out(outline=False)
def persimmon():
    s=Spr(130,64); TW=Ramp('24181e','3c2a2a','5a3e34','7c5a42'); FR=Ramp('5a1f1a','c04a1c','ee7a24','ffa844','ffd890'); LF=Ramp('3a1a18','8a3420','b8542a','d8823a'); CA=Ramp('24301e','4a5c2c','6e8038','96a44c')
    s.add('b',TW,T([(-6,4),(30,12),(62,10),(98,22),(124,20)],[8,6,5,3.5,1.5]),r=3); s.add('b',TW,T([(34,12),(48,24),(58,36)],[4,3,1.6]),r=2); s.add('b',TW,T([(74,13),(84,8),(100,2)],[3,2.4,1.4]),r=2)
    for x,y,a in ((22,17,20),(70,16,-15),(108,27,30),(92,7,-30),(50,14,60)): s.add('l',LF,E(x,y,6,2.8,a),r=2)
    for x,y in ((24,25),(58,43),(84,25),(112,30),(44,31)):
        s.add('f',FR,S((x-7,y),(x-5,y-5),(x,y-6),(x+5,y-5),(x+7,y),(x+4,y+6),(x-4,y+6),t=.95),ball=(x,y,9,8),cuts=(.12,.42,.8,.95)); s.add('c',CA,P((x-4,y-5),(x-1,y-7),(x+1,y-7),(x+4,y-5),(x+1,y-4),(x,y-3),(x-1,y-4)),r=2)
    return s.out()
def cairn():
    s=Spr(46,60); G=Ramp('262c34','4a545a','6c787a','93a09a','bcc4b4')
    for i,(x,y,rx,ry) in enumerate(((23,52,19,7),(21,43,15,6),(25,35,12.5,5.4),(22,27.5,10,4.6),(24,21,7.5,3.8),(23,15.5,5,3),(23.5,11,3,2.2))): s.add('s',G,S((x-rx,y),(x-rx*.7,y-ry),(x+rx*.6,y-ry*.95),(x+rx,y-ry*.1),(x+rx*.75,y+ry*.8),(x-rx*.7,y+ry*.85),t=.8),r=5)
    return s.out()

def back():
    im=np.zeros((HH,WW,3),np.uint8); yy,xx=np.mgrid[0:HH,0:WW]; mx,my=222,48
    im[:]=dith(np.clip(yy/(HZ-2),0,1),['26304e','2f3f62','3d5676','567687','7a9a94','a9b89a','d9c79a','f1cf9c','f7dcb2'])
    d=np.hypot(xx-mx,yy-my); m=d<19; im[m]=dith(np.clip(((xx-mx)*.4+(yy-my)*.5)/19*.5+.5,0,1),['fffbe8','fbf0cf','eedcae'])[m]
    for cx,cy,r in ((-6,-4,4.4),(-2.5,-1,3.2),(7,5.5,5.4),(3,9,3.2),(5.5,-8,3)): im[np.hypot(xx-mx-cx,yy-my-cy)<r]=hexc('f0e0b4')
    halo=(d>=19)&(d<34)&(np.tile(B4,(HH//4+1,WW//4+1))[:HH,:WW]>((d-19)/15)*.55+.5); im[halo]=np.minimum(im[halo].astype(int)+26,255)
    for seed,y0,amp,cols in ((3,92,40,['4f6a80','6d8a92','9db09c','cdbf9c']),(8,112,32,['3c5468','547074','7f9484','b3ab8a']),(21,130,20,['2c4048','3e5650','5e7460','8f9470'])):
        r=y0+amp*(noise1(WW,seed,5,56)-.5)*2; dep=(yy-r[None,:])/38; mk=dep>=0; im[mk]=dith(np.clip(dep,0,1),cols)[mk]
    return Image.fromarray(im).convert('RGBA')
def paste(layer,sp,x,y): layer.alpha_composite(sp,(max(0,x),max(0,y)),(max(0,-x),max(0,-y)))
def middle():
    o=Image.new('RGBA',(WW,HH))
    for sd,x,y,h,fl in ((5,4,-2,92,0),(7,70,-8,78,1),(4,268,-6,72,0),(9,330,-2,90,1)): paste(o,pine(sd,h,fl,1),x,y)
    paste(o,cairn(),196,94); return o
def ground():
    im=np.zeros((HH,WW,3),np.uint8); yy,xx=np.mgrid[0:HH,0:WW]; g=HZ+4*(noise1(WW,5,4,60)-.5); dep=(yy-g[None,:])/(HH-HZ-14); mk=dep>=0
    n=np.stack([noise1(WW,100+i,4,24) for i in range(HH)]); n=cv2.GaussianBlur(n,(0,0),1.2)
    im[mk]=dith(np.clip(dep*.55+.18+(n-.5)*.7,0,1),['3a3a2a','4c4a2e','665c34','85703a','a5843f'])[mk]
    for cx,cy,rx,ry in ((106,186,96,15),(318,178,84,13)):
        q=1-np.hypot((xx-cx)/rx,(yy-cy)/ry); m2=q>0; im[m2]=dith(np.clip(.45+q*.9+(n-.5)*.5,0,1),['665c34','85703a','a5843f','c59c50','dcb668'])[m2]
    R=random.Random(3)
    for i in range(380):
        x=R.randrange(WW); y=int(HZ+5+(R.random()**.8)*88); c=R.choice(('d8622a','b8402a','e8a03c','c87830','8a3428','f0b850'))
        for dx,dy in R.choice((((0,0),(1,0)),((0,0),(1,0),(0,1)),((0,0),),((0,0),(1,1),(1,0),(2,0)))):
            if y+dy<HH and x+dx<WW: im[y+dy,x+dx]=hexc(c)
    a=np.dstack([im,(mk*255).astype(np.uint8)]); return Image.fromarray(a)
def front():
    o=Image.new('RGBA',(WW,HH)); paste(o,pine(2,140,1),344,-2); paste(o,pine(3,146,0),-60,0)
    paste(o,silvergrass(1),366,106); paste(o,silvergrass(6,8,50),-38,106); paste(o,persimmon(),0,0); return o
LAYERS=dict(back=back,middle=middle,ground=ground,front=front)
