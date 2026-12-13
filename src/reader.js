import {pieces,crop,asset} from './art'
import {works,index} from './content'
import {gestures} from './input'

export function reader({$,all,icons,show,hide}){
 const table=$('#table'),paper=$('#paper'),map=$('.overview')
 const canvas=document.createElement('canvas')
 table.append(canvas)
 let volume=0,list,center,zoom=1,dy=0,width,scale,roll=false,flat=false,model,playingFrom,tx=0,ty=0,ready=false
 const bound=(v,a,b)=>Math.min(b,Math.max(a,v))
 const size=()=>works[volume].width
 const visible=()=>!$('#scroll').hidden
 function draw(){
   if(!visible()||!list)return
   const w=table.clientWidth,h=table.clientHeight
   if(!w||!h)return
   const normal=flat||!model
   const fit=Math.min(h/1340,w/1380)
   scale=normal?Math.min(h/940,w/1040)*zoom:fit
   width=w/scale-(normal?0:478)
   const clampWidth=Math.min(width,size())/2
   center=bound(center,clampWidth,size()-clampWidth)
   const maxy=Math.max(0,450-h/scale/2)
   dy=bound(dy,-maxy,maxy)
   const marker=map.firstElementChild
   const fraction=Math.min(1,width/size())
   marker.style.width=fraction*100+'%'
   marker.style.left=(center/size()-.5*fraction)*100+'%'
   map.setAttribute('aria-valuenow',Math.round(100-100*center/size()))
   paper.hidden=!normal
   canvas.hidden=normal
   if(!normal)model.draw({list,center,py:dy,width,w,h,tiltX:tx,tiltY:ty})
   else{
     paper.style.width=size()*scale+'px'
     paper.style.transform='translate3d('+(w/2-center*scale)+'px,'+(h/2+(dy-450)*scale)+'px,0)'
     paper.querySelectorAll('img[data-src]').forEach(img=>{
       if(Math.abs(+img.dataset.x-center)<width/2+2100){
         img.src=img.dataset.src
         img.removeAttribute('data-src')
       }
     })
   }
   $('#scale').innerText=Math.round(zoom*100)+'%'
   $('#minus').disabled=zoom<=.51
   $('#plus').disabled=zoom>=3.99
   $('#flat').innerHTML=icons(normal?'scroll':'flat')+'<span>'+(normal?'立卷':'平展')+'</span>'
 }
 const playback=on=>{
   roll=on
   $('#roll').innerHTML=icons(on?'pause':'play')+'<span>'+(on?'暂停':'自动展卷')+'</span>'
   if(on){
     if(center<=Math.min(width,size())/2+1)center=size()
     playingFrom=performance.now()
     requestAnimationFrame(frame)
   }
 }
 function frame(t){
   if(!roll||!visible())return
   center-=Math.min(.08,(t-playingFrom)/1000)*68/scale
   playingFrom=t
   draw()
   if(center<=Math.min(width,size())/2)playback(false)
   else requestAnimationFrame(frame)
 }
 function select(vol=volume,x,y=450,mag=1){
   playback(false)
   if(!ready){
     ready=true
     import('./mount').then(({createMount})=>{
       model=createMount(canvas,draw)
       if(!model)$('#flat').hidden=true
       draw()
     }).catch(()=>{$('#flat').hidden=true})
   }
   volume=vol
   const work=works[volume]
   center=x??work.start
   flat=mag!==1
   dy=y-450
   zoom=mag
   list=pieces(vol)
   all('[data-vol]').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===vol))
   $('.museum').textContent=work.caption
   paper.innerHTML=crop(vol,work.width/2,work.width).replaceAll('src=','data-src=')
   paper.querySelectorAll('img').forEach((img,i)=>img.dataset.x=list[i].x+list[i].w/2)
   map.querySelectorAll('img').forEach(m=>m.remove())
   if(vol===2){
     for(const [id,offset,len,left] of [[1,9580,16158,0],[0,403,1449,16176]]){
       const img=new Image()
       img.src=asset('art/'+works[id].key+'.webp')
       img.style.cssText='position:absolute;height:100%;width:'+100*works[id].width/size()+'%;left:'+100*(left-offset)/size()+'%;clip-path:inset(0 '+100*(1-(offset+len)/works[id].width)+'% 0 '+100*offset/works[id].width+'%)'
       img.alt=''
       map.appendChild(img)
     }
   }
   map.style.backgroundImage=vol===2?'none':'url('+asset('art/'+work.key+'.webp')+')'
   draw()
 }
 function change(factor,atX=0,atY=0){
   playback(false)
   const sourceX=center+atX/scale,sourceY=dy-atY/scale
   zoom=bound(zoom*factor,.5,4)
   flat=true
   draw()
   center=sourceX-atX/scale
   dy=sourceY+atY/scale
   draw()
 }
 all('[data-vol]').forEach((button,i)=>button.onclick=()=>select(i))
 $('#plus').onclick=()=>change(1.28)
 $('#minus').onclick=()=>change(1/1.28)
 $('#scale').onclick=()=>{zoom=1;dy=0;draw()}
 $('#flat').onclick=()=>{flat=!flat;zoom=1;dy=0;draw()}
 $('#roll').onclick=()=>playback(!roll)
 $('#read').onclick=()=>{
   show('<small>由右至左　/　'+works[volume].name+'</small><h2 id="heading">卷中索引</h2><div class="contents">'+index[volume].map(([x,title],i)=>'<button data-locate="'+x+'"><span>0'+(i+1)+'</span>'+title+icons('right')+'</button>').join('')+'</div><p>按住画面左右拖动，或轻点下方缩略图定位。滚轮和双指可缩放。点击百分比复位。</p>')
   all('[data-locate]').forEach(b=>b.onclick=()=>{hide();playback(false);center=+b.dataset.locate;dy=0;draw()})
 }
 const locate=e=>{
   playback(false)
   const box=map.getBoundingClientRect()
   center=(e.clientX-box.x)/box.width*size()
   draw()
 }
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);locate(e)}
 map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))locate(e)}
 table.onpointermove=e=>{
   if(e.pointerType==='mouse'&&!flat){
     const b=table.getBoundingClientRect()
     tx=(e.clientX-b.x)/b.width*2-1
     ty=(e.clientY-b.y)/b.height*2-1
     draw()
   }
 }
 gestures(table,(x,y)=>{playback(false);center-=x/scale;dy+=y/scale;draw()},change,()=>{playback(false)})
 window.addEventListener('resize',draw)
 return {select,draw,stop:()=>playback(false),move:dir=>{playback(false);center+=dir*width*.66;draw()},toggle:()=>playback(!roll)}
}
