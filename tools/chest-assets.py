"""Cut genuine alpha imagegen sheets, retaining antialiasing and content.
Invoke with paths to original sheet A and B; runtime individual WebP output,
plus two clean standalone RGBA sheets at the requested output directory.
"""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import label, find_objects, binary_dilation
import sys
ROOT=Path(__file__).resolve().parents[1]
names=[
 ['token','dailyFree','gold','goldSilver','goldRoyal','goldAdmiral'],
 ['gemPearl','gemAmethyst','gemMythic','adQuick','dailyReward','adGrand']]
out=Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
for i,filename in enumerate(sys.argv[1:3]):
 im=Image.open(filename).convert('RGBA');arr=np.array(im);alpha=arr[:,:,3]
 labs,count=label(alpha>=128);sizes=np.bincount(labs.ravel());boxes=find_objects(labs)
 large=sorted([(j,sl) for j,sl in enumerate(boxes,1) if sizes[j]>10000],key=lambda r:(r[1][0].start+r[1][0].stop)/2)
 assert len(large)==6,(filename,len(large))
 ordered=[]
 for row in range(2):ordered+=sorted(large[row*3:(row+1)*3],key=lambda q:q[1][1].start)
 sheet=Image.new('RGBA',(1536,1024),(0,0,0,0))
 for index,(idx,(ys,xs)) in enumerate(ordered):
  y0=max(0,ys.start-6);y1=min(im.height,ys.stop+6);x0=max(0,xs.start-6);x1=min(im.width,xs.stop+6)
  piece=arr[y0:y1,x0:x1].copy()
  mask=binary_dilation(labs[y0:y1,x0:x1]==idx,iterations=5)
  a=np.clip((piece[:,:,3].astype(float)-16)/(242-16)*255,0,255).astype('uint8')
  piece[:,:,3]=np.where(mask,a,0);piece[piece[:,:,3]==0]=0
  cut=Image.fromarray(piece);b=cut.getchannel('A').getbbox();cut=cut.crop(b)
  # Preserve pixels; only downsample if needed to fit 500x500.
  if max(cut.size)>500:cut.thumbnail((500,500),Image.Resampling.LANCZOS)
  square=Image.new('RGBA',(512,512),(0,0,0,0));square.alpha_composite(cut,((512-cut.width)//2,(512-cut.height)//2))
  path=ROOT/'www'/'art'/('chest-'+names[i][index]+'.webp')
  square.save(path,format='WEBP',quality=94,alpha_quality=100,method=6)
  decoded=Image.open(path).convert('RGBA');assert decoded.getpixel((0,0))[3]==0 and decoded.getchannel('A').getextrema()==(0,255)
  sheet.alpha_composite(square,((index%3)*512,(index//3)*512))
  print(path.name,cut.size,path.stat().st_size)
 sheet.save(out/f'Popeye-Hero-Sandiklar-{i+1}.png',optimize=True)
