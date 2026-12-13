"""The first reach. Coordinates (u,v) are measured from the top left of the
1445 x 900 painted field in the Shengshan scan, x=405.5 on the long sheet.
Executed in the author's Blender scene by landscape.py.
"""
import bmesh
from mathutils.bvhtree import BVHTree
bpy.context.view_layer.update()
# Retain the other landscapes and all of their individual trees.
for obj in list(sc.objects):
    if obj.type!='MESH':continue
    bb=[obj.matrix_world@Vector(v) for v in obj.bound_box]
    cut=-67.0 if obj.name.startswith('天际') else -60.
    if max(v.x for v in bb)<cut:continue
    if min(v.x for v in bb)>cut or obj.name.startswith('01 剩山'):
        bpy.data.objects.remove(obj,do_unlink=True)
    else:
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        drop=[v for v in bm.verts if v.co.x>=cut and (not obj.name.startswith('天际') or v.co.y>0)]
        bmesh.ops.delete(bm,geom=drop,context='VERTS')
        bm.to_mesh(obj.data);bm.free()
for data in list(bpy.data.meshes):
    if not data.users:bpy.data.meshes.remove(data)
rng.seed(1269)
shan=collection('07  剩山 · 分岭与横汀')
brush=collection('08  剩山 · 披麻与破墨')
forest=collection('09  剩山 · 古松与杂木')
hamlet=collection('10  剩山 · 山房与曲径')
mat('Sheng',.21)
mat('Raw',.34)
mat('Bough',.72)
mat('Cluster',.55)
mat('Filament',.81)
mat('Crease',.57)
mat('Vein',.39)
mat('Granite',.26)
mat('Speck',.74)
p0=math.radians(18)
sn,cs=sin(p0),cos(p0)
eye=Vector((8,-120*cs,18+120*sn))
focal=450/math.tan(math.radians(14.5))
def inverse(u,v,y):
    q=(v-450)/focal
    z=18-(sn*y+q*(120+cs*y))/(cs-sn*q)
    depth=120+y*cs-(z-18)*sn
    return 8+(u-722.5)*depth/focal,y,z
def project(x,y,z):
    depth=120+y*cs-(z-18)*sn
    return 722.5+(x-8)*focal/depth,450-focal*(y*sn+(z-18)*cs)/depth
x0=-115;y0=-58;step=.32
X=np.arange(x0,108,step);Y=np.arange(y0,173,step)
A,B=np.meshgrid(X,Y)
Z=np.full_like(A,-.95)
clip=lambda t:np.clip(t,0,1)
# Each crest is a space curve with a rising front, a saddle and a separate back.
# The near summit interrupts the profile of the one behind it.
def ridge(nodes,front,back,exponent=1.85,rough=.32,swing=0):
    global Z
    xx,yy,zz=np.array([inverse(*pt) for pt in nodes]).T
    assert np.all(np.diff(xx)>0),xx
    wx=A+rough*(.66*warp(A*.9,B*.7)+.2*warp(B*1.4,A*2))
    z=np.interp(wx,xx,zz,left=-2,right=-2)
    y=np.interp(wx,xx,yy)+rough*warp(B,A*.44)
    d=B-y
    wid=np.where(d<0,front,back)
    q=d/wid
    if swing:
        wx=wx+swing*q*np.sin(A*.096+B*.026)
        z=np.interp(wx,xx,zz,left=-2,right=-2)
    q+=rough*.048*warp(A*.76,B*.74)*np.minimum(abs(q)*3,1.)
    roll=clip(1-np.abs(q)**exponent)**1.67
    fold=(.048*S(wx*1.5+B*.33)+.048*C(wx*.64+B*.38)+.02*S(wx*2.04+B*.8))*clip(1.9*abs(q))
    z=(z+.95)*roll*(1+rough*fold)-.95
    Z=np.maximum(Z,z)+.28*clip(1-abs(Z-z)/1.45)**2*clip(z*.41)
# Mountain behind the long blank stretch of water, then the three narrow terraces.
ridge([(-100,324,119),(15,270,121),(42,280,123),(94,233,124),(150,221,126),
 (208,247,128),(247,230,128),(301,187,132),(343,177,135),(392,174,136),
 (413,170,134),(441,198,131),(462,204,129),(498,204,126),(538,224,125),
 (590,224,123),(637,198,121),(704,202,119),(794,212,119),(892,257,122),(1050,355,122)],38,29,1.7,.51)
