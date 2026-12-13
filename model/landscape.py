"""Blender authoring file for 富春画境. Run with Blender --background --factory-startup --python model/landscape.py."""
import math
from pathlib import Path
from random import Random
from math import sin,cos,pi,sqrt
import bpy
from mathutils import Vector, Matrix
import numpy as np

root=Path(__file__).resolve().parents[1]
out=root/'model'
cache=root/'.work'
cache.mkdir(exist_ok=True)
rng=Random(1347)
U=rng.uniform
R=rng.random
P=rng.choice
tau=pi*2
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='BLENDER_EEVEE'
sc.view_settings.view_transform='Standard'
sc.world=bpy.data.worlds.new('纸色')
sc.world.color=(.85,.80,.64)
def collection(name):
    c=bpy.data.collections.new(name)
    sc.collection.children.link(c)
    return c
ranges=collection('01  山形 · 冈峦')
strokes=collection('02  披麻皴 · 苔点')
woods=collection('03  林木 · 长松')
village=collection('04  山居 · 江村')
river=collection('05  舟楫 · 洲渚')
studio=collection('06  展读视点与光')
materials={}
def mat(key,density):
    m=bpy.data.materials.new(key)
    m.diffuse_color=(.84*(1-density)+.012,.746*(1-density)+.014,.58*(1-density)+.017,1)
    m.roughness=.94
    materials[key]=m
for k,a in [('Stone',.22),('Horizon',.27),('Scree',.32),('Cun',.49),('Pale',.285),('Moss',.72),('Bark',.84),('Spray',.66),('Needle',.87),('Copse',.68),('Distant',.48),('Plaster',.012),('Tile',.32),('Frame',.81),('Skiff',.91),('Reed',.61),('Jade',.06)]:
    mat(k,a)

def link(name,data,col,loc=(0,0,0)):
    obj=bpy.data.objects.new(name,data)
    col.objects.link(obj)
    obj.location=loc
    return obj

class Ink:
    def __init__(self):
        self.v=[]; self.f=[]; self.ids=[];self.mats=[]
    def face(self,m,*indices):
        if m not in self.mats:self.mats.append(m)
        self.f.append(indices);self.ids.append(self.mats.index(m))
    def patch(self,vs,m):
        n=len(self.v)
        self.v.extend(vs)
        self.face(m,*range(n,len(self.v)))
    def mesh(self,name,smooth=True):
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f)
        for k in self.mats:me.materials.append(materials[k])
        me.polygons.foreach_set('material_index',np.array(self.ids,dtype=np.int32))
        if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(self.f),dtype=bool))
        me.update()
        return me
    def rod(self,ps,radii,m,sides=4):
        # Varying cross-sections follow the stroke, including its back side.
        t=len(self.v)
        prev=None
        for i,p in enumerate(ps):
            v=Vector(ps[min(i+1,len(ps)-1)])-Vector(ps[max(0,i-1)])
            v.normalize()
            if prev is None:
                prev=Vector((0,1,0)) if abs(v.y)<.9 else Vector((1,0,0))
            right=v.cross(prev).normalized()
            up=right.cross(v)
            prev=up
            for a in range(sides):
                ang=tau*a/sides
                pt=Vector(p)+radii[i]*(cos(ang)*right+sin(ang)*up)
                self.v.append(tuple(pt))
                j=t+i*sides+a;h=t+i*sides+(a+1)%sides
                if i:self.face(m,j-sides,h-sides,h,j)
        self.face(m,*reversed(range(t,t+sides)))
        self.face(m,*range(len(self.v)-sides,len(self.v)))
    def bar(self,a,b,r,m='Frame',sides=4):
        self.rod([a,b],[r,r*.9],m,sides)
    def dab(self,x,y,z,w,d,h,m,slant=0):
        # A chisel tip, designed to read as one mark from a distance.
        i=len(self.v)
        self.v.extend([(x-w,y,z-slant*w),(x,y-d,z),(x+w,y,z+slant*w),(x,y+d,z),(x+.26*w,y,z+h),(x-.18*w,y,z-h*.6)])
        for j in range(4):
            a=i+j;b=i+(j+1)%4
            self.face(m,a,b,i+4);self.face(m,b,a,i+5)

