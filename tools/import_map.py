"""Measure grid, coast, roads and structure symbols in the supplied 1008 px map.
Writes numerical geometry only. The unchanged input remains the in-game chart.
"""
import json, math, pathlib
import numpy as np, cv2 as cv
from scipy import ndimage as nd
from skimage.graph import route_through_array

def read(name):
    return json.loads(pathlib.Path(name).read_text())
def save(name,data):
    pathlib.Path(name).write_text(json.dumps(data,separators=(',',':'))+'\n')

art=cv.imread('assets/map.webp').astype('float32')
b,g,r=cv.split(art)
h,w=b.shape
assert (w,h)==(1008,1008)
def grid(a):
    delta=a[:,1:-1]-.5*(a[:,2:]+a[:,:-2])
    s=np.sort(delta,axis=0)[130:-130].mean(axis=0)
    return [int(np.argmax(s[cen-8:cen+6])+cen-7) for cen in range(126,1008,126)]
assert grid(g)==grid(g.T)==list(range(122,885,127))
scale=1000/127

m=(b-r<=9).astype('uint8')
m[:,:32]=0;m[930:]=0;m[:24]=0;m[805:,:336]=0;m[886:,:379]=0;m[:,951:]=0
m[661:696,674:685]=0
m[685:708,424:445][b[685:708,424:445]-r[685:708,424:445]>-3]=0
m=cv.morphologyEx(m,cv.MORPH_OPEN,np.ones((3,3),'uint8'))
n,comp,stats,_=cv.connectedComponentsWithStats(m)
m=(m & (stats[comp,4]>455)).astype('uint8')
n,comp,stats,_=cv.connectedComponentsWithStats(1-m)
m[stats[comp,4]<45]=1
# Strip map paper and restore the small northeast island near the edge.
cv.fillPoly(m,[np.array([[948,27],[950,21],[954,16],[959,16],[960,11],[967,7],[972,10],[975,19],[974,27],[969,27],[966,32],[960,32],[957,30],[950,31]],'int32')],1)
# Narrow channel has road and bridge strokes over the water.
for chain,width in [
 ([(565,335),(540,338),(528,347),(516,347),(511,342),(509,334),(505,324),(495,322),(474,324),(459,331),(449,339)],3),
 ([(458,336),(434,338),(409,337),(400,339),(379,343)],3),
 ([(575,300),(578,285),(582,274)],4),
 ([(236,311),(253,308),(278,318),(288,326),(321,325),(338,325),(352,330)],3)]:
    cv.polylines(m,[np.array(chain,'int32')],False,0,width)
# Leave this lake enclosed.
contours,_=cv.findContours(m,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE)
coast=[cv.approxPolyDP(q,.84,True).reshape(-1,2).tolist() for q in contours if cv.contourArea(q)>=12]
coast.sort(key=lambda a:-len(a))
print('Shore',m.sum(), 'sq px',len(coast),'contours',sum(map(len,coast)),'vertices')

regions=read('tools/layout.json')
labels=regions['towns']
bridges=regions['bridges']
roads=regions['roads']

# Roads are constrained to the annotated junctions, then traced along the
# ridge of the bright line in the supplied chart. Human anchors also carry
# the route through label occlusion. The road graph stays connected.
grey=.58*g+.25*r+.17*b
relief=grey-cv.GaussianBlur(grey,(9,9),2.3)
light=np.clip((grey-72)/152,0,1)
contrast=np.clip((relief-4)/120,0,1)
signal=(light+contrast)*.5
barrel=cv.GaussianBlur(signal,(5,5),.64)
def trace(pts,width):
    result=[]
    for (x,z),(u,v) in zip(pts,pts[1:]):
        if math.hypot(u-x,v-z)<4.5:
            result.append([x,z]);continue
        l=min(x,u)-16;t=min(z,v)-16
        a=barrel[t:max(z,v)+17,l:max(x,u)+17]
        zz,xx=np.mgrid[t:max(z,v)+17,l:max(x,u)+17]
        ux,vz=u-x,v-z
        line=np.abs(ux*(zz-z)-vz*(xx-x))/np.hypot(ux,vz)
        k=max(3.6,min(13,np.hypot(ux,vz)*.16))
        weights=1.03-np.clip(a/(.745 if width>=8 else .424),0,.86)+.059*(line/k)**2
        chain,_=route_through_array(weights,(z-t,x-l),(v-t,u-l))
        chain=np.array(chain,dtype=np.float32)[:,::-1]+np.float32([l,t])
        chain=nd.gaussian_filter1d(chain,.956,axis=0,mode='nearest')
        chain[0]=[x,z];chain[-1]=[u,v]
        result.extend(chain[:-1])
    result.append(pts[-1])
    path=cv.approxPolyDP(np.array(result,dtype='float32'),.612,False).reshape(-1,2)
    return np.round(path.astype('float64'),1).tolist()
paths=[]
for row in roads:
    width=row[0]
    pts=np.reshape(row[1:],(-1,2)).tolist()
    paths.append([abs(width)]+(pts if width<0 else trace(pts,width)))