ridge([(-100,385,95),(135,354,95),(250,307,98),(447,277,95),(504,268,97),
 (594,288,96),(668,303,98),(766,267,99),(965,290,103),(1050,375,110)],19,18,2,.36)
ridge([(80,391,81),(267,363,83),(407,329,85),(467,305,84),(580,332,86),(745,344,87),(960,380,84)],14,10,1.75,.36)
ridge([(187,420,68),(291,393,68),(435,371,70),(554,359,71),(647,381,71),(864,412,70)],9,8,1.84,.34)
# High broken crown, the cut rock above it continues beyond the picture.
ridge([(361,557,21),(546,415,21),(747,308,22),(833,260,22),(915,206,23),
 (976,163,25),(1001,97,27),(1016,57,28),(1024,1,28),(1104,-21,27),
 (1170,-10,26),(1206,12,25),(1237,41,25),(1291,68,23),(1304,113,23),
 (1352,157,24),(1400,221,25),(1485,302,28),(1645,474,35),(1732,596,35)],32,34,1.96,.81,6)
ridge([(535,602,14),(650,441,12),(798,334,10),(908,261,10),(964,213,10),
 (1033,192,11),(1084,204,10),(1135,219,9),(1171,232,9),(1226,304,9),
 (1279,437,9),(1386,533,7),(1525,649,6)],28,21,1.7,.75,4)
# The large, almost unpainted rock face over the houses. Its left shoulder
# descends through a succession of knolls rather than a cone.
ridge([(182,706,1),(347,570,3),(459,512,5),(555,465,4),(631,414,4),
 (695,351,5),(733,317,4),(783,293,4),(825,295,4),(869,335,3),(923,430,3),
 (977,516,2),(1051,577,3),(1143,661,3),(1328,696,2)],18,19,1.66,.81,3.4)
ridge([(316,721,-3),(456,580,-4),(532,511,-4),(604,474,-3),(682,399,-3),
 (744,367,-3),(787,358,-3),(831,359,-3),(857,385,-3),(910,466,-4),
 (984,581,-5),(1062,637,-5),(1204,733,-5)],14,15,1.81,.68,-2.8)
# Shore, the left hamlet and the terrace above it.
ridge([(-280,718,7),(-31,624,9),(80,608,8),(185,625,10),(284,612,10),(392,555,12),
 (552,559,10),(615,628,9),(675,674,8)],15,17,2,.46)
ridge([(-222,875,-11),(-67,738,-10),(74,705,-11),(167,688,-10),(250,662,-9),
 (295,661,-9),(371,679,-10),(435,720,-10),(547,694,-9),(668,689,-10),
 (754,703,-10),(864,745,-10),(922,840,-11)],17,19,1.89,.4)
ridge([(-187,923,-18),(-18,810,-19),(156,784,-21),(250,773,-21),(394,802,-21),
 (519,809,-19),(614,831,-19),(691,886,-19)],8,11,1.58,.33)
# Front spur: dark horizontal band, pale face, erratic stone, and a lower ledge.
ridge([(565,874,-19),(678,765,-19),(762,713,-19),(880,621,-19),
 (945,584,-19),(1005,559,-18),(1086,580,-18),(1145,636,-18),(1220,661,-18),
 (1346,701,-19),(1514,673,-19),(1629,800,-19),(1740,898,-19)],16,12,1.96,.6,1.6)
ridge([(666,992,-30),(728,892,-30),(809,802,-29),(924,745,-28),(1019,687,-26),
 (1091,699,-26),(1183,765,-26),(1306,806,-27),(1459,771,-26),(1616,880,-26),
 (1857,1037,-25)],16,17,1.61,.58,2.3)
# Minor erosion, washouts, and broken lips above the water line.
Z+=clip((Z+.3)*1.3)*(.21*warp(A*1.6,B*1.8)+.092*warp(B*3.5,A*2.8)+.045*warp(A*5.1,B*6.7))
Z+=clip((Z+.54)*2)*clip((2.5-Z)*.48)*(.175*warp(B*2,A*2.3)+.19*S(A*.75+B*.26))
# Soften the remote ends of the land and blend adjacent rock lobes.
edge=clip((A+60+54*clip((B-55)/29)+1.1*warp(A*.46,B*.52))/11)*clip((99-A)/14)*clip((171-B)/13)
Z=(Z+.95)*(edge**2*(3-2*edge))-.95
for _ in range(10):
    Z=(4*Z+np.roll(Z,1,axis=0)+np.roll(Z,-1,axis=0)+np.roll(Z,1,axis=1)+np.roll(Z,-1,axis=1))/8