# The five motifs run along the X axis, in reverse reading order. Y goes inland.
# Each peak has its own position, footprint, shoulders, orientation and summit shape.
# The cross-river distance cannot be measured from a multi-viewpoint handscroll.
peaks=[
 (57,22,30,28,35,-.3,2.1),(33,19,39,30,31,.20,1.8),(27,9,32,28,22,-.5,1.65),
 (13,3,23,23,23,.18,1.84),(17,-2,18,15,22,.26,1.8),
 (34,-10,10,18,17,-.3,1.7),(49,-20,10,19,19,.4,2.2),
 (19,-28,4.2,17,10,-.23,1.9),(-3,-12,3.7,32,14,-.09,1.91),
 (-23,-5,4.3,24,16,0,1.95),(-40,2,4.4,21,17,.4,1.9),
 (-16,52,5.3,46,12,.08,2.2),(-26,67,8,43,23,0,1.7),
 (-40,98,10,39,24,-.1,1.6),(5,96,9,27,32,.24,1.9),
 # Low wooded promontory, thin mudflats and leafless trees on the opposite bank
 (-91,18,6.1,22,23,-.34,1.93),(-104,14,4.2,24,13,-.28,1.8),
 (-87,7,2.9,26,21,-.7,1.66),(-108,1,1.85,27,6,.19,2.2),
 (-118,-19,1.55,26,9,-.12,2.2),(-136,-23,3.1,17,12,.14,2.1),
 (-162,4,11,28,21,.3,1.7),(-159,29,25,27,31,.55,1.75),
 (-166,56,20,22,27,-.25,1.5),(-99,106,5,55,18,.01,1.7),
 # Sloping ranges and close bank with tall pines
 (-186,14,17,22,21,.2,1.8),(-194,38,35,30,23,-.6,1.9),
 (-209,47,32,28,30,.1,1.6),(-227,60,23,29,22,-.1,1.6),
 (-248,87,14,38,23,-.4,1.5),(-192,0,4,26,13,.55,1.8),
 (-242,-21,3.6,24,13,.09,2.1),(-257,-21,4.8,21,11,.24,1.8),
 (-277,-15,5.3,21,13,-.3,2.1),(-230,-17,3.4,14,9,-.4,1.6),
 # Wide river, a tiny boat in front of the belt of distant trees
 (-294,2,4.2,18,13,-.18,2.1),(-307,-1,1.8,16,6,-.18,2.3),
 (-336,21,2.6,47,10,.09,1.8),(-366,18,3.2,37,11,.19,1.9),
 (-371,37,5,29,13,0,1.8),(-377,77,11,33,16,.5,1.8),(-347,83,6,25,19,-.19,1.7),
 # Last cliff, lower shoulder and intermittent headlands
 (-411,14,39,23,24,-.31,1.62),(-409,3,27,15,20,.03,1.5),
 (-403,-8,15,13,13,.1,1.6),(-400,-19,11,14,16,.14,1.66),
 (-427,-8,6,23,17,.36,1.8),(-438,-12,3.1,21,6,.1,1.91),
 (-395,22,4.1,23,18,.8,1.6),(-444,54,6,28,17,-.14,1.95),
 (-460,64,8,28,24,.06,1.5),(-431,77,11,28,21,.17,1.7)]
x0=-492;y0=-55;step=.48
X=np.arange(x0,105,step)
Y=np.arange(y0,156,step)
A,B=np.meshgrid(X,Y)
S=np.sin;C=np.cos
def warp(x,y):
    return (S(x*.19+y*.12)+.66*C(y*.47-x*.14)+.19*S(x*.77+y*.7)+.08*S(y*1.81+x*2.27))
a=A+1.12*warp(A,B)+1.4*S(B*.114+A*.06)
b=B+.92*warp(B,-A)+.96*C(A*.34+B*.15)
def field(peaks):
    h=np.full_like(A,-.7)
    for x,y,height,w,d,angle,power in peaks:
        left=max(0,int((x-max(w,d)-6-x0)/step)); right=int((x+max(w,d)+6-x0)/step)
        low=max(0,int((y-max(w,d)-6-y0)/step)); top=int((y+max(w,d)+6-y0)/step)
        ix=np.s_[low:top,left:right]
        u=a[ix]-x;v=b[ix]-y
        q=(u*cos(angle)+v*sin(angle))/w
        r=(-u*sin(angle)+v*cos(angle))/d
        rad=(q*q+r*r)**(.5*power)
        arch=np.maximum(1-rad,0)**1.68
        folds=1+(.056*S(q*11+r*6+x)+.025*C(r*15-q*26)+.011*S(q*47+r*25))*np.minimum(rad*3,1)
        f=(height+.7)*arch*folds-.7
        # Smooth saddle only at the intersection of overlapping ridges
        s=h[ix]
        h[ix]=np.maximum(s,f)+.23*np.maximum(0,1-np.abs(s-f)/1.08)**2*arch
    return h
