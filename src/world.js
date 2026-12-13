import * as T from 'three'
import {asset} from './art'

const aspect=1672/941
const clamp=T.MathUtils.clamp
const vertex=`
varying vec2 v;
varying float distanceZ;
void main(){
  v=uv;
  distanceZ=-position.z;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragment=`
uniform sampler2D plate;
uniform float time;
uniform int scene;
uniform float portrait;
varying vec2 v;
varying float distanceZ;
float hash(vec2 p) {
 vec3 p3=fract(p.xyx*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
            mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 p=v;
 float x=p.x, y=p.y;
 float shore=.746;
 float mask=1.;
 if(scene==1) shore=.748+.09*smoothstep(.25,.86,x);
 if(scene==2) {shore=.69; mask=smoothstep(.52,.75,x-y*.16);}
 if(scene==3) {shore=.56; mask=1.-smoothstep(.38,.4,x+max(0.,.62-y)*5.);}
 if(scene==4) {shore=.762; mask=1.-smoothstep(.9,.92,x+(y-.76)*1.4);}
 float river=smoothstep(shore,shore+.042,y)*mask;
 float sparkle=0.;
 if(river>0.){
   float dist=1./(y-shore+.23);
   vec2 n=vec2(x*22.*dist,dist*127.);
   float flow=noise(n*.4+vec2(time*.28,time*.65))-.5;
   float ripples=noise(n+vec2(time*.86,-time*1.08)+flow*2.)-.5;
   float slope=flow*.6+ripples*.6;
   p+=vec2(.003*flow,.009*slope)*river;
   sparkle=(smoothstep(.26,.47,slope)*.22+.046*slope)*river;
 }
 vec3 c=texture2D(plate,vec2(p.x,1.-abs(p.y))).rgb;
 if(scene==0){
   // Muted ink shadows and light paper highlights.
   float l=dot(c,vec3(.26,.65,.09));
   c=mix(c,vec3(l),.21);
   c+=vec3(-.033,.003,.036)*(1.-l);
   c=mix(c,vec3(.99,.952,.87),smoothstep(.53,1.,l)*.12);
 }
 c+=sparkle*vec3(1.,.91,.68)*smoothstep(.2,.82,c.r);
 float mist=smoothstep(2.55,6.8,distanceZ)*(1.-smoothstep(.60,.73,y));
 if(mist>.001){
   vec2 u=v*vec2(6.,20.)-vec2(time*.038,0.);
   float w=noise(u)+.46*noise(u*2.+time*.018)+.19*noise(u*4.);
   float fog=smoothstep(.69,1.43,w)*mist;
   c=mix(c,scene==4?vec3(.68,.79,.83):vec3(1.,.975,.922),fog*.25);
 }
 if(scene==2){
   vec2 uv=v*vec2(690.,9.);
   uv.x+=uv.y*2.5;
   float streak=noise(uv-vec2(0.,time*10.));
   c+=smoothstep(.88,1.,streak)*.12;
 }
 if(scene==0 && portrait>0.) {
   c=mix(c,vec3(.975,.925,.819),portrait*(1.-smoothstep(.01,.38,y))*.94);
 }
 gl_FragColor=vec4(c,1.);
}`

// Back-project the inverse-depth field through the taking camera.
// Coordinates in geometry, bird paths and annotation anchors share this space.
function terrain(samples){
 const w=448,h=252
 const g=new T.PlaneGeometry(1,1,w-1,h+1)
 const {position,uv}=g.attributes
 for(let j=0,i=0;j<h+2;j++){
   const row=clamp(j-1,0,h-1),y=j===0?-.42:j===h+1?1.1:row/(h-1)
   for(let k=0;k<w;k++,i++){
     const x=k/(w-1)
     const d=1/(.096+.48*samples[row*w+k]/255)
     position.setXYZ(i,(x-.5)*d*aspect,(.5-y)*d,-d)
     uv.setXY(i,x,y)
   }
 }
 return g
}

function flock(){
 const birds=new T.Group()
 const material=new T.MeshBasicMaterial({color:0x302e25,side:T.DoubleSide,transparent:true,opacity:.86})
 const positions=[[0,0,0,1],[-.18,.12,-.14,.71],[-.39,.085,-.05,.84],[-.28,-.06,-.16,.54],[-.55,.19,-.35,.56],[-.72,.12,-.29,.46],[-.58,-.03,-.45,.38]]
 for(const [x,y,z,s] of positions){
   const body=new T.Group()
   for(const sign of [-1,1]){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute([0,0,.02, .025,.02,.004, .084,.005,-.013, .056,.023,-.025,.014,.012,-.012, 0,-.008,-.012],3))
     g.setIndex([0,1,4,1,2,3,3,4,1,4,5,0])
     const wing=new T.Mesh(g,material)
     wing.scale.x=sign
     body.add(wing)
   }
   const torso=new T.Mesh(new T.SphereGeometry(1,6,5),material)
   torso.scale.set(.012,.009,.047)
   body.add(torso)
   body.position.set(x,y,z)
   body.scale.setScalar(s)
   body.rotation.y=.48+x*.15
   birds.add(body)
 }
 return birds
}

export async function createWorld(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl) return
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 const camera=new T.PerspectiveCamera(2*Math.atan(.5)*180/Math.PI,aspect,.05,25)
 const stage=new T.Scene()
 const birds=flock()
 stage.add(birds)
 const dustGeometry=new T.BufferGeometry()
 const pos=new Float32Array(3*210)
 for(let i=0;i<pos.length;i+=3){
   pos[i]=(Math.random()-.5)*8
   pos[i+1]=(Math.random()-.5)*4
   pos[i+2]=-1.2-Math.random()*3
 }
 dustGeometry.setAttribute('position',new T.BufferAttribute(pos,3))
 const dust=new T.Points(dustGeometry,new T.PointsMaterial({size:.011,color:0xffe6a9,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending}))
 stage.add(dust)
 let mesh,heights,idx,token=0
 const uniforms={plate:{value:null},time:{value:0},scene:{value:0},portrait:{value:0}}
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
 const loader=new T.TextureLoader()
 async function load(i,file){
   const id=++token
   const [plate,data]=await Promise.all([loader.loadAsync(asset(file+'.webp')),fetch(asset(file+'.bin')).then(r=>r.arrayBuffer())])
   if(token!==id){plate.dispose();return}
   if(data.byteLength!==448*252)throw Error('Missing scene geometry')
   if(mesh){
     stage.remove(mesh)
     mesh.geometry.dispose()
     uniforms.plate.value.dispose()
   }
   heights=new Uint8Array(data)
   uniforms.plate.value=plate
   uniforms.scene.value=idx=i
   mesh=new T.Mesh(terrain(heights),material)
   stage.add(mesh)
   birds.visible=i!==4
   dust.visible=i!==2
 }
 let W,H
 const anchor=new T.Vector3()
 function draw({time,w,h,centerX,centerY,width,height,dx,dy,z,markers,mobile}){
   if(!mesh) return
   if(w!==W||h!==H){
     renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3200000/(w*h))))
     renderer.setSize(W=w,H=h,false)
   }
   const pw=w/width,ph=h/height
   camera.setViewOffset(pw,ph,pw*centerX-w/2,ph*centerY-h/2,w,h)
   camera.position.set(dx,dy,-z)
   camera.updateMatrixWorld()
   uniforms.time.value=time
   uniforms.portrait.value=mobile
   if(birds.visible){
     const t=time%72
     birds.position.set(-1.28+.124*t,1.06+.105*Math.sin(t*.39),-3.7-Math.sin(t*.15)*.3)
     birds.children.forEach((body,i)=>{
       const a=.46*Math.sin(time*(3.24+i*.12)+i*1.4)-.02
       body.children[0].rotation.z=-a
       body.children[1].rotation.z=a
       body.rotation.z=.27*Math.cos(time*.57+i*2.1)
     })
     birds.children[0].children[0].material.opacity=.84*(1-T.MathUtils.smoothstep(t,48,63))*(t<2? .88:1)
   }
   dust.position.set(.24*Math.sin(time*.3),.28*Math.cos(time*.23),0)
   dust.rotation.z=time*.016
   renderer.render(stage,camera)
   for(const marker of markers){
     const {x,y}=marker
     const d=1/(.096+.48*heights[Math.round(y*251)*448+Math.round(x*447)]/255)
     anchor.set((x-.5)*aspect*d,(.5-y)*d,-d).project(camera)
     marker.position((1+anchor.x)/2,(1-anchor.y)/2)
   }
 }
 return {draw,load}
}
