"""Build the continuous Popeye forearm/fist as a watertight sculpted mesh.

Offline asset authoring only (numpy, scipy, scikit-image, Pillow). The game loads the
indexed GLB and mirrors it at startup; no voxel work happens on mobile.
"""
import json
import struct
import io
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from skimage.measure import marching_cubes
from PIL import Image,ImageDraw

STEP = 0.015
START = np.array([-.43,-1.12,-.40])
STOP = np.array([.43,.27,.40])
axes = [np.arange(a,b+STEP,STEP,dtype=np.float32) for a,b in zip(START,STOP)]
X,Y,Z = np.meshgrid(*axes,indexing='ij',sparse=True)

def ellipsoid(center,radii,turn=0):
    x=(X-center[0]); y=(Y-center[1]); z=Z-center[2]
    if turn:
        c,s=np.cos(turn),np.sin(turn)
        x,y=c*x+s*y,-s*x+c*y
    rx,ry,rz=radii
    k0=np.sqrt((x/rx)**2+(y/ry)**2+(z/rz)**2)
    k1=np.sqrt((x/rx**2)**2+(y/ry**2)**2+(z/rz**2)**2)
    return np.where(k1>1e-7,k0*(k0-1)/np.maximum(k1,1e-7),-min(radii))

def merge(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k
    return np.minimum(a,b)-h*h*k*.25

def cut(a,b,k):
    return -merge(-a,b,k)

# Forearm: tapered elbow, organic Popeye muscle, wrist and palm.
field=ellipsoid((0,-.015,0),(.177,.191,.176))
for center,radii,blend in [
    ((0,-.235,-.008),(.282,.314,.267),.077),
    ((0,-.355,-.010),(.303,.273,.278),.067),
    ((0,-.55,.000),(.206,.239,.199),.075),
    ((0,-.688,.016),(.175,.156,.171),.056),
    ((0,-.795,.016),(.220,.181,.176),.057),
]:
    field=merge(field,ellipsoid(center,radii),blend)

# Four curled fingers. Knuckles have progressively different lengths, and each
# bends over the same palm. Smooth unions fuse into a single exterior surface.
for i,x in enumerate([-.139,-.047,.047,.137]):
    dy=[.009,0,.012,.030][i]
    w=[.067,.071,.067,.058][i]
    field=merge(field,ellipsoid((x,-.858+dy,.097),(w,.106,.092),(i-1.5)*.08),.037)
    field=merge(field,ellipsoid((x,-.804+dy,.155),(w*.89,.074,.085),(i-1.5)*.08),.038)
    field=merge(field,ellipsoid((x,-.752+dy,.105),(w*.81,.062,.075)),.035)

# Thumb arcs inwards across the fist (mirrored by the rig for the other hand).
field=merge(field,ellipsoid((-.175,-.738,.027),(.101,.129,.126),-.34),.064)
field=merge(field,ellipsoid((-.185,-.752,.122),(.083,.112,.089),-.57),.047)
field=merge(field,ellipsoid((-.135,-.803,.174),(.095,.058,.067),-.42),.041)

# Subtle skin folds at knuckles, shallow sculpted creases, not black lines or
# detached pieces. These rounded recesses never cut through the palm.
for x in [-.092,0,.092]:
    field=cut(field,ellipsoid((x,-.851,.213),(.022,.067,.048)),.025)


vertices, faces, _, _ = marching_cubes(field,0,spacing=(STEP,)*3,allow_degenerate=False)
grid=vertices/STEP
vertices=vertices+START
# Normals from the smooth signed-distance field point towards the exterior.
gradient=np.gradient(field,STEP)
normals=np.stack([map_coordinates(g,grid.T,order=1,mode='nearest') for g in gradient],axis=1)
normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-9)
a,b,c=vertices[faces[:,0]],vertices[faces[:,1]],vertices[faces[:,2]]
if np.sum(np.einsum('ij,ij->i',np.cross(b-a,c-a),normals[faces[:,0]]))<0:
    faces=faces[:,[0,2,1]]
a,b,c=vertices[faces[:,0]],vertices[faces[:,1]],vertices[faces[:,2]]
assert (np.einsum('ij,ij->i',np.cross(b-a,c-a),normals[faces[:,0]])>=-1e-7).mean()>.99
# A single closed, consistently oriented surface; no open edges or loose digits.
edges=np.sort(np.concatenate([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]]),axis=1)
_,counts=np.unique(edges,axis=0,return_counts=True)
assert np.all(counts==2), 'Not watertight'
parent=np.arange(len(vertices))
def root(i):
    while parent[i]!=i:
        parent[i]=parent[parent[i]]
        i=parent[i]
    return i
for i,j in edges[::2]:
    parent[root(int(i))]=root(int(j))
# Repeat all edges to validate connectedness, including crease regions.
for i,j in edges:
    parent[root(int(i))]=root(int(j))
assert len({root(i) for i in range(len(vertices))})==1
assert len(vertices)<65536

