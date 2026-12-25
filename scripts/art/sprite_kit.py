"""Tiny sprite kit: smooth shapes in, clean pixel art out (few colours, coloured outline)."""
import math, numpy as np, cairocffi as cairo, cv2
from PIL import Image
SS=8
def hexc(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
class Ramp:
    def __init__(s,line,*cols): s.line=hexc(line); s.c=[hexc(c) for c in cols]
def spline(ctx,pts,closed=True,t=0.5):
    n=len(pts); g=(lambda i:pts[i%n]) if closed else (lambda i:pts[max(0,min(n-1,i))])
    ctx.move_to(*pts[0])
    for i in range(n if closed else n-1):
        p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2)
        ctx.curve_to(p1[0]+(p2[0]-p0[0])*t/3*1.0,p1[1]+(p2[1]-p0[1])*t/3*1.0,p2[0]-(p3[0]-p1[0])*t/3,p2[1]-(p3[1]-p1[1])*t/3,p2[0],p2[1])
    if closed: ctx.close_path()
def S(*pts,t=1.0): return lambda c:(spline(c,pts,True,t),c.fill())
def P(*pts):
    def f(c):
        c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path(); c.fill()
    return f
def E(cx,cy,rx,ry,rot=0):
    def f(c):
        c.save(); c.translate(cx,cy); c.rotate(math.radians(rot)); c.scale(rx,ry); c.arc(0,0,1,0,7); c.restore(); c.fill()
    return f
def L(*pts,w=2,t=1.0,cap=True):
    def f(c):
        c.set_line_width(w); c.set_line_cap(cairo.LINE_CAP_ROUND if cap else cairo.LINE_CAP_BUTT); c.set_line_join(cairo.LINE_JOIN_ROUND); spline(c,pts,False,t); c.stroke()
    return f
def T(pts,ws,n=60):
    """tapered stroke through pts with widths ws"""
    def f(c):
        m=len(pts)
        def at(u):
            k=min(int(u),m-2); v=u-k; g=lambda i:pts[max(0,min(m-1,i))]
            a,b,d,e=g(k-1),g(k),g(k+1),g(k+2)
            q=lambda i:0.5*(2*b[i]+(d[i]-a[i])*v+(2*a[i]-5*b[i]+4*d[i]-e[i])*v*v+(3*b[i]-a[i]-3*d[i]+e[i])*v**3)
            return q(0),q(1),ws[k]*(1-v)+ws[k+1]*v
        for i in range(n+1):
            x,y,w=at((m-1)*i/n); c.arc(x,y,max(w/2,.1),0,7); c.fill()
    return f
