import './exhibition.css'
import {scenes,works,chapters,sources} from './content'
import {icons,ridges} from './draw'
import {crop,asset} from './art'
import {gestures} from './input'
import {views} from './views'
import {walking} from './walk'
import {reader} from './reader'
import {environment} from './audio'

const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const two=x=>String(x).padStart(2,'0')
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const root=document.body,dialog=$('#dialog')
let page='land',tour=false,scene=0,chapter=0,previous='land',noUI=false
let comparing=false,studying=false,roam=false,transfer=true
const walker=walking($)
let world,markers=[],audio=false,auto=false,elapsed=0,turning=false,wire=false,time=0
const view={x:0,y:0,z:0,yaw:0,pitch:18,range:130},goal={...view}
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
 if(target!=='land'){stopMotion();compare(false)}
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
$('#about').onclick=()=>show('<small>富春画境　/　展览说明</small><h2 id="heading">关于此卷</h2><p>元代黄公望《富春山居图》，纸本水墨。手卷自右向左展读，现存画心分藏于杭州与台北。</p><p>「三维漫游」用 Blender 建模，五处取景共用一片山水。依据原作的峰形、岸线、树丛和舟屋安排空间。手卷把不同视点画在一起，山背、间距、高度与卷外部分是推演。山体、树木和船屋均可环视，点击「线框」可查看网格。按住 Shift 或鼠标右键拖动可平移视点。</p><p>《剩山图》以原画画幅设定正观相机。「原画视角」将扫描件的墨色投射到从该机位可见的山石、房屋与树木表面。关掉「原墨」可单独看建模与程序绘制的皴线。水面、山背和新显露的部分另行绘制，印章只在原卷中保留。进入「自由漫游」后，近景用模型和实时笔墨呈现。用 W A S D 移动，Q 降低、E 升高。也可拖动左下方的圆盘移动视点。</p><p>首页的五个题字取自《剩山图》卷前题字，重新横排。纸纹取自《无用师卷》的空白处。景名为本展拟定，声音由浏览器合成。</p><p>「原卷鉴赏」采用维基共享资源标注为公有领域的馆藏影像，含卷前、卷后的题字与题跋。卷轴装裱为虚拟示意。「山水合璧」将画心等高并置，保留分界，不推测缺失部分的长度。</p><h3>史料及图像出处</h3>'+sources.map(([t,href])=>'<a href="'+href+'" target="_blank" rel="noopener">'+t+' ↗</a>').join('')+'<a href="'+asset('OFL.txt')+'" target="_blank">字体　Noto Serif SC · OFL ↗</a>')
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
 if(value){spin(false);reset()}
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
 stopMotion()
 const [,x,y,para]=scenes[scene].notes[n]
 const vol=scene?1:0
 const tabs=scenes[scene].notes.map(([name],i)=>'<button data-note="'+i+'" aria-pressed="'+(i===n)+'">'+name+'</button>').join('')
 show('<small>'+scenes[scene].name+'　/　笔墨细读</small><div class="notetabs" id="heading">'+tabs+'</div>'+crop(vol,x,850,440,y)+'<small class="caption">《'+works[vol].name+'》局部</small><p>'+para+'</p><button class="link" id="readnote">在原卷中查看'+icons('long')+'</button>')
 all('[data-note]').forEach(b=>b.onclick=()=>note(+b.dataset.note))
 $('#readnote').onclick=()=>inspect(vol,x,1.68,y)
}
function buildPins(){
 $('#markers').innerHTML=''
 markers=tour?scenes[scene].notes.map(([title],i)=>{
   const b=document.createElement('button')
   b.innerHTML='<i></i><span>'+title+'</span>'
   b.onclick=()=>note(i)
   $('#markers').append(b)
   return {position:(a,c)=>{
     b.hidden=a<.052||a>.945||(a>.862&&c>.34&&c<.65)||c<.17||c>.77||(a<.34&&c>.44&&innerWidth>760)||(innerWidth<=760&&c>.58&&a<.6)
     b.style.left=a*100+'%'
     b.style.top=c*100+'%'
   }}
 }):[]
}
function spin(value){
 turning=value
 $('#around').setAttribute('aria-pressed',value)
 $('#around').title=value?'暂停环绕':'环绕山水'
}
function stopMotion(){
 play(false)
 spin(false)
}
function reset(){
 const v=views[scene]
 const narrow=!studying&&!comparing&&innerWidth/innerHeight<.91
 const [x,y,z]=comparing?v.match.focus:tour?(narrow?v.narrow:v.at):(narrow?[14,-1,26]:[-3.2,0,17])
 Object.assign(goal,{x,y,z,range:comparing?v.match.distance:tour?v.distance*(narrow?1.09:1):(narrow?158:137),pitch:comparing?v.match.pitch:tour?v.pitch:16,yaw:360*Math.round(view.yaw/360)})
 $('#above').setAttribute('aria-pressed',false)
}
let idle
function wakeStudio(){
 if(!studying)return
 root.classList.add('activeTools')
 clearTimeout(idle)
 idle=setTimeout(()=>root.classList.remove('activeTools'),3000)
}
window.addEventListener('pointermove',wakeStudio,{passive:true})
window.addEventListener('pointerdown',wakeStudio,{passive:true})
function studio(mode){
 if(!world)return
 stopMotion()
 setWire(false)
 if(roam)walker.end()
 studying=mode==='study'
 roam=mode==='walk'
 root.classList.toggle('studying',studying)
 root.classList.toggle('walking',roam)
 wakeStudio()
 transfer=true
 updateInkButton()
 if(roam)walker.start()
 else {reset();Object.assign(view,goal)}
 if(mode){
   if(document.activeElement.matches('button:focus-visible'))$('#leave').focus({preventScroll:true})
 }else $('#register').focus({preventScroll:true})
}
function updateInkButton(){
 $('#seeInk').setAttribute('aria-pressed',transfer)
 $('#seeInk').textContent=transfer?'原墨开':'原墨关'
}
$('#seeInk').onclick=()=>{transfer=!transfer;updateInkButton()}
$('#studyReset').onclick=reset
$('#register').onclick=()=>studio('study')
$('#goWalk').onclick=$('#walk').onclick=()=>studio('walk')
$('#leave').onclick=()=>studio(null)
function refreshFallback(){
 if(world)return
 const still=$('.still')
 still.innerHTML=tour?crop(scene?1:0,scenes[scene].point,scene?1610:1450):''
}
function setScene(n,enter=true){
 const last=scene
 compare(false)
 tour=enter
 elapsed=0
 scene=(n+scenes.length)%scenes.length
 root.classList.toggle('inside',tour)
 $('.opening').hidden=tour
 $('.journey').hidden=!tour
 $('#num').textContent=two(scene+1)
 $('#register').hidden=$('#walk').hidden=scene!==0
 const current=scenes[scene]
 $('#part').textContent='第'+['一','二','三','四','五'][scene]+'景　 /　'+(scene?'无用师卷':'剩山图')
 $('#scenetitle').textContent=current.name
 $('#verse').textContent=current.line
 all('#stops button').forEach((b,i)=>b.setAttribute('aria-pressed',i===scene))
 buildPins()
 reset()
 if(last!==scene&&audio)environment(scene,true)
 refreshFallback()
 if(tour){
   announce(current.name)
   if(!reduce) $('.tourtitle').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:820})
 }
}
const manual=n=>{stopMotion();setScene(n)}
function home(){
 tab('land')
 clear(false)
 stopMotion()
 setWire(false)
 setScene(0,false)
}
all('[data-home]').forEach(b=>b.onclick=home)
$('#enter').onclick=()=>{manual(0);$('.hint').classList.add('explain')}
$('#notes').onclick=()=>note(0)
function compare(enable){
 if(comparing===enable)return
 comparing=enable
 root.classList.toggle('comparing',enable)
 if(enable){
   stopMotion()
   setWire(false)
   reset()
   const [center,span]=views[scene].match.scan
   $('#pair').textContent=two(scene+1)+' / 05'
   $('#land').style.setProperty('--aspect',span/900)
   $('.original').innerHTML='<small>原作　·　'+works[scene?1:0].name+'</small>'+crop(scene?1:0,center,span)
   $('#modelCaption').textContent='三维推演　·　'+scenes[scene].name
   $('#unmatch').focus()
 }else reset()
}
$('#compare').onclick=()=>{if(world)compare(true);else inspect(scene?1:0,scenes[scene].point)}
function moveMatch(dir){
 const origin=document.activeElement
 manual(scene+dir)
 compare(true)
 if(origin.closest('.matches'))origin.focus()
}
$('#prevMatch').onclick=()=>moveMatch(-1)
$('#nextMatch').onclick=()=>moveMatch(1)
$('#unmatch').onclick=()=>{compare(false);$('#compare').focus()}
$('#readall').onclick=()=>inspect(scene?1:0,scenes[scene].point)
$('#prev').onclick=()=>manual(scene-1)
$('#next').onclick=()=>manual(scene+1)
$('#auto').onclick=()=>{if(!tour)setScene(0);play(!auto)}
scenes.forEach((s,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<i></i><span>'+s.name+'</span>'
 b.onclick=()=>manual(i)
 $('#stops').appendChild(b)
})
function setWire(on){
 wire=on
 $('#mesh').setAttribute('aria-pressed',wire)
 root.classList.toggle('wire',wire)
}
$('#mesh').onclick=()=>setWire(!wire)
$('#around').onclick=()=>{
 play(false)
 if(!turning){
   goal.pitch=Math.max(goal.pitch,34)
   if(scene===0)goal.x=18
   goal.range=Math.max(92,goal.range)
 }
 spin(!turning)
}
$('#above').onclick=()=>{
 stopMotion()
 if(goal.pitch>65){reset();return}
 goal.pitch=78
 goal.range=Math.max(104,goal.range)
 $('#above').setAttribute('aria-pressed',true)
}
const magnify=k=>{
 if(!tour)return
 if(roam){walker.move(k);return}
 stopMotion()
 goal.range=clamp(goal.range/k,32,218)
}
$('#closer').onclick=()=>magnify(1.23)
$('#farther').onclick=()=>magnify(1/1.23)
$('#reset').onclick=()=>{stopMotion();reset();setWire(false)}
gestures($('#world'),(dx,dy,shift)=>{
 if(!tour)return
 if(roam){walker.turn(dx,dy);return}
 const f=goal.range*.54/$('#world').clientHeight
 if(shift){
   const a=goal.yaw*Math.PI/180
   goal.x=clamp(goal.x+f*(dy*Math.sin(a)-dx*Math.cos(a)),-445,45)
   goal.y=clamp(goal.y+f*(dy*Math.cos(a)+dx*Math.sin(a)),-28,60)
 }else{
   goal.yaw-=dx*240/$('#world').clientWidth
   goal.pitch=clamp(goal.pitch+dy*125/$('#world').clientHeight,6,87)
   $('#above').setAttribute('aria-pressed',goal.pitch>65)
 }
},magnify,()=>{if(tour)stopMotion()})
$('#world').oncontextmenu=e=>{if(tour)e.preventDefault()}
function render(){
 const area=$('#world')
 if(!world||!area.clientWidth||!area.clientHeight)return
 const cover=!tour
 const active=roam?walker.camera:view
 const azimuth=active.yaw+(cover?1.9*Math.sin(time*.14):0)
 const direction=Math.round((azimuth%360+360)%360)%360
 const label=direction+'° · '+Math.round(active.pitch)+'°'
 if($('#degrees').textContent!==label)$('#degrees').textContent=label
 world.draw({time,w:area.clientWidth,h:area.clientHeight,target:[active.x,active.y,active.z],azimuth,pitch:active.pitch,
   distance:active.range,markers,index:scene,clean:noUI||studying||roam,wire,cover,study:comparing||studying,roam,transfer})
}
let lastTime=0
function animate(t){
 requestAnimationFrame(animate)
 const dt=Math.min(.24,(t-lastTime)/1000)
 if(dt<(tour ? .015 : .039)||page!=='land'||document.hidden||dialog.open)return
 lastTime=t
 if(!reduce)time+=dt
 if(roam){walker.step(dt,world.elevation);render();return}
 if(turning)goal.yaw+=dt*9
 if(auto&&(world||root.classList.contains('fallback'))){
   elapsed+=dt
   const u=elapsed/16
   $('#auto circle').style.strokeDashoffset=100-100*u
   if(elapsed>=16)setScene(scene+1)
   else if(!reduce){
     const v=views[scene]
     goal.yaw=360*Math.round(view.yaw/360)+sinusoid(u)*29
     goal.pitch=v.pitch+Math.sin(u*Math.PI)*15
     goal.range=v.distance*(1-.18*Math.sin(u*Math.PI))
   }
 }
 const k=reduce?1:1-Math.exp(-dt*(Math.abs(goal.x-view.x)>16?2.35:6.2))
 for(const key in goal){
   const delta=goal[key]-view[key]
   view[key]=Math.abs(delta)<.001?goal[key]:view[key]+delta*k
 }
 render()
}
function sinusoid(u){return Math.sin(u*Math.PI*2)*Math.sin(u*Math.PI)}
window.addEventListener('resize',()=>{reset()})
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
 if(studying||roam){
   if(e.key==='Escape')studio(null)
   return
 }
 if(e.key==='Escape'){
   if(comparing)$('#unmatch').click()
   else if(noUI)clear(false)
   else if(page==='scroll') tab(previous)
   else home()
 }
 const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
 if(dir){
   e.preventDefault()
   if(page==='scroll')viewer.move(dir)
   else if(page==='history')story(chapter+dir)
   else if(comparing)moveMatch(dir)
   else manual(scene+dir)
 }
 if(e.code==='Space'&&!comparing&&!e.target.closest('button')){
   e.preventDefault()
   if(page==='scroll')viewer.toggle()
   else if(page==='land')$('#auto').click()
 }
})
document.addEventListener('visibilitychange',()=>{if(audio)environment(scene,!document.hidden)})
setScene(0,false)
Object.assign(view,goal)
root.classList.add('preparing')
requestAnimationFrame(animate)
async function start(){
 try{
   const {createWorld}=await import('./world')
   world=await createWorld($('#world canvas'))
   if(!world)throw Error('WebGL 2 unavailable')
   render()
   $('#world canvas').style.opacity=1
   $('.still').hidden=true
   if(['#sheng','#walk','#compare'].includes(location.hash)&&page==='land'&&!tour){
     manual(0)
     if(location.hash==='#compare')compare(true)
     else studio(location.hash==='#sheng'?'study':'walk')
     if(roam)walker.step(0,world.elevation)
     render()
   }
 }catch(error){
   console.warn(error)
   world=null
   root.classList.add('fallback')
   $('.loadinglabel').textContent='当前设备未能载入三维模型，正在展示原卷局部'
   refreshFallback()
 }finally{root.classList.remove('preparing')}
}
start()
