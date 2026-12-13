import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {asset} from './art'
import {prepareTerrain} from './terrain'

// x, inland distance, height in Blender coordinates. WebGL uses Y up.
import {views} from './views'
const pigment={Stone:.105,Horizon:.19,Scree:.23,Cun:.61,Pale:.365,Moss:.82,
 Bark:.84,Spray:.59,Needle:.90,Copse:.55,Distant:.46,Plaster:.012,Tile:.29,Frame:.83,Skiff:.94}
const vertex=`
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
  N=normalize(mat3(modelMatrix)*n);
  vec4 mv=viewMatrix*wp;
  z=-mv.z;
  gl_Position=projectionMatrix*mv;
}`
const shading=`
uniform sampler2D rag;
uniform float density;
uniform int family;
uniform float time;
uniform float range;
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
  gl_FragColor=vec4(clamp(ink,0.,1.),z/360.,outline,stay);
}`
const wash=`
uniform sampler2D field;
uniform sampler2D rag;
uniform sampler2D fiber;
uniform vec2 pixel;
varying vec2 v;
void main(){
  vec2 xy=gl_FragCoord.xy;
  vec3 coarse=texture2D(rag,xy/850.).xyz-.5;
  vec3 dust=texture2D(rag,xy/256.).rgb-.5;
  vec2 jitter=(coarse.xy*.79+dust.xy*.9+texture2D(rag,xy/4490.).xy*1.8-.9);
  vec2 c=v+jitter*pixel;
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
 const camera=new T.PerspectiveCamera(29,1,.25,350)
 const scene=new T.Scene()
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const [model,fiber]=await Promise.all([
   loader.loadAsync(asset('river.glb')),new T.TextureLoader().loadAsync(asset('art/wuyong8.webp'))
 ])
 const rag={value:randomTexture()},timer={value:0},range={value:125}
 const inks={}
 function material(id){
   if(!inks[id]){
     const family=id==='Water'?0:['Stone','Scree'].includes(id)?1:['Cun','Pale'].includes(id)?2:id==='Horizon'?4:3
     inks[id]=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vertex,fragmentShader:shading,
       uniforms:{rag,time:timer,range,density:{value:pigment[id]??0},family:{value:family}}})
   }
   return inks[id]
 }
 const elevation=prepareTerrain(model.scene,material)
 scene.add(model.scene)
 const water=new T.Mesh(new T.PlaneGeometry(1800,1800),material('Water'))
 water.rotation.x=-Math.PI*.5
 scene.add(water)
 const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const pixel={value:new T.Vector2()}
 const rt=new T.WebGLRenderTarget(1,1,{samples:gl.getParameter(gl.MAX_SAMPLES)>=4?4:0})
 const print=new T.ShaderMaterial({
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:wash,uniforms:{field:{value:rt.texture},pixel,rag,fiber:{value:fiber}},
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
 function draw({time,w,h,target,azimuth,pitch,distance,markers,index,clean,wire,cover}){
   const key=[...target,azimuth,pitch,distance,w,h,index,clean,wire,cover,markers.length].join('/')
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
   camera.fov=29
   camera.position.set(Math.sin(theta)*Math.cos(phi),Math.sin(phi),Math.cos(theta)*Math.cos(phi))
   camera.position.multiplyScalar(distance).add(center)
   const floor=elevation(camera.position.x,camera.position.z)+3
   camera.position.y=Math.max(floor,camera.position.y)
   camera.lookAt(center)
   camera.updateProjectionMatrix()
   camera.updateMatrixWorld()
   timer.value=time
   range.value=distance
   if(wire)geometryView()
   else{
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
 return {draw}
}
