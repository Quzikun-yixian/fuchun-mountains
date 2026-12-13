import * as T from 'three'

// A sheet feeding around two rollers. The original pixels remain in their
// source order, including when the user moves a join around a roller.
export function createMount(canvas,invalidate){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!gl) return
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 const scene=new T.Scene(),book=new T.Group()
 scene.add(book)
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20000)
 camera.position.z=10000
 const sun=new T.DirectionalLight(0xfff4e7,2.1)
 sun.position.set(-2,3,7)
 scene.add(sun,new T.HemisphereLight(0xfff9f0,0xcbb99a,1.68))
 const wood=new T.MeshStandardMaterial({color:0x361f14,roughness:.42})
 const gold=new T.MeshStandardMaterial({color:0xb18a4b,metalness:.38,roughness:.38})
 const ivory=new T.MeshStandardMaterial({color:0xdfcca1,roughness:.38})
 const rolls=[-1,1].map(()=>{
   const roll=new T.Group()
   function add(r,length,offset,mat){
     const part=new T.Mesh(new T.CylinderGeometry(r,r,length,56),mat)
     part.position.y=offset
     roll.add(part)
   }
   add(66,1032,0,ivory)
   add(34,1270,0,wood)
   for(const side of [-1,1]){
     add(43,70,584*side,wood)
     add(46,12,618*side,gold)
     add(41,10,548*side,gold)
     add(50,12,521*side,wood)
     add(38,8,633*side,ivory)
   }
   book.add(roll)
   return roll
 })
 const vtx=`
 varying vec2 v;
 varying float light;
 varying vec2 paper;
 uniform float offset, radiusX;
 void main(){
   v=uv;
   float p=position.x-offset;
   float diff=abs(p)-radiusX;
   float angle=clamp(diff/68.+1.570796,0.,1.570796);
   float turn=sign(p)*angle;
   float x=p;
   float z=1.;
   light=1.;
   if(diff > -106.814){
     x=sign(p)*(radiusX-106.814+68.*sin(angle));
     z=1.+68.*(1.-cos(angle));
     light=.76+.29*sin(2.*angle-.45)-.23*sign(p)*sin(angle);
   }else{
     float c=diff+106.814;
     z+=4.*sin(p*.004)*cos(position.y*.003);
     light=1.-.31*exp(c*.012)+.013*sin(p*.004);
   }
   paper=position.xy;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(x,position.y,z,1.);
 }`
 const frag=`
 uniform sampler2D original;
 uniform float kind;
 varying vec2 v,paper;
 varying float light;
 float weave(vec2 p){
   vec2 cell=fract(p/vec2(48.,30.)+.5)-.5;
   float line=abs(length(cell*vec2(1.,.75))-.32);
   return 1.-smoothstep(.008,.05,line);
 }
 void main(){
   vec3 color;
   if(kind<.5){
     color=texture2D(original,v).rgb;
   }else{
     color=vec3(.59,.49,.32);
     color+=.052*sin(paper.y*2.1)*cos(paper.x*1.6)+.058*weave(paper.xy)+.047*weave(paper.xy+vec2(24.,15.));
     if(abs(paper.y)<462.)color=vec3(.93,.80,.60);
     if(abs(paper.y)>502.)color*=.76;
   }
   gl_FragColor=vec4(color*light,1.);
 }`
 const u={offset:{value:0}, radiusX:{value:0}}
 const textureLoader=new T.TextureLoader()
 const strips=new Map()
 function strip(x,w,h,url,uv0=0,uv1=1){
   const geo=new T.PlaneGeometry(w,h,Math.ceil(w/5),6)
   geo.translate(x+w/2,0,0)
   const uv=geo.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setX(j,T.MathUtils.lerp(uv0,uv1,uv.getX(j)))
   const img=url?textureLoader.load(url,()=>{mesh.visible=true;invalidate()},undefined,()=>{canvas.hidden=true}):null
   if(img)img.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
   const material=new T.ShaderMaterial({uniforms:{...u,kind:{value:url?0:1},original:{value:img}},vertexShader:vtx,fragmentShader:frag,side:T.DoubleSide})
   const mesh=new T.Mesh(geo,material)
   mesh.frustumCulled=false
   mesh.visible=!url
   book.add(mesh)
   return ()=>{book.remove(mesh);geo.dispose();material.dispose();img?.dispose()}
 }
 let backing,curW,curH,previous
 function draw({list,center,py,width,w,h,tiltX,tiltY}){
   if(w!==curW||h!==curH){
     renderer.setPixelRatio(Math.min(2,devicePixelRatio))
     renderer.setSize(curW=w,curH=h,false)
   }
   const r=width/2+106.814
   camera.left=-r-132
   camera.right=-camera.left
   camera.top=camera.right*h/w
   camera.bottom=-camera.top
   camera.updateProjectionMatrix()
   book.rotation.set(-.13-tiltY*.16,tiltX*.19,-.012*tiltX)
   book.position.y=py
   u.offset.value=center
   u.radiusX.value=r
   rolls.forEach((roll,i)=>roll.position.set((2*i-1)*width/2,0,68))
   if(previous!==list){
     for(const destroy of strips.values())destroy()
     strips.clear()
     previous=list
     backing?.()
     backing=strip(-3500,Math.ceil(list.at(-1).x+list.at(-1).w)+7000,1024,null)
     const back=book.children.at(-1)
     back.position.z=-.01
     back.renderOrder=-1
     back.material.depthWrite=false
   }
   for(const p of list){
     const visible=p.x+p.w>center-r-130&&p.x<center+r+130
     if(visible&&!strips.has(p)) strips.set(p,strip(p.x,p.w,900,p.src,p.u/p.tw,(p.u+p.w)/p.tw))
     if(!visible&&strips.has(p)){strips.get(p)();strips.delete(p)}
   }
   renderer.render(scene,camera)
 }
 return {draw}
}