class Spr:
    def __init__(s,w,h,light=(-.55,-.75,.5),ox=0,oy=0):
        s.ox,s.oy=ox,oy
        s.w,s.h=w,h; s.ramps=[]; s.R=np.full((h,w),-1,int); s.I=np.zeros((h,w),int); s.line=np.zeros((h,w),bool); s.lay={}; s.over={}
        l=np.array(light,float); s.L=l/np.linalg.norm(l)
    def mask(s,*fs,th=.5):
        su=cairo.ImageSurface(cairo.FORMAT_A8,s.w*SS,s.h*SS); c=cairo.Context(su); c.scale(SS,SS); c.translate(s.ox,s.oy)
        for f in fs: f(c)
        su.flush(); a=np.frombuffer(su.get_data(),np.uint8).reshape(s.h*SS,su.get_stride())[:,:s.w*SS].astype(np.float32)/255
        return a.reshape(s.h,SS,s.w,SS).mean((1,3))>th
    def ramp(s,r):
        if r not in s.ramps: s.ramps.append(r)
        return s.ramps.index(r)
    def add(s,name,ramp,*fs,ball=None,r=7,cuts=(.18,.45,.80),bias=0,line=True,flat=None,m=None):
        m=s.mask(*fs) if m is None else m
        yy,xx=np.mgrid[0:s.h,0:s.w]+.5
        if flat is not None: idx=np.full((s.h,s.w),flat)
        else:
            if ball:
                cx,cy,rx,ry=ball; nx=(xx-s.ox-cx)/rx; ny=(yy-s.oy-cy)/ry; q=np.clip(1-nx**2-ny**2,0,1); nz=np.sqrt(q); n=np.sqrt(nx**2+ny**2+nz**2)+1e-6; v=(nx*s.L[0]+ny*s.L[1]+nz*s.L[2])/n
            else:
                M=cv2.resize(m.astype(np.uint8),None,fx=4,fy=4,interpolation=cv2.INTER_NEAREST); d=cv2.distanceTransform(cv2.copyMakeBorder(M,4,4,4,4,cv2.BORDER_CONSTANT),cv2.DIST_L2,5)[4:-4,4:-4]/4
                z=np.minimum(d/r,1); z=np.sqrt(1-(1-z)**2)*r; z=cv2.GaussianBlur(z,(0,0),r*1.1); gy,gx=np.gradient(z); gx*=4;gy*=4; k=1.5
                nn=np.sqrt((k*gx)**2+(k*gy)**2+1); v=(-k*gx*s.L[0]-k*gy*s.L[1]+s.L[2])/nn; v=v.reshape(s.h,4,s.w,4).mean((1,3))
            v=v+bias; idx=np.zeros((s.h,s.w),int)
            for c in cuts: idx+=v>c
        if line:
            k=np.array([[0,1,0],[1,1,1],[0,1,0]],np.uint8); near=cv2.dilate(m.astype(np.uint8),k).astype(bool)&~m&(s.R>=0); s.line|=near
        s.R[m]=s.ramp(ramp); s.I[m]=np.clip(idx[m],0,len(ramp.c)-1); s.line[m]=False
        for k_ in s.lay: s.lay[k_]=s.lay[k_]&~m
        s.lay[name]=m.copy(); 
        for p in [p for p in s.over if m[p[1],p[0]]]: del s.over[p]
        return m
    def paint(s,on,ramp,*fs,shift=0,flat=None,grow=0):
        """recolour part of layer(s), keeping the shading"""
        on=[on] if isinstance(on,str) else on; m=s.mask(*fs); a=np.zeros_like(m)
        for o in on: a|=s.lay[o]
        m&=a
        if ramp is not None: s.R[m]=s.ramp(ramp)
        if flat is not None: s.I[m]=flat
        else: s.I[m]=np.clip(s.I[m]+shift,0,len((ramp or s.ramps[0]).c)-1)
        return m
    def px(s,x,y,c):
        x,y=x+s.ox,y+s.oy
        if 0<=x<s.w and 0<=y<s.h: s.over[(x,y)]=hexc(c) if isinstance(c,str) else c
    def stamp(s,rows,x,y,pal):
        for j,r in enumerate(rows):
            for i,ch in enumerate(r):
                if ch in pal: s.px(x+i,y+j,pal[ch])
    def pline(s,x0,y0,x1,y1,c):
        n=max(abs(x1-x0),abs(y1-y0),1)
        for i in range(n+1): s.px(round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n),c)
    def out(s,outline=True,soft=True):
        h,w=s.h,s.w; img=np.zeros((h,w,4),np.uint8)
        for i,r in enumerate(s.ramps):
            for j,c in enumerate(r.c):
                m=(s.R==i)&(s.I==j); img[m]=(*c,255)
            m=(s.R==i)&s.line; img[m]=(*r.line,255)
        if outline:
            op=s.R>=0
            for y in range(h):
                for x in range(w):
                    if op[y,x]: continue
                    for dx,dy in ((0,1),(1,0),(0,-1),(-1,0)):
                        X,Y=x+dx,y+dy
                        if 0<=X<w and 0<=Y<h and op[Y,X]:
                            img[y,x]=(*s.ramps[s.R[Y,X]].line,255); break
        for (x,y),c in s.over.items(): img[y,x]=(*c[:3],255)
        return Image.fromarray(img)
def big(im,k=6,bg=None):
    o=im.resize((im.width*k,im.height*k),Image.NEAREST)
    if bg: b=Image.new('RGBA',o.size,bg); b.alpha_composite(o); o=b
    return o
