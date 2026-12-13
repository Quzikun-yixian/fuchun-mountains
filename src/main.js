import './exhibition.css'
import {scenes,works,chapters,sources} from './content'
import {icons,ridges} from './draw'
import {crop,asset} from './art'
import {gestures} from './input'
import {reader} from './reader'
import {environment} from './audio'

const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const two=x=>String(x).padStart(2,'0')
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const root=document.body,dialog=$('#dialog')
let page='land',tour=false,scene=0,chapter=0,previous='land',noUI=false
let world,loading,markers=[],audio=false,auto=false,elapsed=0
const view={x:.5,y:.5,zoom:1},goal={...view}
let sx=0,sy=0,mx=0,my=0,time=0,wt=0,ht=0
all('[data-icon]').forEach(n=>n.innerHTML=icons(n.dataset.icon))
ridges($('.ridge'))
const announce=s=>$('#status').textContent=s
function show(html){
  $('article').innerHTML=html
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
function hide(){dialog.close()}
$('#close').onclick=hide
dialog.addEventListener('click',e=>{
 const box=dialog.getBoundingClientRect()
 if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)hide()
})
const viewer=reader({$,all,icons,show,hide})
function tab(target){
 if(target!=='land')play(false)
 if(target!=='scroll')viewer.stop()
 page=root.dataset.page=target
 root.classList.toggle('inside',tour&&page==='land')
 all('main>section').forEach(s=>s.hidden=s.id!==page)
 all('[data-tab]').forEach(n=>{
   if(n.dataset.tab===page)n.setAttribute('aria-current','page')
   else n.removeAttribute('aria-current')
 })
 if(page==='history')story(chapter)
 if(page==='scroll')viewer.draw()
}
function inspect(vol,point,mag=1,y=450){
 hide()
 previous=page
 tab('scroll')
 viewer.select(vol,point,y,mag)
 $('#tourback').lastChild.textContent=previous==='history'?'返回往事':'返回画境'
}
$('#tourback').onclick=()=>tab(previous)
all('[data-tab]').forEach(n=>n.onclick=()=>{
 if(n.dataset.tab==='scroll'){
   if(page==='scroll')return
   if(tour)inspect(scene?1:0,scenes[scene].point)
   else inspect(2,16168)
 }else if(n.dataset.tab==='land'&&page==='land')home()
 else tab(n.dataset.tab)
})
$('#about').onclick=()=>show('<small>富春画境　/　展览说明</small><h2 id="heading">关于此卷</h2><p>元代黄公望《富春山居图》，纸本水墨。手卷自右向左展读，现存画心分藏于杭州与台北。</p><p>「沉浸漫游」依原卷局部创作五幕数字景观，以 AI 辅助生成场景和题字，用深度网格、实时水纹与飞鸟演绎空间。景名、人物细节、天气和光影均为艺术想象。声音由浏览器实时合成。</p><p>「原卷鉴赏」采用维基共享资源标注为公有领域的馆藏影像，含卷前、卷后的题字与题跋。卷轴装裱为虚拟示意。「山水合璧」将画心等高并置，保留分界，不推测缺失部分的长度。</p><h3>史料及图像出处</h3>'+sources.map(([t,href])=>'<a href="'+href+'" target="_blank" rel="noopener">'+t+' ↗</a>').join('')+'<a href="'+asset('OFL.txt')+'" target="_blank">字体　Noto Serif SC · OFL ↗</a>')
$('#sound').onclick=()=>{
  audio=!audio
  environment(scene,audio)
  $('#sound').setAttribute('aria-pressed',audio)
  $('#sound').setAttribute('aria-label',$('#sound').title=(audio?'关闭':'开启')+'环境音')
  announce(audio?'环境音已开启':'环境音已关闭')
}
const full=$('#full')
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled) full.hidden=true
full.onclick=async()=>{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
}
for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,()=>{
 const on=document.fullscreenElement||document.webkitFullscreenElement
 full.innerHTML=icons(on?'exit':'full')
 full.setAttribute('aria-label',full.title=on?'退出全屏':'全屏')
})

