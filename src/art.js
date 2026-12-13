import {works} from './content'

export const asset=name=>globalThis.galleryFiles?.[name]??'./'+name

// The two full facsimiles stay separate. The comparison view takes only the painted areas.
function segments(vol){
 if(vol!==2) return [[vol,0,works[vol].width,0]]
 return [[1,9580,25738,0],[0,403,1852,16176]]
}
export function pieces(vol){
 const result=[]
 for(const [id,start,end,x] of segments(vol)){
   const work=works[id]
   for(let i=Math.floor(start/1800);i*1800<end;i++){
     const offset=i*1800, tw=Math.min(work.width-offset,1800)
     const left=Math.max(start,offset),right=Math.min(end,offset+tw)
     result.push({src:asset('art/'+work.key+i+'.webp'),x:x+left-start,w:right-left,u:left-offset,tw})
   }
 }
 return result
}

export function crop(vol,point,width,height=900,y=450){
 const left=Math.min(works[vol].width-width,Math.max(0,point-width/2))
 const top=Math.max(0,Math.min(900-height,y-height/2))
 const layers=pieces(vol).filter(p=>p.x+p.w>=left && p.x<=left+width)
 return '<span class="crop" style="aspect-ratio:'+width+'/'+height+'">'+layers.map(p=>
   '<span style="left:'+100*(p.x-left)/width+'%;width:'+(100*p.w/width+.04)+'%"><img draggable="false" alt="" src="'+p.src+'" style="top:'+(-100*top/height)+'%;left:'+(-100*p.u/p.w)+'%;width:'+(100*p.tw/p.w)+'%;height:'+90000/height+'%"></span>'
 ).join('')+'</span>'
}