# Keep road endpoints on the landward side of bridge railings.
for width,*path in paths:
    for end,inside in [(0,1),(-1,-2)]:
        for x,z,u,v,*_ in bridges:
            length=math.hypot(u-x,v-z)
            for a,b0,sign in [(x,z,-1),(u,v,1)]:
                if math.hypot(path[end][0]-a,path[end][1]-b0)>.1:continue
                vx=(u-x)*sign/length
                vz=(v-z)*sign/length
                i=inside
                while 0<=i<len(path) or -len(path)<=i<0:
                    p=path[i];dx=p[0]-a;dz=p[1]-b0
                    rr=math.hypot(dx,dz)
                    if rr>6:break
                    delta=max(0,2.2-rr*.33-dx*vx-dz*vz)
                    p[0]=round(p[0]+delta*vx,2);p[1]=round(p[1]+delta*vz,2)
                    i+=1 if end==0 else -1
# Measure symbols against the chart lines. The road clearances used by
# vehicles below do not shift the original house observations.

# A thin path and a farmhouse may each be only a pixel wide. Reject road
# centers, lettering, the decorative margin and isolated compression flecks.
def roadDistance():
    center=np.ones((h*4,w*4),'uint8')
    for width,*pts in paths:
        cv.polylines(center,[np.rint(np.array(pts)*4).astype('int32')],False,0,1)
    for a,z,u,v,*_ in bridges:
        cv.line(center,(a*4,z*4),(u*4,v*4),0,2)
    return cv.distanceTransform(center,cv.DIST_L2,5)[::4,::4]/4
dist=roadDistance()
labelsMask=np.zeros_like(m)
for row in labels+[['Sosnovka',0,0,'',0,0,0,557,742,149,17]]:
    if len(row)<=7:continue
    x,z,sz,f=row[7:]
    labelsMask[z-f//2-1:z+(f+1)//2+1,x-sz//2-1:x+(sz+1)//2+1]=1
clipped=((grey>133)&(m>0)&(labelsMask==0)&(dist>1.03)&(relief>30))
n,ids,stats,centers=cv.connectedComponentsWithStats(clipped.astype('uint8'),connectivity=4)
peaks=[]
for ix,(x,z,a,d,area) in enumerate(stats):
    if not ix or area>40 or a>11 or d>10:continue
    aa,bb=np.where(ids[z:z+d,x:x+a]==ix)
    ii=aa+z;jj=bb+x
    weights=grey[ii,jj]-113
    peak=weights.max()+113
    if peak<(164 if area==1 else 149):continue
    luminance=(r[ii,jj]-b[ii,jj]).mean()
    u,v=np.average(jj,weights=weights),np.average(ii,weights=weights)
    if luminance<-3 and peak<202:continue
    if min(dist[ii,jj])<1.43 and (a>3 or d>3):continue
    if (a>5 or d>5) and min(a,d)==1:continue
    if (area==1 and peak<182) or (area==1 and (u>953 or v<38)):continue
    rot=0
    if area>1:
        vx,vy=jj-u,ii-v
        rot=math.degrees(math.atan2(2*(vx*vy).sum(),(vx*vx-vy*vy).sum()))/2
    peaks.append([u,v,area,peak,luminance,rot])
from scipy.spatial import cKDTree
pts=np.array(peaks)
near=cKDTree(pts[:,:2])
out=[]
for i,(x,z,n,p,warm,rot) in enumerate(pts):
    neighbours=near.query_ball_point([x,z],10)
    if len(neighbours)==1 and n==1 and (p<205 or warm<5):continue
    if warm<-9:continue
    patch=grey[max(0,int(z)-6):int(z)+7,max(0,int(x)-6):int(x)+7]
    rise=p-float(np.median(patch))
    # Shaded rock ridges, breakers and roads are also bright. Exclude the
    # low-prominence crests, plus decoration along the outside shoreline.
    if rise<89 or (p<199 and rise<110):continue
    if p<193 and not any(pts[j,3]>217 for j in neighbours):continue
    if p<202 and warm<6:continue
    if p<185 and (len(neighbours)<3 or min(dist[round(z),round(x)],6)<1.85):continue
    if n<=2 and p<202 and len(neighbours)<3:continue
    if (n==1 or n<3 and len(neighbours)>3) and any(j!=i and pts[j,2]>1 and np.linalg.norm([x,z]-pts[j,:2])<1.852 for j in neighbours):continue
    if n<5:
        around=sorted(((np.linalg.norm(pts[j,:2]-[x,z]),j) for j in neighbours if j!=i))
        if around:
            xx,zz=pts[around[0][1],:2]-[x,z]
            rot=math.degrees(math.atan2(zz,xx))
    a=int(round((rot+45)%90-45)) if n<5 else int(round(rot))
    out.append([round(float(x),1),round(float(z),1),a,int(n)])
print('Symbol candidates',len(peaks),len(out))
# Keep the rendered turns clear of bridge railings and nearby structures.
# These offsets refer to individual map points, independent of route order.
for point,turn in regions['roadClearance']:
    matches=[(path,i) for path in paths for i in range(1,len(path)) if path[i]==point]
    if len(matches)!=1:
        raise ValueError(f'Expected one road anchor for {point}, found {len(matches)}')
    path,i=matches[0]
    path[i:i+1]=turn
data={'coast':coast,'roads':paths,'traced':sum(row[0]>0 for row in roads),
      'bridges':bridges,'towns':labels,'houses':out}
save('assets/region.json',data)