function play(value){
 auto=value
 $('#auto').setAttribute('aria-pressed',auto)
 $('#auto i').innerHTML=icons(auto?'pause':'play')
 $('#auto span:last-child').textContent=auto?'暂停巡游':'自动巡游'
 $('#auto circle').style.strokeDashoffset=auto?100-elapsed/16*100:100
}
function clear(value){
 noUI=value
 root.classList.toggle('clean',value)
}
$('#clear').onclick=()=>clear(true)
$('#restore').onclick=()=>clear(false)
function note(n){
 play(false)
 const [,,,x,y,para]=scenes[scene].notes[n]
 const vol=scene?1:0
 const tabs=scenes[scene].notes.map(([,,name],i)=>'<button data-note="'+i+'" aria-pressed="'+(i===n)+'">'+name+'</button>').join('')
 show('<small>'+scenes[scene].name+'　/　笔墨细读</small><div class="notetabs" id="heading">'+tabs+'</div>'+crop(vol,x,850,440,y)+'<small class="caption">《'+works[vol].name+'》局部</small><p>'+para+'</p><button class="link" id="readnote">在原卷中查看'+icons('long')+'</button>')
 all('[data-note]').forEach(b=>b.onclick=()=>note(+b.dataset.note))
 $('#readnote').onclick=()=>inspect(vol,x,1.68,y)
}
function buildPins(){
 $('#markers').innerHTML=''
 markers=tour?scenes[scene].notes.map(([x,y,title],i)=>{
   const b=document.createElement('button')
   b.innerHTML='<i></i><span>'+title+'</span>'
   b.onclick=()=>note(i)
   $('#markers').append(b)
   return {x,y,position:(a,c)=>{
     b.hidden=a<.052||a>.945||(a>.862&&c>.34&&c<.65)||c<.17||c>.77||(a<.34&&c>.44&&innerWidth>760)||(innerWidth<=760&&c>.58&&a<.6)
     b.style.left=a*100+'%'
     b.style.top=c*100+'%'
   }}
 }):[]
}
async function backdrop(i){
 const still=$('.still'),canvas=$('#world canvas')
 const file=scenes[i].file
 const id=Symbol()
 loading=id
 if(still.dataset.scene!==file&&still.dataset.scene){
   $('#world').classList.add('loading')
   if(!reduce)await new Promise(r=>setTimeout(r,370))
 }
 if(id!==loading)return
 still.style.backgroundImage='url('+asset(file+'.webp')+')'
 still.dataset.scene=file
 canvas.style.opacity=0
 if(world){
   try{
     await world.load(i,file)
     if(id!==loading)return
     render()
     canvas.style.opacity=1
   }catch{world=null}
 }
 if(id===loading)$('#world').classList.remove('loading')
}
function reset(){
 goal.zoom=tour?1.12:1
 goal.x=tour?(innerWidth/innerHeight<.85?[.645,.747,.34,.763,.61][scene]:scenes[scene].focus[0]):.5
 goal.y=tour?scenes[scene].focus[1]:.5
}
function setScene(n,enter=true){
 const last=scene
 tour=enter
 elapsed=0
 scene=(n+scenes.length)%scenes.length
 root.classList.toggle('inside',tour)
 $('.opening').hidden=tour
 $('.journey').hidden=!tour
 $('#num').textContent=two(scene+1)
 const current=scenes[scene]
 $('#part').textContent='第'+['一','二','三','四','五'][scene]+'景　 /　'+(scene?'无用师卷':'剩山图')
 $('#scenetitle').textContent=current.name
 $('#verse').textContent=current.line
 all('#stops button').forEach((b,i)=>b.setAttribute('aria-pressed',i===scene))
 buildPins()
 reset()
 if(last!==scene){
   Object.assign(view,goal,{zoom:1})
   backdrop(scene)
   if(audio)environment(scene,true)
 }
 if(tour){
   announce(current.name)
   if(!reduce) $('.tourtitle').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:820})
 }
}
const manual=n=>{play(false);setScene(n)}
function home(){
 tab('land')
 clear(false)
 play(false)
 setScene(0,false)
}
all('[data-home]').forEach(b=>b.onclick=home)
$('#enter').onclick=()=>{manual(0);$('.hint').classList.add('explain')}
$('#notes').onclick=()=>note(0)
$('#compare').onclick=()=>inspect(scene?1:0,scenes[scene].point)
$('#prev').onclick=()=>manual(scene-1)
$('#next').onclick=()=>manual(scene+1)
$('#auto').onclick=()=>{if(!tour)setScene(0);play(!auto)}
scenes.forEach((s,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<i></i><span>'+s.name+'</span>'
 b.onclick=()=>manual(i)
 $('#stops').appendChild(b)
})
const magnify=k=>{
 if(!tour)return
 play(false)
 goal.zoom=clamp(goal.zoom*k,1,2.4)
}
$('#closer').onclick=()=>magnify(1.22)
$('#farther').onclick=()=>magnify(1/1.22)
$('#reset').onclick=()=>{play(false);reset()}
gestures($('#world'),(dx,dy)=>{
 if(!tour)return
 goal.x=clamp(goal.x-dx*wt/innerWidth,wt/2,1-wt/2)
 goal.y=clamp(goal.y-dy*ht/innerHeight,ht/2,1-ht/2)
},magnify,()=>{if(tour)play(false)})
window.addEventListener('pointermove',e=>{
 if(reduce||e.pointerType!=='mouse')return
 mx=e.clientX/innerWidth-.5
 my=e.clientY/innerHeight-.5
})
function render(){
 const w=innerWidth,h=innerHeight
 const ar=w/h
 const mobile=!tour?clamp((1.08-ar)/.47,0,1):0
 const track=auto&&!reduce?(.5-.5*Math.cos(elapsed*Math.PI/16)):0
 const z=tour?.045+.079*track:0
 const scale=Math.max(1,ar/(1672/941))*1.024*view.zoom*(1-.155*mobile)*(1+track*.175)
 wt=ar/(1672/941)/scale
 ht=1/scale
 const pan=track*(ar<.85?.035:[.044,.06,-.067,.073,-.105][scene])
 const centerX=clamp(view.x+.045*mobile+pan,wt/2+.01,.99-wt/2)
 const centerY=clamp(view.y-.113*mobile+(!tour?Math.max(0,1-ht)*.166:track*.016),.508*ht-.27*mobile,1-.508*ht)
 if(world){
   world.draw({time,w,h,width:wt,height:ht,centerX,centerY,z,dx:sx*(tour?.073:.048)+.009*Math.sin(time*.26),dy:-sy*.032+.004*Math.cos(time*.29),mobile,markers})
 }
 const still=$('.still')
 if(!world||$('#world canvas').style.opacity==='0'){
   still.style.backgroundSize=(100/wt)+'% '+(100/ht)+'%'
   still.style.backgroundPosition=((.5-centerX/wt)*w)+'px '+((.5-centerY/ht)*h)+'px'
   for(const m of markers)m.position(.5+(m.x-centerX)/wt,.5+(m.y-centerY)/ht)
 }
}
let lastTime=0
function animate(t){
 requestAnimationFrame(animate)
 const dt=Math.min(.2,(t-lastTime)/1000)
 if(dt<.0155||page!=='land'||document.hidden)return
 lastTime=t
 if(dialog.open)return
 if(!reduce)time+=dt
 if(auto){
   elapsed+=dt
   $('#auto circle').style.strokeDashoffset=100-100*elapsed/16
   if(elapsed>=16)setScene(scene+1)
 }
 const k=reduce?1:1-Math.exp(-dt*4)
 sx+=(mx-sx)*k
 sy+=(my-sy)*k
 for(const key in goal)view[key]+=(goal[key]-view[key])*k
 render()
}
function story(n){
 chapter=(n+chapters.length)%chapters.length
 const [year,period,title,a,b,vol,x,label]=chapters[chapter]
 const node=$('#chapter')
 node.innerHTML='<div class="prose"><small>'+period+'</small><h2>'+title+'</h2><p>'+a+'</p><p>'+b+'</p><button id="artifact" class="link">'+(vol===2?'看山水合璧':'查看原卷')+icons('long')+'</button></div><figure>'+crop(vol,x,chapter===0?980:chapter===1?940:chapter===2?1010:chapter===4?1280:1390)+'<figcaption>'+label+'</figcaption></figure>'
 $('#artifact').onclick=()=>inspect(vol,x)
 $('#years').innerHTML='<button id="earlier" aria-label="上一篇">'+icons('left')+'</button>'+chapters.map(([year],i)=>'<button data-year="'+i+'" aria-pressed="'+(i===chapter)+'">'+year+'</button>').join('')+'<button id="later" aria-label="下一篇">'+icons('right')+'</button>'
 $('#earlier').onclick=()=>story(chapter-1)
 $('#later').onclick=()=>story(chapter+1)
 all('[data-year]').forEach(b=>b.onclick=()=>story(+b.dataset.year))
 $('#history').scrollTop=0
 announce(year+' '+title)
 if(!reduce)node.animate([{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:510})
}
document.addEventListener('keydown',e=>{
 if(dialog.open||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape'){
   if(noUI)clear(false)
   else if(page==='scroll') tab(previous)
   else home()
 }
 const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
 if(dir){
   e.preventDefault()
   if(page==='scroll')viewer.move(dir)
   else if(page==='history')story(chapter+dir)
   else manual(scene+dir)
 }
 if(e.code==='Space'&&!e.target.closest('button')){
   e.preventDefault()
   if(page==='scroll')viewer.toggle()
   else if(page==='land')$('#auto').click()
 }
})
document.addEventListener('visibilitychange',()=>{if(audio)environment(scene,!document.hidden)})
setScene(0,false)
render()
requestAnimationFrame(animate)
import('./world').then(async({createWorld})=>{
 world=await createWorld($('#world canvas'))
 if(world)await backdrop(scene)
}).catch(()=>{world=null})
