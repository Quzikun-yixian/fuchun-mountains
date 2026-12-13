// A camera independent of the orbital target. Horizontal coordinates follow
// Blender's river and inland axes. Altitude is measured above the ground.
const spots=[
 [-3.8,-37,7,18,-9],[3.72,-20.5,7,-10,7],[0,-4,15,61,-9]
]
const shelters=[[-43.4,9],[-40,5],[-37.8,8],[-34.4,9.4],[1,-11.8],[3.7,-10.9]]
const bound=(x,a,b)=>Math.max(a,Math.min(b,x))
export function walking($){
 const held=new Set(),pad=$('#pad')
 const camera={}
 let steerX=0,steerY=0,altitude=0,wheel=0,active=false
 function spot(index){
   const [x,y,h,yaw,pitch]=spots[index]
   Object.assign(camera,{x,y,z:null,yaw,pitch,range:0})
   altitude=h
   wheel=0
   document.querySelectorAll('[data-place]').forEach((b,i)=>b.setAttribute('aria-pressed',index===i))
 }
 document.querySelectorAll('[data-place]').forEach((b,i)=>b.onclick=()=>spot(i))
 const resetPad=()=>{
   steerX=steerY=0
   pad.firstElementChild.style.transform=''
 }
 const clear=()=>{held.clear();resetPad();wheel=0}
 window.addEventListener('blur',clear)
 window.addEventListener('keydown',e=>{
   if(!active||e.ctrlKey||e.altKey||e.metaKey)return
   if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
     held.add(e.code)
     e.preventDefault()
   }
 })
 window.addEventListener('keyup',e=>held.delete(e.code))
 function point(e){
   const r=pad.getBoundingClientRect()
   const dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2
   const s=Math.max(Math.hypot(dx,dy),r.width*.34)
   steerX=dx/s;steerY=-dy/s
   pad.firstElementChild.style.transform='translate('+steerX*27+'px,'+(-steerY*27)+'px)'
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);point(e)}
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))point(e)}
 pad.onlostpointercapture=resetPad
 for(const el of [$('#rise'),$('#sink')]){
   const k=el.id==='rise'?'KeyE':'KeyQ'
   el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);held.add(k)}
   el.onlostpointercapture=()=>held.delete(k)
 }
 const down=(code,alt)=>Number(held.has(code)||held.has(alt))
 return {
   camera,
   start(){active=true;clear();spot(0)},
   end(){active=false;clear()},
   turn(dx,dy){
     camera.yaw-=dx*110/Math.min(innerWidth,innerHeight)
     camera.pitch=bound(camera.pitch-dy*92/Math.min(innerWidth,innerHeight),-80,84)
   },
   move(k){wheel=bound(wheel+Math.log(k)*11,-8,8)},
   step(dt,ground){
     const a=camera.yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
     const dist=Math.min(dt,.09)*(held.has('ShiftLeft')?14:6.3)
     const advance=wheel*(1-Math.exp(-dt*8))
     wheel-=advance
     const f=(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+steerY)*dist+advance
     const side=(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+steerX)*dist
     let x=bound(camera.x+f*s+side*c,-52,71)
     let y=bound(camera.y+f*c-side*s,-44,72)
     altitude=bound(altitude+(down('KeyE')-down('KeyQ'))*dist,1.6,57)
     if(altitude<3.4)for(const [u,v] of shelters){
       const d=Math.hypot(x-u,y-v)
       if(d<2.42){x=u+2.43*(x-u)/(d||1);y=v+2.43*(y-v)/(d||1)}
     }
     camera.x=x;camera.y=y
     const floor=ground(x,-y)
     const z=floor+altitude
     camera.z=camera.z===null?z:Math.max(floor+1.38,camera.z+(z-camera.z)*(1-Math.exp(-dt*8.7)))
   }
 }
}