Z=field(peaks)
Z+=np.clip(Z*.25+.13,0,1)*(.34*warp(A*1.42,B*1.36)+.14*warp(A*3,B*4))
Z+=.1*warp(A*.53,B*1.41)
# Weathered inlets cut further into the foot of the hills than at the crown.
Z+=np.clip((2.8-Z)/2.4,0,1)*np.clip((Z+.56)*2.8,0,1)*(.17*warp(A*1.77,B*2.55)+.11*warp(B*4.71,A*4.4))
# Small terraces for doorsteps, laid into the hills rather than floating over them
lots=[(-3,-9,4.6,2.6,.03),(2,-8,4,2.6,-.81),(.1,-4.2,3.4,2.1,-.16),
      (-37,-1,3.5,2.7,.99),(-32,-1,4.5,2.5,-.17),(-34,3,3.5,2.5,0),
      (-86,5,5.5,3.4,.15),(-91.4,6.8,4.4,3.1,1.12),(-95.1,10,4,3.1,-.64),
      (-100,10,4.6,3.5,.13),(-104,6,5.3,3,.32),(-95,4,3.6,2.3,.04),
      (-99,2,4,2.9,.52),(-110,9,3.7,2.6,-.31),(-224,-18,5.3,3.1,.63),
      (-391,13,3,2,-.16),(-387,13,4.3,2.5,.16),(-380,16,3.1,2.4,-.02)]
def H(x,y):
    i=(x-x0)/step;j=(y-y0)/step
    u=int(i);v=int(j);p=i-u;q=j-v
    return float((1-q)*((1-p)*Z[v,u]+p*Z[v,u+1])+q*((1-p)*Z[v+1,u]+p*Z[v+1,u+1]))
for x,y,w,d,r in lots:
    q=np.hypot((A-x)/(w*.69),(B-y)/(d*.81))
    Z+=(max(.78,H(x,y))-Z)*np.clip((1.36-q)*2.13,0,1)