Z+=clip(Z*.5)*(.094*warp(A*1.64,B*1.3)+.046*warp(A*4,B*2))
def build_terrain():
    ob=land('剩山 · 起伏四叠',Z,X,Y,'Sheng')
    return ob,BVHTree.FromPolygons([v.co for v in ob.data.vertices],[p.vertices[:] for p in ob.data.polygons])
# Broaden the spur under the cottages. Leave a shallow walkable concavity
# leading around the rock, then lift a narrow shelf for the doorways.
bench=clip((9.-abs(A-1.5))/4.8)*clip((B+21)/5.)*clip((-5.-B)/3.1)
apron=np.interp(B,[-22,-19,-17,-15,-13.2,-11.5,-9.5,-7,-5],[1,2.6,4,5.45,6.8,7.15,8.44,12.3,17])
Z+=bench*(apron+.11*warp(A,B)-Z)
# A shelf for each small cluster. Door sills sit on the rock rather than inside it.
lots=[(-43.42,8.95,3.42,2.1,.15),(-40.10,5.05,3.43,2.05,-.16),
      (-37.83,8.03,3.28,2.12,.14),(-34.42,9.38,3.03,2.1,.39),
      (1.28,-11.48,3.39,1.99,.11),(3.84,-9.75,2.93,1.74,-.28)]
for x,y,w,d,r in reversed(lots):
    q=np.hypot((A-x)/(w*.84),(B-y)/(d*.86))
    base=H(x,y) if x<0 else (7.11 if x<2 else 8.13)
    Z+=(base-Z)*clip((1.54-q)*1.92)
for x,y,w,d,r in lots:
    hut(x,y,w,d,r)
    ob=village.objects[-1]
    village.objects.unlink(ob);hamlet.objects.link(ob)
ground,tree_bvh=build_terrain()
def hit(u,v):
    ray=(Vector(inverse(u,v,0))-eye).normalized()
    p=tree_bvh.ray_cast(eye,ray,325)[0]
    if p and p.z>.012:return p
# Measured brush runs. Each strip sits on a physical face of the mesh.
# Track small deviations in the dark mark of the original along its normal.
image0=bpy.data.images.load(str(root/'public/art/sheng0.webp'))
image0.pack()
rgba=np.empty(1800*900*4,dtype=np.float32)
image0.pixels.foreach_get(rgba)
grey=np.sqrt(rgba.reshape((900,1800,4))[::-1,405:,:3].mean(2).clip(0,1))
def ink_at(u,v):
    return grey[min(max(int(v),0),899),min(max(int(u),0),1394)]
def interp_curve(nodes,rate=3):
    pts=[Vector(pt) for pt in nodes]
    for i in range(1,len(pts)):
        a,b,c,d=pts[max(0,i-2)],pts[i-1],pts[i],pts[min(i+1,len(pts)-1)]
        count=max(3,int((b-c).length/rate))
        for j in range(count):
            t=j/count
            yield b+(.5*t)*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-3*c+d-a)))
    yield pts[-1]
cu=Ink()
def brushline(path,width,pig,offset):
    pv=None;curve=list(interp_curve(path,3.35))
    phase=U(-3,3);curl=U(-.023,.023)
    for k,pt in enumerate(curve):
        q=k/(len(curve)-1)
        dx,dy=(curve[min(k+1,len(curve)-1)]-curve[max(0,k-1)]).normalized()
        shift=offset*(1+sin(q*3.1)*.24)+1.2*sin(phase+q*7)+k*curl
        x,y=pt.x-shift*dy,pt.y+shift*dx
        shift=min([-1.85,-.94,0,.94,1.85],key=lambda s:ink_at(x-s*dy,y+s*dx)+.016*abs(s))
        x-=dy*shift;y+=dx*shift
        p=hit(x,y)
        if not p:pv=None;continue
        if (p.y>59 and y>440) or (abs(p.x-1.5)<5 and -23<p.y<-9):pv=None;continue
        val=ink_at(x,y)
        r=width*(.12+sin(pi*q)**.58)*U(.6,1.14)*max(.4,min(1.4,2.-val*2.08))
        gx,gy=slope(p.x,p.y)
        normal=Vector((-gx,-gy,1)).normalized()
        ray=(p-eye).normalized()
        side=Vector((-dy,.0,-dx))
        # Pull the transverse stroke axis back to the tangent plane. A screen
        # horizontal stroke needs depth variation to stay wide on the rocks.
        right=(side-ray*(normal.dot(side)/min(-.155,normal.dot(ray)))).normalized()*r*1.52
        n=len(cu.v)
        for s in [-1,1]:
            v=p+right*s
            v.z=H(v.x,v.y)+.071
            cu.v.append(v)
        if pv and (pv-p).length<1.26:
            cu.face(pig,n-2,n-1,n+1,n)
        pv=p
