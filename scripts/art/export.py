"""Writes public/assets: one strip per spirit (and its 별난 twin) plus sheet data, the inn cats, and the battle backdrop.
   python3 scripts/art/export.py          needs: pip install numpy opencv-python-headless pillow cairocffi"""
import json, os, sys
sys.path.insert(0,os.path.dirname(__file__))
import starters as S, forest_spirits as F, forest_more as M, forest_dusk as D, inn_cats as I
from PIL import Image
import numpy as np
OUT=os.path.join(os.path.dirname(__file__),'../../public/assets'); T=(0,1,2,1); B=(0,0,1,1); X=(0,1,2,1); Y=(0,1,1,0)
def P(**k): return [{n:v[i] for n,v in k.items()} for i in range(4)]
ART=dict(
 norangi=(S.noran,P(tail=T,fl=(0,1,0,1),by=B),dict(word=True)), gaehoju=(S.cub,P(tail=Y,fl=X,by=B),None), horangi=(S.tiger,P(tail=Y,fl=X,by=B),None),
 pulkwaengi=(S.pulk,P(tail=T,by=B),dict(word=True)), salkwaengi=(S.wildcat,P(tail=T,by=B),None), pyobeom=(S.leopard,P(tail=T,by=B),None),
 godeungeo=(S.godeung,P(tail=T,by=B),dict(word=True)), mulbeom=(S.seal,P(tail=Y,by=B,bub=T),None), haetae=(S.haetae,P(tail=T,by=B),None),
 solbangul=(F.sol,P(by=B),None), mongdang=(F.broom,P(by=T,wisp=T),None), mikkuraji=(F.loach,P(wig=T),None),
 dukkeobi=(F.toad,P(by=B,puff=T),None), kkachi=(F.magpie,P(by=B,wing=(0,2,3,1),tail=Y),None), banditbul=(F.firefly,P(by=T,glow=(0,1,1,0),flap=(0,2,0,2)),None),
 bamsongi=(M.bam,P(by=B),None), goseumdochi=(M.hedgehog,P(by=B,sniff=X),None), jangseung=(M.jangseung,P(by=B,sway=T),None),
 bueongi=(M.owl,P(by=B,wind=T,tilt=(0,2,3,1)),None), jipsin=(M.shoe,P(by=B,wisp=(0,2,3,1)),None))
HOVER=dict(banditbul=9)  # art pixels between the lowest point and the ground, for spirits that float
def build(id_,fn,poses,talk):
    kw=poses+[dict(p,blink=True) for p in poses]+([dict(poses[0],**talk)] if talk else [])
    sets={sh:[fn(shiny=sh,**k) for k in kw] for sh in (False,True)}
    bb=[i.getbbox() for v in sets.values() for i in v]; x0,y0,x1,y1=min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb); w,h=x1-x0,y1-y0
    a=np.array(sets[False][0].crop((x0,y0,x1,y1)))[...,3]>0; low=np.where(a[-max(6,h//10):].any(0))[0]; feet=dict(x=int((low.min()+low.max())//2),y=h+HOVER.get(id_,0))
    d=os.path.join(OUT,'spirits',id_); os.makedirs(d,exist_ok=True)
    for sh,v in sets.items():
        o=Image.new('RGBA',(w*len(v),h)); [o.paste(i.crop((x0,y0,x1,y1)),(n*w,0)) for n,i in enumerate(v)]; o.save(os.path.join(d,'rare.png' if sh else 'normal.png'))
    return dict(frameWidth=w,frameHeight=h,feet=feet,idle=[0,1,2,3],blink=[4,5,6,7],idleMs=280,**(dict(talk=8) if talk else {}))
def people():
    """The innkeepers, one strip each. extra = frames after the eight idle and blink ones."""
    A=P(by=B,tail=T); TH=P(by=B,tail=X); HI=P(look=(-1,0,1,0))
    who=dict(aloy=(I.aloy,A,dict(talk=dict(talk=True))), theo=(I.theo,TH,{}), **{'theo-hide':(I.theo_hide,HI,dict(duck=dict(up=-1),brave=dict(up=1)))})
    meta={}
    for id_,(fn,poses,extra) in who.items():
        v=[fn(**k) for k in poses]+[fn(**dict(p,blink=True)) for p in poses]+[fn(**k) for k in extra.values()]
        bb=[i.getbbox() for i in v]; x0,y0,x1,y1=min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb); w,h=x1-x0,y1-y0
        d=os.path.join(OUT,'people',id_); os.makedirs(d,exist_ok=True); o=Image.new('RGBA',(w*len(v),h)); [o.paste(i.crop((x0,y0,x1,y1)),(n*w,0)) for n,i in enumerate(v)]; o.save(os.path.join(d,'normal.png'))
        meta[id_]=dict(frameWidth=w,frameHeight=h,feet=dict(x=w//2,y=h),idle=[0,1,2,3],blink=[4,5,6,7],idleMs=360,**{k:8+n for n,k in enumerate(extra)})
    json.dump({'$comment':'The inn cats at close-up size. talk = mouth open. theo-hide: idle looks left and right over the rice chest; duck = only his ear tips show; brave = a little higher.','sheets':meta},open(OUT+'/people/sheets.json','w'),ensure_ascii=False,indent=1)
    return meta
if __name__=='__main__':
    os.makedirs(OUT+'/battle/forest-dusk',exist_ok=True); meta={k:build(k,*v) for k,v in ART.items()}
    json.dump({'$comment':'Every spirit faces LEFT; mirror it for the player side. feet = the point that stands on the ground (below the frame for a spirit that floats). blink = the idle frames with eyes shut. talk = mouth open.','sheets':meta},open(OUT+'/spirits/sheets.json','w'),ensure_ascii=False,indent=1)
    meta.update(people())
    for n,f in D.LAYERS.items(): f().save(f'{OUT}/battle/forest-dusk/{n}.png')
    print({k:(v['frameWidth'],v['frameHeight'],v['feet']) for k,v in meta.items()})
