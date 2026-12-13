import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {asset} from './art'
import {prepareTerrain} from './terrain'

// x, inland distance, height in Blender coordinates. WebGL uses Y up.
import {views} from './views'
const pigment={Sheng:.123,Raw:.36,Bough:.76,Cluster:.56,Filament:.83,Crease:.58,Vein:.395,Granite:.23,Speck:.71,
 Stone:.105,Horizon:.19,Scree:.23,Cun:.61,Pale:.365,Moss:.82,
 Bark:.84,Spray:.59,Needle:.90,Copse:.55,Distant:.46,Plaster:.012,Tile:.29,Frame:.83,Skiff:.94}
const vertex=`
uniform mat4 fromScroll;
uniform mat4 fromAbove;
varying vec4 sourceClip;
varying vec4 shadePoint;
varying vec3 p;
varying vec3 N;
varying float z;
void main(){
  vec4 point=vec4(position,1.);
  vec3 n=normal;
  #ifdef USE_INSTANCING
  point=instanceMatrix*point;
  n=mat3(instanceMatrix)*n;
  #endif
  vec4 wp=modelMatrix*point;
  p=wp.xyz;
  sourceClip=fromScroll*wp;
  shadePoint=fromAbove*wp;
  N=normalize(mat3(modelMatrix)*n);
  vec4 mv=viewMatrix*wp;
  z=-mv.z;
  gl_Position=projectionMatrix*mv;
}`
const shading=`
uniform sampler2D rag;
uniform float density;
uniform int family;
uniform vec3 sourceEye;
uniform sampler2D visibility;
uniform sampler2D canopy;
uniform sampler2D leftSheet;
uniform sampler2D rightSheet;
uniform float printLoad;
uniform float time;
uniform float range;
varying vec4 sourceClip;
varying vec4 shadePoint;
varying vec3 p;
varying vec3 N;
varying float z;
float noise(vec2 q){return texture2D(rag,q/256.).r;}
void main(){
  float ink=density;
  float outline=1.;
  vec3 n=normalize(N);
  float stay=1.-.83*smoothstep(range+3.,range+125.,z);
  float slope=max(0.,.92-n.y);
  float side=clamp(.6-dot(vec3(-.67,.62,.19),n),0.,1.);
  vec2 u=p.xz+vec2(.29,.55)*p.y;
  float mist=noise(u*.145);
  if(family==1){
    // Light washes pool in folds while exposed paper runs through the rock.
    float m=noise(u*.73);
    float fine=noise(u*4.73);
    float streaks=noise(p.xz*vec2(2.4,1.92)+.05*p.y);
    ink+=.101*side+.06*slope+.115*(mist-.5)+.115*(m-.5)+.071*(fine-.5);
    ink+=smoothstep(.38,.95,streaks)*side*.125;
    ink+=.16*(1.-smoothstep(0.,1.4,p.y));
    ink+=smoothstep(.58,.96,noise(p.xz*vec2(.49,3.8)+mist))*(1.-smoothstep(1.,6.,p.y))*.22;
    // A soft concentration of ink below the eaves, tree crowns and ledges.
    vec3 at=shadePoint.xyz*.5+.5;
    if(at.x>.004&&at.y>.004&&at.x<.996&&at.y<.996){
      vec2 off=vec2(.00059,.00082)*(.83+fine);
      float edge=at.z-.0009-(1.-n.y)*.0017;
      float pool=step(texture2D(canopy,at.xy+off).r,edge)
                +step(texture2D(canopy,at.xy-off).r,edge)
                +step(texture2D(canopy,at.xy+vec2(-off.y,off.x)).r,edge)
                +step(texture2D(canopy,at.xy+vec2(off.y,-off.x)).r,edge);
      ink+=pool*(.021+.026*m)*smoothstep(0.,.1,min(min(at.x,1.-at.x),min(at.y,1.-at.y)));
    }
    outline=clamp(.4*n.y+.45*n.x+.5,0.,1.);
  }else if(family==2){
    ink*=.55+.51*noise(u*2.)+.16*side;
  }else if(family==3){
    ink*=.64+.33*noise(u*.79)+.28*noise(u*5.5);
  }else if(family==4){
    stay*=1.45*(1.-.79*smoothstep(66.,125.,z-range));
  }else if(family==0){
    // Little more than a few level strokes in the reserved paper of the river.
    vec2 uv=p.xz;
    float wash=noise(uv*vec2(.083,.57)+time*.012);
    float mark=noise(uv*vec2(.2,4.1)+vec2(.107,-.063)*time+wash*.53);
    ink=.012+.035*wash+.18*smoothstep(.72,.96,mark)*smoothstep(.45,.9,wash);
    outline=.5;
  }
  ink*=stay;
  // Project in world coordinates, onto visible fragments of real surfaces.
  // Neither UVs nor the visibility buffer move with the visitor's camera.
  ink=mix(ink,.142+ink*.773,printLoad);
  if(printLoad>.0 && family!=0 && family!=4){
    vec3 r=sourceClip.xyz/sourceClip.w*.5+.5;
    vec2 uv=r.xy;
    vec2 sheet=vec2(1445.,900.)*vec2(uv.x,1.-uv.y);
    vec2 texel=vec2(405.5+sheet.x,900.-sheet.y);
    vec2 loc=texel/vec2(1800.,900.);
    float error=r.z-texture2D(visibility,uv).r;
    float mask=1.-smoothstep(.00017,.00091,error);
    mask*=smoothstep(1.,54.,min(sheet.y,900.-sheet.y));
    mask*=step(.0,sourceClip.w);
    // Red collector's seals and the mount are part of the sheet, never of the terrain.
    float edge=min(sheet.x,1445.-sheet.x);
    vec3 sampleInk=loc.x<1.?texture2D(leftSheet,loc).rgb:texture2D(rightSheet,loc-vec2(1.,0.)).rgb;
    mask*=smoothstep(48.,103.,edge);
    vec3 ref=normalize(sourceEye-p);
    vec3 sight=normalize(cameraPosition-p);
    float skew=1.-clamp(dot(ref,sight),0.,1.);
    float grazing=1.-smoothstep(.03,.55,abs(dot(n,ref)));
    float stretch=smoothstep(.03,.36,skew)*grazing;
    float nearField=1.-smoothstep(4.,42.,z);
    mask*=(1.-.94*stretch)*(1.-.79*smoothstep(.018,.53,skew));
    // Preserve the individual geometry of needles and brush marks in close view.
    float relief=family==3 ? .12 : family==2 ? .10 : .032;
    float load=mask*printLoad*(1.-relief)*mix(1.,.34,nearField);
    float original=clamp((.71-sampleInk.g)/.54,0.,1.);
    float shaped=family==3?ink*.84:ink;
    ink=mix(shaped,original,load);
    stay*=1.-.91*load;
  }
  gl_FragColor=vec4(clamp(ink,0.,1.),z/360.,outline,stay);
}`
const wash=`
uniform sampler2D field;
uniform sampler2D rag;
uniform sampler2D fiber;
uniform vec2 pixel;
uniform float age;
uniform float fidelity;
varying vec2 v;
void main(){
  vec2 xy=gl_FragCoord.xy;
  vec3 coarse=texture2D(rag,xy/850.).xyz-.5;
  vec3 dust=texture2D(rag,xy/256.).rgb-.5;
  vec2 jitter=(coarse.xy*.79+dust.xy*.9+texture2D(rag,xy/4490.).xy*1.8-.9);
  vec2 c=v+jitter*pixel*(1.-.79*fidelity);
  vec4 mid=texture2D(field,c);
  vec2 s=pixel*(1.21+coarse.z*.87);
  vec4 a=texture2D(field,c+vec2(s.x,0.));
  vec4 b=texture2D(field,c-vec2(s.x,0.));
  vec4 d=texture2D(field,c+vec2(0.,s.y));
  vec4 e=texture2D(field,c-vec2(0.,s.y));
  vec4 sum=(a+b+d+e)*.25;
  vec4 delta=max(abs(a-b),abs(d-e));
  float ridge=smoothstep(.006,.054,delta.g)*.43+smoothstep(.11,.51,delta.b)*.21;
  float wet=max(max(a.r,b.r),max(d.r,e.r));
  float line=(.78+dust.z*.46+coarse.y*.41)*ridge*max(mid.a,sum.a);
  float stroke=max(mid.r*.69+sum.r*.31,wet*.55)+line*(1.-mid.r);
  float dry=smoothstep(.26,.95,stroke)*(.18*dust.x+.102*coarse.y);
  // Use unpainted fibres from the scanned Wuyong sheet, never a landscape billboard.
  vec2 paperUV=abs(fract(xy/vec2(1196.,938.)+.213)*2.-1.);
  vec3 paper=texture2D(fiber,(vec2(1184.,441.)+paperUV*vec2(598.,451.))/vec2(1800.,900.)).rgb;
  paper=mix(vec3(.949,.902,.799),paper,.58)+.026*dust.z;
  vec3 tone=mix(vec3(.218,.205,.156),vec3(.051,.067,.063),smoothstep(.06,.73,stroke));
  vec3 color=mix(paper,tone,clamp(stroke*1.07+dry,0.,.98));
  float nativeInk=mix(stroke+dry,mid.r+.09*line,fidelity*.93);
  float green=.71-.54*nativeInk;
  vec3 aged=vec3(green+.032*smoothstep(.255,.59,green)-.004,green,green*(.81+.03*smoothstep(.53,.76,green)));
  aged+=.023*dust.z+.014*coarse.z+.008*coarse.x;
  color=mix(color,aged,age);
  gl_FragColor=vec4(color,1.);
}`
const V=([x,y,z])=>new T.Vector3(x,z,-y)
const radians=T.MathUtils.degToRad
function randomTexture(){
 const bytes=new Uint8Array(256*256*4)
 let n=734
 for(let i=0;i<bytes.length;i++){n=n*16807%2147483647;bytes[i]=n%256}
 const map=new T.DataTexture(bytes,256,256)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
export async function createWorld(canvas){
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false})
 if(!gl)return null
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false})
 const camera=new T.PerspectiveCamera(29,1,.12,1050)
 const scene=new T.Scene()
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const texture=name=>new T.TextureLoader().loadAsync(asset('art/'+name+'.webp'))
 const [model,fiber,left,right]=await Promise.all([
   loader.loadAsync(asset('river.glb')+(globalThis.galleryFiles?'':'?v=sheng2')),texture('wuyong8'),texture('sheng0'),texture('sheng1')
 ])
 const ref=new T.PerspectiveCamera(29,1445/900,24,1050)
 const {focus,pitch,distance}=views[0].match
 ref.position.copy(V(focus)).addScaledVector(new T.Vector3(0,Math.sin(radians(pitch)),Math.cos(radians(pitch))),distance)
 ref.lookAt(V(focus))
 ref.updateMatrixWorld()
 const fromScroll=new T.Matrix4().multiplyMatrices(ref.projectionMatrix,ref.matrixWorldInverse)
 const sw=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=3072?2890:1445,sh=sw*900/1445
 const source=new T.WebGLRenderTarget(sw,sh,{depthTexture:new T.DepthTexture(sw,sh,T.UnsignedIntType)})
 const printLoad={value:1},age={value:1},fidelity={value:1}
 const light=new T.OrthographicCamera(-82,82,82,-82,1,220)
 light.position.set(-24,124,46)
 light.lookAt(10,5,0)
 light.updateMatrixWorld()
 const above=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536,T.UnsignedIntType)})
 const fromAbove=new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
 const record={fromAbove:{value:fromAbove},canopy:{value:above.depthTexture},fromScroll:{value:fromScroll},sourceEye:{value:ref.position},visibility:{value:source.depthTexture},
   leftSheet:{value:left},rightSheet:{value:right},printLoad}
 const rag={value:randomTexture()},timer={value:0},range={value:125}
 const inks={}
 function material(id){
   if(!inks[id]){
     const family=id==='Water'?0:['Stone','Scree','Sheng','Granite'].includes(id)?1:['Cun','Pale','Crease','Vein'].includes(id)?2:id==='Horizon'?4:3
     inks[id]=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vertex,fragmentShader:shading,
       uniforms:{...record,rag,time:timer,range,density:{value:pigment[id]??0},family:{value:family}}})
   }
   return inks[id]
 }
 const elevation=prepareTerrain(model.scene,material)
 scene.add(model.scene)
 const water=new T.Mesh(new T.PlaneGeometry(1800,1800),material('Water'))
 water.rotation.x=-Math.PI*.5
 scene.add(water)
 // One depth pass from the fixed ink source. No color plate is rendered here.
 const receiver=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 scene.overrideMaterial=receiver
 renderer.setRenderTarget(source)
 renderer.render(scene,ref)
 renderer.setRenderTarget(above)
 renderer.render(scene,light)
 scene.overrideMaterial=null
 renderer.setRenderTarget(null)
 receiver.dispose()
 const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const pixel={value:new T.Vector2()}
 const rt=new T.WebGLRenderTarget(1,1,{samples:gl.getParameter(gl.MAX_SAMPLES)>=4?4:0})
 const print=new T.ShaderMaterial({
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:wash,uniforms:{field:{value:rt.texture},age,fidelity,pixel,rag,fiber:{value:fiber}},
   depthTest:false,depthWrite:false
 })
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),print))
 renderer.setClearColor(new T.Color().setRGB(0,1,.5),0)
 const depthPass=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:1.5})
 const edges=new T.MeshBasicMaterial({color:0x4b4336,wireframe:true,transparent:true,opacity:.52})
 function geometryView(){
   renderer.setRenderTarget(null)
   renderer.setClearColor(0xf0e7d0)
   scene.overrideMaterial=depthPass
   renderer.render(scene,camera)
   renderer.autoClear=false
   water.visible=false
   scene.overrideMaterial=edges
   renderer.render(scene,camera)
   scene.overrideMaterial=null
   water.visible=renderer.autoClear=true
   renderer.setClearColor(new T.Color().setRGB(0,1,.5),0)
 }
 let width=0,height=0,last=''
 function draw({time,w,h,target,azimuth,pitch,distance,markers,index,clean,wire,cover,transfer=true,study=false,roam=false}){
   const key=[...target,azimuth,pitch,distance,w,h,index,clean,wire,cover,transfer,study,roam,markers.length].join('/')
   if(key===last&&Math.floor(time*9)===Math.floor(timer.value*9))return
   last=key
   if(w!==width||h!==height){
     width=w;height=h
     const scale=Math.min(devicePixelRatio,1.75,Math.sqrt(2750000/(w*h)))
     renderer.setPixelRatio(scale)
     renderer.setSize(w,h,false)
     rt.setSize(canvas.width,canvas.height)
     pixel.value.set(Math.max(1,scale*.87)/canvas.width,Math.max(1,scale*.87)/canvas.height)
   }
   const center=V(target)
   const theta=radians(azimuth),phi=radians(pitch)
   camera.aspect=w/h
   camera.fov=roam?(w<h?72:58):29
   camera.position.set(Math.sin(theta)*Math.cos(phi),Math.sin(phi),Math.cos(theta)*Math.cos(phi))
   if(roam){
     camera.position.copy(center)
     camera.lookAt(center.x+Math.sin(theta)*Math.cos(phi),center.y-Math.sin(phi),center.z-Math.cos(theta)*Math.cos(phi))
   }else{
     camera.position.multiplyScalar(distance).add(center)
     const floor=elevation(camera.position.x,camera.position.z)+3
     camera.position.y=Math.max(floor,camera.position.y)
     camera.lookAt(center)
   }
   camera.updateProjectionMatrix()
   camera.updateMatrixWorld()
   timer.value=time
   const zone=roam?1:T.MathUtils.smoothstep(target[0],-92,-22)
   printLoad.value=transfer&&!roam?zone*T.MathUtils.smoothstep(distance,48,106):0
   age.value=roam ? .29 : transfer?zone*(cover ? .11 : study ? 1 : .59):0
   fidelity.value=printLoad.value*(cover ? .19 : study ? 1 : .45)
   range.value=roam?24:distance
   if(wire)geometryView()
   else{
     renderer.setClearColor(new T.Color().setRGB(.152*printLoad.value,1,.5),1)
     renderer.setRenderTarget(rt)
     renderer.render(scene,camera)
     renderer.setRenderTarget(null)
     renderer.render(screen,flat)
   }
   if(!clean)markers.forEach((m,i)=>{
     const point=V(views[index].pins[i]).project(camera)
     m.position((point.x+1)/2,(1-point.y)/2)
   })
 }
 return {draw,elevation}
}