paths=[
 [(974,140),(1047,111),(1110,80),(1184,73),(1263,102),(1332,164),(1401,312)],
 [(1004,203),(1080,150),(1136,109),(1197,95),(1249,117),(1332,199),(1425,389)],
 [(1057,213),(1101,172),(1149,147),(1183,142),(1233,160),(1290,232),(1347,361),(1363,440)],
 [(1104,195),(1138,169),(1194,158),(1255,219),(1300,316),(1331,420)],
 [(957,219),(1028,194),(1094,219),(1153,250),(1207,311),(1245,409)],
 [(995,231),(1053,226),(1125,259),(1194,332),(1235,432),(1249,480)],
 [(1130,218),(1163,234),(1208,284),(1244,357),(1268,444)],
 [(887,293),(945,273),(1016,292),(1082,368),(1140,468),(1206,609)],
 [(901,312),(945,313),(1004,353),(1055,432),(1083,498)],
 [(828,333),(871,342),(918,387),(949,451),(991,521)],
 [(896,350),(934,394),(969,441),(979,508)],
 [(442,546),(531,488),(602,434),(677,378),(745,342),(804,328),(866,368),(930,453)],
 [(534,501),(624,431),(682,385),(748,359),(805,354),(853,371),(892,427),(921,502)],
 [(576,539),(651,435),(729,384),(790,383),(849,412),(888,498),(896,551)],
 [(595,584),(646,472),(684,430),(741,408),(781,414),(842,459),(871,524)],
 [(619,589),(645,509),(689,459),(752,441),(817,460),(869,534),(876,566)],
 [(631,581),(666,509),(716,470),(765,470),(807,490)],
 [(840,493),(850,523),(874,556)],
 [(607,483),(572,544),(527,591),(495,659)],
 [(587,432),(514,478),(484,510),(457,584),(425,623)],
 [(778,761),(872,698),(961,660),(1030,650),(1118,672),(1209,722)],
 [(884,725),(969,693),(1042,693),(1134,731),(1188,792)],
 [(808,793),(896,798),(994,841),(1057,888)],
 [(975,774),(1023,792),(1074,819),(1102,854)],
 [(227,322),(326,292),(483,268),(555,270),(628,298)],
 [(207,383),(326,367),(487,352),(613,366)],
 [(105,342),(253,307),(318,306),(434,280)],
 [(36,819),(79,799),(161,786),(226,795)],
 [(301,810),(414,778),(513,780),(610,745)]]
for path in paths:
    brushline(path,U(.072,.16),'Crease',0)
    for k in range(rng.randint(5,10)):
        brushline(path,U(.022,.091),P(['Vein','Vein','Crease']),U(-13,13))
link('长皴 · 依原卷行笔',cu.mesh('山石弧线'),brush)

# Tangent-field strokes grow around both shoulders and the shaded reverse.
short=Ink()
for i in range(1290):
    px=U(-49,75);py=U(-34,65)
    h=H(px,py)
    if h<1.2 or (abs(px-1)<9 and py<-9):continue
    ax,ay=slope(px,py)
    angle=math.atan2(-ay,-ax)+U(-.29,.29)
    if py<2 and R()<.52:continue
    for k in range(rng.randint(2,6)):
        s=U(-.7,.7)
        trace(short,px+s*sin(angle),py-s*cos(angle),angle+U(-.095,.095),U(1.7,9.1),
              U(.024,.09) if k else U(.09,.23),P(['Crease','Vein','Vein']))
link('短皴 · 阴坡与转折',short.mesh('复笔'),brush)

# The split capstones at the crown, the ledge above the cottages and the lone erratic.
rock=Ink()
for u,v,r,n in [(1051,37,2.6,12),(1130,11,2.7,9),(1262,66,2.25,8),(1012,94,1.7,7),
 (1310,116,1.6,6),(778,394,.98,5),(615,499,1.13,6),(711,599,1.72,8),(801,335,1.5,10),
 (995,566,1.97,6),(1020,755,1.35,6),(1155,231,.83,6),(744,616,.83,9),(864,777,.54,9),
 (479,660,.52,8),(558,748,.74,9),(590,738,.65,5),(236,803,.69,7),(312,811,.59,9),
 (1286,673,1.2,6),(1213,856,1.4,12),(988,626,.9,7)]:
    p=hit(u,v)
    if not p:continue
    for i in range(n):
        x,y=p.x+U(-1.5,1.5)*r,p.y+U(-1,1)*r
        s=r*(U(.22,.76) if i else 1)
        boulder(x,y,H(x,y)-s*.18,s,rock)