# Slight warm knuckle shading, using the common body skin as base material.
warm=np.exp(-((vertices[:,1]+.84)/.14)**2)*np.clip(vertices[:,2]/.23,0,1)
colors=np.stack([np.ones_like(warm),1-.065*warm,1-.092*warm],axis=1)
# High-resolution projected tattoo texture. Skin color and subtle knuckle
# shading remain on vertices; the ink is crisp even in close-ups.
uv=np.stack([np.arctan2(vertices[:,0],vertices[:,2])/(2*np.pi)+.5,
             (.25-vertices[:,1])/1.35],axis=1)
# The anchor is centered toward the visible upper/front surface of the arm.
tex=Image.new('RGB',(2048,2048),'white')
d=ImageDraw.Draw(tex)
cx=(.5+.40/(2*np.pi))*2048; cy=(.25+.315)/1.35*2048
sx=2048/(2*np.pi*.30);sy=2048/1.35
ink=(45,42,55)
def point(x,y):return (round(cx+x*sx),round(cy-y*sy))
def stroke(points,weight=.015):
    coords=[point(x,y) for x,y in points];w=max(2,round(weight*(sx+sy)/2))
    d.line(coords,fill=ink,width=w,joint='curve')
    for x,y in coords:
        r=w/2;d.ellipse((x-r,y-r,x+r,y+r),fill=ink)
ring_radius=.031
d.ellipse([point(-ring_radius,.105+ring_radius),point(ring_radius,.105-ring_radius)],outline=ink,width=round(.016*(sx+sy)/2))
stroke([(0,.074),(0,-.116)],.018)
stroke([(-.056,.037),(.056,.037)],.017)
for side in [-1,1]:
    stroke([(0,-.116),(.049*side,-.108),(.089*side,-.071),(.101*side,-.034)],.018)
    stroke([(.101*side,-.034),(.056*side,-.066)],.018)
tex=tex.resize((1024,1024),Image.Resampling.LANCZOS)
png=io.BytesIO();tex.save(png,format='PNG',optimize=True)
# Split only UV seam vertices (the underlying geometry remains welded), so
# no triangle stretches the ink from the front to the back of the arm.
duplicates={}
seam_faces=faces[np.ptp(uv[faces,0],axis=1)>.5]
for face in seam_faces:
    for i in face:
        if uv[i,0]<.5 and int(i) not in duplicates:
            duplicates[int(i)]=len(vertices)+len(duplicates)
for i,face in enumerate(faces):
    if np.ptp(uv[face,0])>.5:
        faces[i]=[duplicates[int(j)] if uv[j,0]<.5 else j for j in face]
if duplicates:
    originals=list(duplicates)
    new_uv=uv[originals].copy();new_uv[:,0]+=1
    vertices=np.concatenate([vertices,vertices[originals]])
    normals=np.concatenate([normals,normals[originals]])
    colors=np.concatenate([colors,colors[originals]])
    uv=np.concatenate([uv,new_uv])
arrays=[vertices.astype('<f4'),normals.astype('<f4'),colors.astype('<f4'),faces.astype('<u2').ravel(),uv.astype('<f4')]
bin_data=bytearray();views=[];accessors=[]
for i,arr in enumerate(arrays):
    while len(bin_data)%4:bin_data.append(0)
    offset=len(bin_data);raw=arr.tobytes();bin_data.extend(raw)
    views.append({'buffer':0,'byteOffset':offset,'byteLength':len(raw),'target':34963 if i==3 else 34962})
    acc={'bufferView':i,'componentType':5123 if i==3 else 5126,'count':len(arr),'type':'SCALAR' if i==3 else 'VEC2' if i==4 else 'VEC3'}
    if i==0:acc.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
    accessors.append(acc)
while len(bin_data)%4:bin_data.append(0)
offset=len(bin_data);image_bytes=png.getvalue();bin_data.extend(image_bytes)
views.append({'buffer':0,'byteOffset':offset,'byteLength':len(image_bytes)})
while len(bin_data)%4:bin_data.append(0)
data={'asset':{'version':'2.0','generator':'JawkGames continuous hand sculpt'},'scene':0,'scenes':[{'nodes':[0]}],
      'nodes':[{'name':'ContinuousForearmFist','mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2,'TEXCOORD_0':4},'indices':3,'material':0}]}],
      'images':[{'bufferView':5,'mimeType':'image/png'}],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':33071}],'textures':[{'source':0,'sampler':0}],'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.62}}],
      'buffers':[{'byteLength':len(bin_data)}],'bufferViews':views,'accessors':accessors}
j=json.dumps(data,separators=(',',':')).encode()
j+=b' '*((-len(j))%4)
out=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(bin_data))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bin_data),b'BIN\x00')+bin_data
target=Path(__file__).resolve().parents[1]/'www/art/popeye-forearm.glb'
target.write_bytes(out)
print(f'{len(vertices):,} vertices, {len(faces):,} triangles, one connected closed mesh, {len(out):,} bytes')
