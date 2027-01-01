"""Extract 24 separated transparent AI-generated jewelry assets per sheet.
Usage: python tools/accessory-assets.py base.png steel.png celestial.png moon.png
Inputs are the approved 6-column × 4-row themed reference sheets. Each item
is segmented by its actual alpha island, NOT a fixed crop that cuts a chain.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
rows=[['treasure','tide','vampire','verdant'],
      ['tank','speed','tempest','guardian'],
      ['berserker','frost','volcano','sun'],
      ['moon','engineer','coral','specter']]
slots=['brooch','ring','bracelet','necklace','medallion','charm']
root=Path(__file__).resolve().parents[1]/'www/art'
for source,themes in zip(sys.argv[1:],rows,strict=True):
    im=Image.open(source).convert('RGBA');arr=np.array(im);alpha=arr[:,:,3]
    labels,n=ndimage.label(alpha>75);boxes=ndimage.find_objects(labels);counts=np.bincount(labels.ravel())
    components=sorted(range(1,len(counts)),key=lambda j:-counts[j])[:24]
    assert min(counts[i] for i in components)>3000
    found=set()
    for i in components:
        y,x=boxes[i-1];col=int((x.start+x.stop)/2/im.width*6);row=int((y.start+y.stop)/2/im.height*4)
        assert (row,col) not in found;found.add((row,col))
        y0=max(0,y.start-6);y1=min(im.height,y.stop+6);x0=max(0,x.start-6);x1=min(im.width,x.stop+6)
        src=arr[y0:y1,x0:x1].copy()
        # Isolate this item from low-alpha background noise and nearby objects.
        local=labels[y0:y1,x0:x1]
        mask=ndimage.binary_dilation(local==i,iterations=4)
        other=(local>0)&(local!=i)
        a=src[:,:,3];a[~mask|other|(a<=4)]=0;a[a>=246]=255
        src[:,:,:3][a==0]=0
        tile=Image.fromarray(src).crop(Image.fromarray(a).getbbox())
        tile.thumbnail((236,236),Image.Resampling.LANCZOS)
        out=Image.new('RGBA',(256,256));out.alpha_composite(tile,((256-tile.width)//2,(256-tile.height)//2))
        name=f'equip-{themes[row]}-{slots[col]}.webp'
        if not (root/name).exists():out.save(root/name,quality=93,method=4,exact=True)
        qa=np.array(Image.open(root/name).convert('RGBA'))[:,:,3]
        assert np.mean(qa==0)>.18 and np.mean(qa>=230)>.055 and (qa[[0,-1],:]==0).all() and (qa[:,[0,-1]]==0).all(),name
    assert len(found)==24
    print(source, '24 unique icons with clean alpha and no background')