for i in range(510):
    x=U(-52,72);y=U(-40,54)
    if -.16<H(x,y)<.64 or (y>20 and H(x,y)>8 and R()<.14):
        for j in range(rng.randint(4,12)):
            tx,ty=x+U(-2,2),y+U(-1.42,1.42)
            boulder(tx,ty,H(tx,ty)-.08,U(.15,.69),rock)
link('矾头 · 峰巅石骨',rock.mesh('乱石',False),shan)
dots=Ink()
for i in range(250):
    x=U(-28,58);y=U(-36,35)
    if H(x,y)<4:continue
    ax,ay=slope(x,y)
    a=math.atan2(-ay,-ax)+U(-.72,.72)
    r=U(.06,.19)
    for j in range(rng.randint(5,19)):
        x+=U(.1,.46)*cos(a)+U(-.22,.22);y+=U(.1,.46)*sin(a)+U(-.22,.22)
        if H(x,y)>.15:
            dots.dab(x,y,H(x,y)+.05,r*U(.75,1.7),r,r*U(.65,1.6),P(['Speck','Crease','Vein']),U(-.45,.45))
link('苔点 · 聚散',dots.mesh('点苔'),brush)

# Pines: narrow bark strips, torn low limbs, secondary forks and fine radiating
# sprays. Each template has a different silhouette, all visible from above.
def old_pine(seed,near):
    g=Ink()
    up=Vector((0,0,1))
    tilt=U(-.075,.08);bend=U(-.033,.031)
    def along(t):
        return Vector((tilt*t+bend*sin(5.5*t),.026*sin(4*t),t))
    stem=[along(j/18)+Vector((U(-.0033,.0033),U(-.003,.003),0)) for j in range(19)]
    def radius(t):return .002+.012*(1-t)**.83+.007*max(0,1-10*t)
    g.rod(stem,[radius(j/18) for j in range(19)],'Bough',7)
    for j in range(6 if near else 3):
        a=j*2.52
        outward=Vector((cos(a),sin(a),0))
        g.rod([along(.093),outward*.036+up*.038,outward*.08-up*.03,outward*.112-up*.124],
              [.015,.012,.006,.0006],'Bough',4)
        if near:
            ps=[v+outward*radius(k/18)*1.01 for k,v in enumerate(stem[:13])]
            g.rod(ps,[U(.0013,.0022) for v in ps],'Raw' if j%2 else 'Filament',3)
    def fan(p,a,size):
        d=Vector((cos(a),sin(a),0))
        side=Vector((-sin(a),cos(a),0))
        for i in range(3 if near else 2):
            t=p+d*size*U(-.26,.6)+side*U(-.57,.59)*size
            g.bar(p,t,.0016,'Bough',3)
            g.dab(*t,size*U(.11,.26),size*U(.12,.32),size*.095,P(['Cluster','Filament']),U(-.25,.25))
            for k in range(32 if near else 11):
                q=U(-1.84,1.84)
                direction=d*cos(q)+side*sin(q)
                b=t+direction*U(.0,.077)*size
                h=direction*U(.36,1.06)*size+up*size*U(.11,.54)
                axis=(side*cos(q)-d*sin(q))*size*U(.017,.038)
                c=b+h*.51+up*U(-.046,.047)*size
                g.patch([b,c-axis,b+h,c+axis],P(['Cluster','Filament','Filament','Raw']))
    for j in range(4,19):
        a=j*2.403+seed+U(-.34,.34)
        t=j/18
        out=Vector((cos(a),sin(a),0))
        across=Vector((-sin(a),cos(a),0))
        start=stem[j]
        if j<8 and R()<.71:
            g.rod([start,start+out*.028+up*.012,start+out*.053-up*.009],
                  [.006,.003,.001],'Bough',4)
            continue
        span=U(.125,.247)*(1-.74*t**6)
        elbow=start+out*(span*.41)+up*U(-.037,.044)
        crown=elbow+out*span*.59+across*U(-.08,.08)+up*U(.026,.074)
        g.rod([start,elbow,crown-out*.026-up*.009,crown],[.008,.005,.003,.001],'Bough',4)
        fan(crown,a,U(.044,.079))
        for k in range(2 if near else 1):
            u=elbow.lerp(crown,U(.01,.66))
            v=u+across*span*(1 if k else -1)*U(.19,.68)+up*U(.01,.063)+out*U(.02,.06)
            g.rod([u,v-up*.019,v],[.004,.0026,.0009],'Bough',3)
            fan(v,a+(-1 if k else 1),U(.03,.067))
    return g.mesh('松 · 针簇 %d'%seed)