def land(name,grid,xs,ys,key):
    h,w=grid.shape
    ids=np.arange(h*w,dtype=np.int32).reshape(h,w)
    mask=np.maximum.reduce((grid[:-1,:-1],grid[1:,:-1],grid[1:,1:],grid[:-1,1:]))>-.32
    sub=ids[:-1,:-1][mask]
    used=np.unique(np.concatenate([sub,sub+1,sub+w,sub+w+1]))
    remap=np.zeros(h*w,dtype=np.int32);remap[used]=np.arange(len(used))
    pts=np.column_stack((xs[used%w],ys[used//w],grid.ravel()[used]))
    faces=remap[np.stack([sub,sub+1,sub+w+1,sub+w],axis=1)]
    me=bpy.data.meshes.new(name)
    me.from_pydata(pts.tolist(),[],faces.tolist())
    me.materials.append(materials[key])
    me.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
    me.update()
    return link(name,me,ranges)
for i in range(5):
    l=[-492,-377,-274,-171,-60,105]
    li=np.searchsorted(X,l[i]);ri=np.searchsorted(X,l[i+1])+1
    land(['05 孤峰','04 平林','03 松岸','02 江村','01 剩山'][i],Z[:,li:ri],X[li:ri],Y,'Stone')
# Pale enclosing hills on both banks, outside the five hand-placed landforms
far=Ink()
for side in (-1,1):
    for j in range(2):
        path=[U(5,23) for k in range(52)]
        for i in range(510):
            x=-580+i*1.6
            q=(i%10)/10;t=i//10
            z=(path[t]*(1-q)+path[t+1]*q)+3*j+sin(x*.28)+.5*sin(.94*x)
            y=(115+j*31+6*sin(x*.18))*side
            for k in range(7):
                far.v.append((x,y+(k-3)*9,z*(1-abs((k-3)/3)**1.5)-.65+U(-.48,.48)))
                n=len(far.v)-1
                if k and i:far.face('Horizon',n-8,n-1,n,n-7)
link('天际 · 远岫',far.mesh('连岗'),ranges)

def slope(x,y):
    return H(x+.5,y)-H(x-.5,y),H(x,y+.5)-H(x,y-.5)
# Bundles of variably loaded brushstrokes follow the slope down to the river.
# Ribbon edges are individually fitted to the sculpted surface.
def trace(ink,x,y,theta,length,width,paint):
    vx,vy=cos(theta),sin(theta)
    count=int(length/.48)+1
    curl=U(-.33,.33);phase=U(0,6)
    for j in range(count):
        u=j/count
        ax,ay=slope(x,y)
        d=max(.23,math.hypot(ax,ay))
        vx,vy=.955*vx-.045*ax/d,.955*vy-.045*ay/d
        s=max(.35,math.hypot(vx,vy))
        vx/=s;vy/=s
        a=curl*u+.044*sin(j*.66+phase)
        nx,ny=vx*cos(a)-vy*sin(a),vx*sin(a)+vy*cos(a)
        x+=.48*nx;y+=.48*ny
        if H(x,y)<.32:break
        size=width*(.19+.81*sin(pi*u)**.62)*U(.6,1.17)
        n=len(ink.v)
        for k in [-1,1]:
            X1=x+ny*size*k;Y1=y-nx*size*k
            ink.v.append((X1,Y1,H(X1,Y1)+.035+.029*d))
        if j:ink.face(paint,n-2,n-1,n+1,n)

for i,(x,y,height,w,d,angle,power) in enumerate(peaks):
    ink=Ink()
    if height<3.3:continue
    for j in range(int(9+height*1.79)):
        th=U(-pi,.0) if R()<.69 else U(0,pi)
        r=U(.08,.63)
        px=x+cos(th)*w*r;py=y+sin(th)*d*r
        if H(px,py)<1:continue
        ax,ay=slope(px,py)
        th=math.atan2(-ay,-ax)+U(-.26,.26)
        for k in range(rng.randint(2,5)):
            side=U(-.87,.87)
            trace(ink,px+side*sin(th),py-side*cos(th),th+U(-.057,.057),
                  U(.26,.79)*min(w,d),U(.023,.083) if k else U(.095,.33),'Cun' if R()<.47 and k else 'Pale')
        if R()<.32 and height>6:
            for k in range(rng.randint(4,19)):
                tx=px+U(-1,1);ty=py+U(-1,1)
                size=U(.07,.25)
                ink.dab(tx,ty,H(tx,ty)+.035,size*U(.7,1.3),size,size*U(1,2),'Moss',U(-.5,.5))
    if ink.f:link('皴笔 %02d'%i,ink.mesh('随山势落笔'),strokes)

def boulder(x,y,z,size,ink):
    # Ring-built irregular outcrop with a few separate inked fissures
    count=7;loop=len(ink.v)
    r=U(.61,1.42);h=U(.46,1.28)
    for j in range(4):
        for k in range(count):
            a=k*tau/count;l=U(.82,1.16)*size*[.84,1,.76,.39][j]
            p=(x+l*cos(a)*r+size*j*.09,y+l*sin(a),z+size*h*([-.67,.08,.61,.94][j]+U(-.12,.12)))
            n=len(ink.v);ink.v.append(p)
            if j:
                t=loop+j*count+(k+1)%count
                ink.face('Scree',n-count,t-count,t,n)
    ink.face('Scree',*range(loop+21,loop+28))
    a=ink.v[loop+12];b=ink.v[loop+19];c=ink.v[loop+26]
    ink.rod([a,b,c],[size*.015,size*.037,.005],'Cun',3)
stone=Ink()
for x,y,size in [(33,18,2.3),(21,8,1.6),(9,-4,1.3),(5,-12,.8),(29,-15,1.4),(-31,-7,.9),(-84,13,1.6),(-101,-2,.8),(-171,19,1.6),(-233,-23,1.1),(-194,0,1.6),(-294,-5,.85),(-412,14,1.8),(-414,-8,1.46),(-399,-16,1.46),(-430,-10,1.1)]:
    for j in range(16):
        tx=x+U(-2.75,2.75)*size;ty=y+U(-1.35,1.35)*size
        if H(tx,ty)>.03:boulder(tx,ty,H(tx,ty)-size*.19,size*U(.32,1.1),stone)
for i in range(600):
    x=U(-458,53);y=U(-33,26)
    if -.15<H(x,y)<.43:
        for j in range(rng.randint(2,7)):
            a=x+U(-1.7,1.7);b=y+U(-.9,.9)
            boulder(a,b,H(a,b),U(.11,.57),stone)
link('石骨 · 矶岸',stone.mesh('峰石',False),ranges)

# Tree library. Linked Blender meshes become GPU instances in the web export.
def pine(seed,detail):
    ink=Ink()
    def needles(p,a,s):
        x,y,z=p
        for j in range(7):
            q=a+j*2.4
            r=U(.01,.87)*s
            tx=x+cos(q)*r;ty=y+sin(q)*r
            ink.dab(tx,ty,z+U(-.14,.12)*s,s*U(.22,.47),s*U(.3,.47),s*U(.13,.31),P(['Spray','Needle']),U(-.4,.4))
            if detail:
                for k in range(7):
                    t=U(0,tau); l=U(.12,.61)*s
                    pt=Vector((tx+cos(t)*l,ty+sin(t)*l,z+U(-.1,.1)*s))
                    v=Vector((cos(t)*.18,sin(t)*.18,U(.16,.53)))*s
                    h=Vector((sin(t),-cos(t),0))*U(.026,.068)*s
                    ink.patch([pt-h,pt+h,pt+v],P(['Spray','Needle','Needle']))
    # asymmetrical trunks, apical stubs and broken lower branches
    lean=U(-.17,.17); bend=U(-.057,.057)
    trunk=[]
    for j in range(14):
        t=j/13
        trunk.append(Vector((t*lean+bend*sin(t*4.6)+U(-.007,.007),.019*sin(seed+t*4.8),t)))
    ink.rod(trunk,[.0028+.012*(1-j/13)**.84 for j in range(14)],'Bark',6)
    if detail:
        for j in range(6):
            t=tau*j/6
            ink.rod([trunk[1],trunk[0]+Vector((.048*cos(t),.04*sin(t),.016)),trunk[0]+Vector((.096*cos(t),.093*sin(t),-.046))],[.017,.012,.001],'Bark')
        for i in range(3):
            ink.rod([p+Vector((0,-.017*(1-j/16),0)) for j,p in enumerate(trunk[:10])],[.003]*10,'Pale',3)
    for j in range(4,14):
        if j<7 and R()<.58:continue
        a=j*2.399+seed
        spread=U(.135,.28)*(1.22-(j/13)**5)
        base=trunk[j]
        d=Vector((cos(a),sin(a),0))
        side=Vector((-sin(a),cos(a),0))
        v=Vector((0,0,1))
        end=base+d*spread+v*U(.032,.09)
        elbow=base+d*spread*.36+side*U(-.023,.026)+v*U(-.009,.047)
        ink.rod([base,elbow,end-d*.027-v*.023,end],[.009,.006,.003,.001],'Bark',4)
        if j<6:continue
        for k in range(3 if detail else 1):
            branch=end if k==0 else elbow+side*(k-1.5)*spread*.97+d*spread*U(.22,.6)+v*U(.01,.06)
            if k:ink.rod([elbow,branch-v*.015,branch],[.0045,.003,.001],'Bark',3)
            needles(branch,a,U(.05,.091) if detail else U(.079,.13))
    return ink.mesh('长松 %d'%seed)

def copse(seed,kind):
    ink=Ink()
    m='Distant' if kind==0 else 'Bark'
    dx=U(-.14,.14)
    v=Vector((dx,0,1))
    ink.rod([(0,0,0),v*.5+Vector((.022,0,0)),v*.98],[.018,.013,.005],m,3)
    if kind==2:
        def twig(x,d,n):
            b=x+d
            ink.rod([x,b+Vector((.009,0,.01))],[.004*n,.001*n],m,3)
            if n>1:
                for i in [1,-1]:
                    t=U(0,tau)
                    twig(b,d*.49+Vector((cos(t),sin(t),U(-.1,.88)))*n*.025,n-1)
        for j in range(5):
            a=2.4*j+seed
            twig(v*(.34+j*.114),Vector((cos(a),sin(a),U(.48,1.55)))*.14,4)
    else:
        for i in range(7 if kind==0 else 16):
            a=i*2.4+seed
            z=U(.48,1)
            l=(1.26-z)*U(.12,.45)
            at=v*z+Vector((l*cos(a),l*sin(a),0))
            m='Distant' if not kind else P(['Spray','Spray','Needle'])
            ink.dab(*at,U(.075,.17),U(.08,.145),U(.046,.095),m,U(-.33,.39))
            if kind and i%3==0:ink.bar(v*(z-.18),at,.008,'Bark',3)
    return ink.mesh('林 %d · %d'%(kind,seed))

types=[[copse(i,j) for i in range(4)] for j in range(3)]+[[pine(i,j) for i in range(5)] for j in [False,True]]
def tree(x,y,h,kind):
    z=H(x,y)
    if z<.21:return
    if any(abs(a-x)<w*.68 and abs(b-y)<d*.72 for a,b,w,d,r in lots):return
    tr=link(['远树','杂树','寒林','杉松','长松'][kind],P(types[kind]),woods,(x,y,z-.11*h))
    width=U(.67,1.2)*h
    tr.scale=(width,width,h)
    tr.rotation_euler.z=U(0,tau)
def grove(x,y,w,d,n,low,high,kinds):
    for j in range(n):
        tree(x+U(-w,w),y+U(-d,d),U(low,high),P(kinds))
for x,y,w,d,num,size in [(-35,4,10,6,32,6),(-24,-10,7,3,24,5),(-8,-7,3,7,17,6),(8,-8,4,5,11,4),(36,-5,7,4,23,7),(50,-17,9,3,19,6),(25,12,3,4,16,3),(-92,14,12,5,59,7),(-85,2,4,6,21,6),(-105,11,8,3,22,5),(-102,2,4,3,14,4),(-144,-22,5,2,10,5),(-193,4,7,3,12,6),(-169,0,8,9,27,6),(-220,-17,5,3,11,4),(-297,2,4,3,10,7),(-371,23,18,4,50,6),(-388,11,4,3,9,6),(-397,4,4,4,17,7),(-418,-7,4,4,22,5)]:
    grove(x,y,w,d,num,size*.46,size,[1,1,3,3,2])
for x,y,w,d,n,h in [(-16,64,33,4,110,3.75),(-16,52,29,4,95,3),(-20,48,13,3,43,2.8),
                      (-344,19,36,4,130,6.2),(-354,26,23,5,61,4.5),(-331,17,18,4,47,5),(-221,40,31,5,43,2.8)]:
    grove(x,y,w,d,n,1.4,h,[0,0,1])
for x,y,height,w,d,*_ in peaks:
    if height>8:
        for j in range(5):
            a=U(-pi,.37);t=U(.13,.81)
            grove(x+w*t*cos(a),y+d*t*sin(a),U(.8,3.8),U(.6,1.9),rng.randint(3,11),.7,2.95,[0,1])
for x,y,h in [(-255,-21,12),(-253,-20,9),(-250,-19,14),(-248,-22,14),(-245,-22,9),(-237,-23,15),(-234,-24,13),(-233,-22,10),(-91,13,9),(-108,5,7),(-94,8,6),(14,-26,10),(16,-27,14),(19,-25,9),(-18,-15,7),(-21,-17,9),(35,-17,13),(32,-17,9),(-402,-6,8),(-399,-6,6),(-366,14,8),(-298,-2,10),(-289,3,7)]:
    tree(x,y,h,4)
grove(-118,-20,14,3,13,4,9,[2])
grove(-244,-24,11,2,8,3,6,[2])

def hut(x,y,w,d,angle):
    house=Ink()
    h=d*.54; ridge=h+d*.41
    for side in [-1,1]:
        l=side*w*.5
        house.patch([(l,-d*.5,-.43),(l,d*.5,-.43),(l,d*.5,h),(l,0,ridge),(l,-d*.5,h)],'Plaster')
        house.bar((l,-d*.5,h*.83),(l,d*.5,h*.83),.048)
        j=side*d*.5
        house.patch([(-w*.5,j,-.5),(w*.5,j,-.5),(w*.5,j,h),(-w*.5,j,h)],'Plaster')
        for k in range(5):
            a=w*(k/4-.5)
            house.bar((a,j,-.28),(a,j,h),.05)
            if k==4:continue
            b=a+w*.25
            z1=0 if k==2 else h*.34
            house.patch([(a+.1,j*1.01,z1),(b-.1,j*1.01,z1),(b-.1,j*1.01,h*.81),(a+.1,j*1.01,h*.81)],'Cun' if k!=2 else 'Bark')
            if k!=2:
                for n in range(1,4):
                    p=a+n*w/16
                    house.bar((p,j*1.03,z1),(p,j*1.03,h*.81),.024)
        house.bar((-w*.5,j,h*.85),(w*.5,j,h*.85),.05)
        def roof(u,v):
            return (u*w*.62,v*j*1.29,ridge-(ridge-h+.1)*v-.14*sin(pi*v)+.09*v*u**4)
        for k in range(4):
            for s in range(8):
                a=s/4-1;b=k*.25
                house.patch([roof(a,b),roof(a+.25,b),roof(a+.25,b+.25),roof(a,b+.25)],'Tile')
        for u in [-1,1]:
            house.rod([roof(u,i/4) for i in range(5)],[.05]*5,'Frame')
        house.rod([roof(i/4,1) for i in range(-4,5)],[.05]*9,'Frame')
        for i in range(-8,9):
            house.rod([roof(i/8,j/4) for j in range(5)],[.012]*5,'Cun',3)
    house.bar((-w*.64,0,ridge),(w*.64,0,ridge),.062)
    ob=link('山居',house.mesh('屋架 · 檩椽',False),village,(x,y,H(x,y)-.08))
    ob.rotation_euler.z=angle
for lot in lots:hut(*lot)
def boat(x,y,scale,angle):
    g=Ink()
    def hull(t,v,sgn):
        return (4*t,sgn*(.88-.705*t*t)*(.51+.49*v),-.16+.48*v+.56*t**4)
    for i in range(-8,8):
        a=i/8;b=a+.125
        for side in [-1,1]:
            g.patch([hull(a,0,side),hull(b,0,side),hull(b,1,side),hull(a,1,side)],'Skiff')
            g.bar(hull(a,1,side),hull(b,1,side),.045,'Bark')
        g.patch([hull(a,.52,-1),hull(b,.52,-1),hull(b,.52,1),hull(a,.52,1)],'Tile')
        g.bar(hull(a,.65,1),hull(a,.65,-1),.048,'Frame')
    for end in [-1,1]:
        g.patch([hull(end,0,1),hull(end,0,-1),hull(end,1,-1),hull(end,1,1)],'Skiff')
    # bent knee, sleeve, oval head, bamboo hat and fine line, at the scale of the vessel
    g.rod([(-.43,.04,.2),(-.52,.04,.62),(-.64,.04,1.02),(-.79,.04,1.16)],[.51,.36,.31,.12],'Plaster',8)
    g.rod([(-.45,.04,.24),(-1.15,0,.57),(-1.38,0,.24)],[.38,.25,.13],'Bark',6)
    g.rod([(-.78,0,1.04),(-.84,0,1.29),(-.83,0,1.53)],[.128,.2,.16],'Frame',8)
    for s in [-1,1]:
        g.rod([(-.61,.23*s,.96),(-.84,.28*s,.66),(-1.37,.17*s,.92)],[.157,.23,.09],'Tile',6)
    g.rod([(-.84,0,1.42),(-.83,0,1.49),(-.8,0,1.74)],[.54,.55,.06],'Cun',14)
    g.rod([(-1,-.15,.75),(-3,-.24,1.63),(-5.2,-.29,2.04),(-6.1,-.34,2.05)],[.038,.026,.02,.013],'Frame')
    g.bar((-6.1,-.34,2.05),(-6.48,-.34,0),.009)
    ob=link('独钓',g.mesh('渔舟 · 钓者'),river,(x,y,0))
    ob.rotation_euler.z=angle
    ob.scale=(scale,)*3
boat(-333,-12,.66,-.05)
boat(-212,-6,.57,.22)
boat(-241,17,.48,.08)

# Additional short horizontal marks and angular banks at water level.
rng.seed(1821)
bank=Ink()
def shore_stroke(x,y,l,b,m,above):
    n=max(int(l/.47),4)
    drift=U(-.125,.125)
    for k in range(n+1):
        t=k/n
        j=len(bank.v)
        for sign in [-1,1]:
            tx=x+t*l
            ty=y+t*l*drift+sign*sin(pi*t)*U(.45,1.1)*b
            bank.v.append((tx,ty,max(0,H(tx,ty))+.047+above))
        if k:bank.face(m,j-2,j-1,j+1,j)
for i in range(1730):
    x=U(-456,58);y=U(-35,34)
    if not .01<H(x,y)<2.4:continue
    for j in range(rng.randint(1,6)):
        a=x+U(-1.8,1.8);b=y+U(-1,1)
        shore_stroke(a,b,U(1,7),U(.08,.41),P(['Pale','Pale','Cun']),.011*j)
    if R()<.45:
        for k in range(6):
            tx=x+U(-2.7,2.7);ty=y+U(-.75,.75)
            if H(tx,ty)>.04:
                boulder(tx,ty,H(tx,ty)-.15,U(.21,.73),bank)
    if R()<.52:
        for k in range(26):
            tx=x+U(-1,1)*2.4;ty=y+U(-.41,.41)
            z=H(tx,ty)
            if z<.02:continue
            t=U(.2,1.25)
            bank.dab(tx,ty,z+t*.33,.105,.113,t*.62,P(['Cun','Moss','Spray']),U(-.33,.33))
            bank.dab(tx-U(.01,.15),ty,z+.28*t,U(.14,.29),.17,.12,'Spray')
for ob in woods.objects:
    x,y,z=ob.location
    size=ob.scale.z
    if size<2.5 or y>33 or z>6:continue
    for j in range(4):
        tx=x+U(-.11,.11)*size;ty=y+U(-.12,.12)*size
        shore_stroke(tx-.1*size,ty,U(.2,.66)*size,U(.07,.24)*size,'Pale',.008*j)
for x,y,w,d,_ in lots:
    for i in range(6):
        shore_stroke(x+U(-w,.2),y+U(-d,-.41*d),U(w*.5,w*1.32),U(.045,.25),P(['Pale','Cun']),.012*i)
link('浅渚 · 水岸横笔',bank.mesh('浅汀 · 碎石与芦荻'),strokes)
for x,y,w,d,num,h in [(-17,-2,8,1.4,19,3.8),(-5,-13,8,1.3,16,3.4),(8,-11,3,5,18,4.1),(-22,-13,9,2.3,27,3),(30,-15,13,2,26,3.4),(-106,6,8,4,23,3.7),(-91,2,8,3,19,3.3),(-119,-17,9,2,14,3.6),(-239,-25,11,1,10,3.5),(-360,12,14,5,28,2.9),(-315,15,12,1,31,2.5),(-399,6,5,4,17,3.4),(-420,-3,7,3,16,4.3)]:
    grove(x,y,w,d,num,h*.3,h,[1,0,0,1,2])
# Darker, broken bands of scrub, most apparent on the shoulders of the first and last peaks.
rng.seed(1350)
for x,y,w,d,n,h in [(32,17,5,2,27,2.1),(27,9,3,2,22,2.2),(23,4,4,2,11,2.6),
                    (15,1,4,1,21,1.9),(9,-6,3,2,16,2.5),(3,-12,3,.7,15,2.7),
                    (27,-16,4,1,13,4.7),(8,-18,5,2,20,3),(-411,12,3,1,28,2),
                    (-407,0,2,1,23,2.3),(-404,-7,4,1,32,3.4),(-418,-3,6,1,25,3.8),
                    (-395,-15,4,2,22,2.6),(-433,-6,3,2,15,4.6),(-402,2,2,2,26,3)]:
    grove(x,y,w,d,n,h*.35,h,[0,1,1,3])
# Shorter, drier strokes between the large sweeping ones, laid in irregular groups.
detail=Ink()
for x,y,height,w,d,angle,power in peaks:
    if height<11:continue
    for i in range(round(height*1.65)):
        t=U(-pi,pi*.12)
        r=U(.13,.89)
        px=x+w*cos(t)*r;py=y+d*sin(t)*r
        if H(px,py)<1:continue
        ax,ay=slope(px,py)
        angle=math.atan2(-ay,-ax)+U(-.34,.34)
        for k in range(rng.randint(3,8)):
            side=U(-1.4,1.4)
            trace(detail,px+side*sin(angle),py-side*cos(angle),angle+U(-.2,.2),U(1.4,6.8),U(.037,.17),P(['Pale','Pale','Cun']))
# Lateral accents stop at the banks. A sparse wake helps locate the little skiff.
for x,y,r in [(-333,-12,1),(-212,-6,.75),(-241,17,.66)]:
    for k in range(17):
        tx=x+U(-6,4)*r;ty=y+U(-1.7,.72)*r
        length=U(.4,3.6)*r
        d=U(.012,.041)
        detail.patch([(tx,ty,.006),(tx+.62*length,ty-d,.006),(tx+length,ty,.006),(tx+.39*length,ty+d,.006)],'Pale')
link('复笔 · 干皴与水痕',detail.mesh('宿墨'),strokes)
# Rebuild just the first reach separately, keeping the other four stations reproducible.
sheng_source=out/'sheng.py'
exec(compile(sheng_source.read_text(encoding='utf-8-sig'),str(sheng_source),'exec'))
# Animated shader in the viewer replaces this water surface, which stays editable in Blender.
water=Ink()
water.patch([(-820,-570,0),(420,-570,0),(420,570,0),(-820,570,0)],'Jade')
link('富春江',water.mesh('水面'),studio)
sun=link('侧光',bpy.data.lights.new('日','SUN'),studio)
sun.data.energy=2.1
sun.rotation_euler=(.38,-.53,-.2)
for i,(x,y,z) in enumerate([(8,0,18),(-106,6,8),(-226,0,13),(-337,4,6),(-413,4,14)]):
    cam=link('展读视点 %d'%(i+1),bpy.data.cameras.new('视点'),studio,(x,y-119,z+42))
    if not i:cam.location=eye
    cam.rotation_euler=(Vector((x,y,z))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=39
    if not i:
        sc.camera=cam
        cam.data.sensor_fit='VERTICAL'
        cam.data.sensor_height=24
        cam.data.lens=24/(2*math.tan(math.radians(14.5)))
    mark=sc.timeline_markers.new(cam.name,frame=i*50+1)
    mark.camera=cam
sc.render.resolution_x=2890;sc.render.resolution_y=1800
sc.render.resolution_percentage=100
sc.frame_set(1)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.clip_end=2000
            sp.overlay.show_overlays=False
            sp.shading.color_type='MATERIAL'
            sp.region_3d.view_perspective='CAMERA'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Fuchun.blend'),compress=True)
ground.data.materials[0]=materials["Sheng"]
bpy.context.view_layer.update()
for o in sc.objects:
    o.select_set(o.type=='MESH' and studio not in o.users_collection[:])
bpy.ops.export_scene.gltf(filepath=str(cache/'river.glb'),export_format='GLB',use_selection=True,
    export_yup=True,export_texcoords=False,export_normals=True,export_tangents=False,export_animations=False,
    export_cameras=False,export_lights=False,export_apply=False)
print('EXPORTED',len(bpy.data.meshes),'meshes,',len(sc.objects),'objects')
