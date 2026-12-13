export function gestures(node,pan,zoom,start){
 const pointers=new Map()
 const dist=()=>{
   const [a,b]=pointers.values()
   return b?Math.hypot(b.x-a.x,b.y-a.y):0
 }
 function magnify(k,x,y){
   const r=node.getBoundingClientRect()
   zoom(k,x-r.x-r.width/2,y-r.y-r.height/2)
 }
 node.addEventListener('pointerdown',e=>{
   if(e.button!==0&&!(node.id==='world'&&e.button===2))return
   node.setPointerCapture(e.pointerId)
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   start()
 })
 node.addEventListener('pointermove',e=>{
   const a=pointers.get(e.pointerId)
   if(!a)return
   const old=dist()
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(pointers.size===1)pan(e.clientX-a.x,e.clientY-a.y,e.shiftKey||e.buttons===2)
   else if(old>5){
     if(node.id==='world')pan((e.clientX-a.x)*.5,(e.clientY-a.y)*.5,true)
     const [p,q]=pointers.values()
     magnify(dist()/old,(p.x+q.x)/2,(p.y+q.y)/2)
   }
 })
 for(const type of ['lostpointercapture','pointerup','pointercancel'])node.addEventListener(type,e=>pointers.delete(e.pointerId))
 node.addEventListener('wheel',e=>{
   e.preventDefault()
   magnify(Math.exp(-.0014*Math.sign(e.deltaY)*Math.min(Math.abs(e.deltaY),155)),e.clientX,e.clientY)
 },{passive:false})
}