heroes=[old_pine(i,True) for i in range(6)]
pines=[old_pine(i,False) for i in range(7)]
def plant(x,y,h,group,angle=None):
    if not x0+1<x<X[-2] or not y0+1<y<Y[-2]:return
    if H(x,y)<.11 or any(abs(ax-x)<w*.64 and abs(ay-y)<d*.64 for ax,ay,w,d,r in lots):return
    if x>-45 and y<19 and (group is types[0] or group is types[1]):group=sprays[:4]
    template=P(group)
    obj=link('剩山 · '+template.name,template,forest,(x,y,H(x,y)-h*.06))
    size=U(.73,1.19)*h
    obj.scale=(size,size,h)
    obj.rotation_euler.z=U(0,tau) if angle is None else angle
def on_paper(u,v,length,group):
    p=hit(u,v)
    if not p:return
    h=inverse(u,v-length,p.y)[2]-p.z
    plant(p.x,p.y,min(max(.7,h*1.04),15.4),group)
# A cluster of tiny tilted leaves, distributed along branching shoots.
def spray_tree(k):
    g=Ink()
    bend=U(-.125,.125)
    up=Vector((0,0,1))
    spine=[Vector((bend*t+.04*sin(t*7),.018*sin(t*6),t)) for t in (0,.3,.53,.76,1)]
    g.rod(spine,[.019,.015,.011,.007,.002],'Bough',6)
    for i in range(4):
        f=i*1.6
        g.rod([spine[0]+up*.18,spine[0]+Vector((.018*cos(f),.018*sin(f),.069)),
               spine[0]+Vector((.074*cos(f),.074*sin(f),-.038))],[.012,.011,.003],'Bough')
    for i in range(11):
        a=i*2.398+k
        u=Vector((cos(a),sin(a),0));v=Vector((-u.y,u.x,0))
        p=spine[1+i//4]
        elbow=p+u*U(.05,.16)+up*U(.07,.16)
        tip=elbow+u*U(.06,.21)+v*U(-.106,.106)+up*U(.07,.2)
        g.rod([p,elbow,tip],[.008,.005,.0008],'Bough')
        for j in range(3):
            q=tip if not j else elbow+v*(.14 if j==1 else -.14)+up*U(.12,.21)+u*.08
            if j:g.bar(elbow,q,.0028,'Bough',3)
            for l in range(13):
                phi=U(0,tau);tilt=U(-.69,.58)
                out=Vector((cos(phi),sin(phi),tilt))
                m=q+out*U(.009,.061)
                w=Vector((out.y,-out.x,U(-.71,.71)))*U(.009,.027)
                tip2=m+out*U(.037,.093)+up*.01
                mid=m.lerp(tip2,.55)+up*.009
                g.patch([q,m-w*.31,mid-w,tip2,mid+w,m+w*.31],P(['Cluster','Filament','Vein','Bough']))
    return g.mesh('点叶 · 杂树 %d'%k)
sprays=[spray_tree(k) for k in range(5)]
# Specific root and crown positions for the foreground pine, its companion,
# two narrow trunks on the right bank, and the pines above each hamlet.
for u,v,l in [(727,869,209),(712,879,152),(785,793,118),(808,757,102),(837,732,107),
 (714,904,85),(759,877,97),(1329,821,266),(1300,822,236),(1282,810,176),(1386,808,179),
 (1026,640,166),(1048,638,127),(856,655,101),(299,811,142),(317,814,86),
 (339,772,60),(188,588,78),(169,609,74),(119,595,62),(554,726,114),
 (503,717,99),(70,573,63),(323,589,74),(356,575,62),(1076,395,112),
 (1055,361,98),(926,246,97),(985,212,68),(913,250,83)]:
    on_paper(u,v,l,heroes)
# Belts of woodland follow the turns of the mountain. The farthest rows consist
# of small trunks with just a handful of angular daubs for a crown.
for u,v,w,h,count,base,size,kinds in [
 (72,707,71,19,19,38,68,[1,3]),(146,585,111,18,27,36,68,[1,3]),
 (254,658,109,25,39,46,112,[1,2,2,3]),(347,581,48,11,8,39,63,[3]),
 (88,803,100,31,19,22,50,[1,3]),(262,774,95,12,18,36,73,[1,1,2,3]),
 (444,768,67,7,24,25,48,[3,1,2]),(538,715,44,14,14,48,90,[3,1,2]),
 (445,530,36,18,11,19,40,[1,2]),(531,478,64,22,29,22,53,[0,1]),
 (576,550,34,27,13,18,38,[0,1]),(764,343,51,23,13,19,48,[1,2]),
 (842,309,54,26,26,23,58,[1,2,3]),(909,234,50,23,24,44,76,[1,3]),
 (971,198,53,20,29,32,57,[3,3,1]),(1031,166,37,12,15,28,45,[2,1]),
 (1109,410,62,37,14,17,45,[1,3]),(933,414,45,47,14,14,26,[1]),
 (1136,467,64,41,17,20,46,[0,1,3]),(1398,251,50,31,13,19,37,[1,3]),
 (1030,633,119,26,42,45,90,[1,1,3,2]),(936,651,75,14,34,41,87,[1,3]),
 (1207,688,62,20,23,44,81,[2,1]),(1338,694,100,28,30,36,92,[3,1]),
 (1196,883,183,41,46,31,78,[1,3,1]),(777,877,67,29,22,31,58,[1,3]),
 (368,308,135,14,55,8,19,[0]),(482,286,121,15,53,8,20,[0]),
 (466,352,187,9,69,8,23,[0]),(421,389,190,10,80,7,20,[0])]:
    for j in range(count):
        on_paper(u+U(-w,w),v+U(-h,h),U(base,size),[types[0],sprays if v>480 else types[1],types[2],pines][P(kinds)])
for x,y,n,scale in [(-22,17,68,5),(-38,11,37,5),(34,-20,42,4),(15,-25,19,4),
 (5,19,41,3.2),(34,26,48,3.2),(19,35,72,4.5),(41,52,62,5),(51,21,71,4.1),
 (59,-7,51,4.2),(7,66,94,3.1),(-18,82,84,3.1),(-7,49,38,5),(78,28,70,4)]:
    for i in range(n):
        plant(x+U(-12,12),y+U(-6,6),U(.22,1)*scale,P([types[0],types[1],types[0],types[3]]))
print('Tallest point',np.max(Z))

# Preserve an editable reference UV on the land in the .blend, with a per-vertex
# visibility mask. The WebGL viewer computes visibility at fragment resolution
# across the complete scene, including foliage. It needs no baked image plane.
def paint_rock(ob):
    mesh=ob.data
    coords=np.empty(len(mesh.vertices)*3,dtype='f')
    mesh.vertices.foreach_get('co',coords)
    x,y,z=coords.reshape(-1,3).T
    u,v=project(x,y,z)
    uv=np.stack(((405.5+u)/1800,1-v/900),axis=1)
    weight=np.zeros_like(u)
    for i in np.flatnonzero((u>6)&(u<1393)&(v>0)&(v<897)):
        direction=Vector((x[i],y[i],z[i]))-eye
        if not tree_bvh.ray_cast(eye,direction.normalized(),direction.length-.15)[0]:
            weight[i]=min(1,u[i]/80,(1394-u[i])/55,(900-v[i])/18)
    layer=mesh.uv_layers.new(name='余山正观')
    order=np.empty(len(mesh.loops),dtype=np.int32)
    mesh.loops.foreach_get('vertex_index',order)
    layer.data.foreach_set('uv',uv[order].astype('f').ravel())
    mesh.attributes.new('visible_ink','FLOAT','POINT').data.foreach_set('value',weight)
    m=materials['Sheng'].copy()
    m.name='剩山 · 原卷赋墨'
    m.use_nodes=True
    n=m.node_tree.nodes;join=m.node_tree.links.new
    bs=n.get('Principled BSDF')
    img=n.new('ShaderNodeTexImage');img.image=image0;img.location=(-1000,360)
    img.extension='CLIP'
    inc=n.new('ShaderNodeAttribute');inc.attribute_name='visible_ink';inc.location=(-940,40)
    mix=n.new('ShaderNodeMixRGB');mix.location=(-550,260);mix.inputs[1].default_value=(.31,.269,.18,1)
    join(img.outputs['Color'],mix.inputs[2]);join(inc.outputs['Fac'],mix.inputs[0])
    join(mix.outputs[0],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=1
    ob.data.materials[0]=m
paint_rock(ground)
# A narrow path climbs to the first two houses. Short, overlapping stone faces
# and irregular tread widths leave breaks for the unpainted paper.
rng.seed(1024)
path=Ink()
track=list(interp_curve([(-9,-24),(-5,-20),(-2.4,-17.6),(.42,-16.9),(2.6,-15.3),(2,-13.85),(.84,-12.7)],.28))
for i,(x,y) in enumerate(track):
    dx,dy=(track[min(i+1,len(track)-1)]-track[max(i-1,0)]).normalized()
    if H(x,y)<.14:continue
    if i%4:
        r=U(.45,.7)
        corners=[]
        for a,b in [(-.18,-r),(-.18,r),(.18,r),(.18,-r)]:
            px=x+a*dx-b*dy+U(-.08,.08);py=y+b*dx+a*dy+U(-.06,.06)
            corners.append((px,py,H(px,py)+.041))
        path.patch(corners,'Plaster')
        path.bar(corners[0],corners[1],.014,'Crease',3)
    for j in range(2):
        side=P([-1,1])*U(.68,1.17)
        a=x-dy*side;b=y+dx*side
        boulder(a,b,H(a,b)-.11,U(.067,.28),path)
link('山行 · 断续石径',path.mesh('石阶',False),hamlet)
for x,y,w,n in [(-3.3,-13.2,1.1,8),(5.9,-11,2,8),(3.64,-14.75,.92,8),(7,-14,1.6,11),
                (-1.4,-14,1.3,8),(1,-8.1,2.6,12),(-10,-18,2.4,10),(19,-16,2.3,16),(9,-25,1.6,7)]:
    for j in range(n):
        plant(x+U(-w,w),y+U(-w,w),U(.45,1.55),sprays)
# Shore reeds, individual tufts rooted at the base of a knoll, and broken bands of long grass.
herb=Ink()
for j in range(590):
    x=U(-45,48);y=U(-34,8)
    if j<86:
        p=P(track)
        x=p.x+P([-1,1])*U(.82,1.45);y=p.y+U(-.5,.5)
    if H(x,y)<.08 or H(x,y)>12:continue
    if any(abs(ax-x)<w*.62 and abs(ay-y)<d*.62 for ax,ay,w,d,r in lots):continue
    for i in range(rng.randint(3,10)):
        tx=x+U(-.6,.6);ty=y+U(-.42,.42)
        z=H(tx,ty)-.045
        if z<0:continue
        for k in range(6):
            q=U(0,tau);a=Vector((tx,ty,z))
            length=U(.14,.66)
            w=Vector((cos(q),sin(q),0))*U(.007,.028)
            m=a+Vector((sin(q)*.16,-cos(q)*.16,.62))*length
            tip=a+Vector((sin(q)*.53,-cos(q)*.53,U(.65,1.16)))*length
            herb.patch([a-w,m-w,tip,m+w,a+w],P(['Speck','Crease','Raw','Vein']))
link('浅草 · 水际与阶前',herb.mesh('草叶',False),forest)
# Rock joints and grasses at the retaining lip and fine horizontal dabs along the bank.
rng.seed(1650)
edgeInk=Ink()
for x,y,w,d,n in [(-.6,-13.33,1.32,.38,37),(4.3,-12.1,1.3,.41,48),
 (6.6,-11,.8,1.7,37),(3.6,-15.87,.6,1.43,26),(-2,-17,1.75,.47,21),
 (-5,-20,1.52,.61,19),(13,-24,2.8,1.31,28)]:
    for k in range(n):
        px=x+U(-w,w);py=y+U(-d,d);r=U(.085,.48)
        boulder(px,py,H(px,py)-r*.27,r,edgeInk)
for k in range(740):
    x=U(-48,62);y=U(-38,42)
    if H(x,y)<.13 or H(x,y)>12:continue
    for _ in range(4):
        tx=x+U(-.42,.42);ty=y+U(-.34,.34)
        z=H(tx,ty);r=U(.06,.22)
        edgeInk.dab(tx,ty,z+.024,r*1.74,r,r*.61,P(['Crease','Vein','Raw']))
link('矶脚 · 阶边石与杂苔',edgeInk.mesh('矶石',False),shan)
print('FINAL FOREST',len(forest.objects))
