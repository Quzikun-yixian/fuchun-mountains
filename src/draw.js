const paths={
 steps:'<path d="M5 11C3 5 5 2 7 2c3 0 4 4 3 9zm1 3h4v2a2 2 0 0 1-4 0zm8 1c-1-5 0-9 3-9 2 0 4 3 2 9zm0 3h4v2a2 2 0 0 1-4 0z"/>',
 above:'<path d="m2 12 10-6 10 6-10 6zM2 16l10 6 10-6M12 1v8m-3-3 3 3 3-3"/>',
 around:'<path d="M17 8c4 .9 6 3.2 5 5.5C20 18 4 18 2 13.5 1 11 4 9 7 8M5 5l3 3-2 4"/><circle cx="12" cy="11" r="2"/>',
 wire:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 20V12l9-5M3 7l9 5m0-10V12L3 17m9-5 9 5"/>',
 about:'<circle cx="12" cy="12" r="9.1"/><path d="M12 11v5m0-9v.6"/>',
 full:'<path d="M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5"/>',
 exit:'<path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/>',
 play:'<path d="M8 5.5 18.7 12 8 18.5Z" stroke="none" fill="currentColor"/>',
 pause:'<path d="M9 6v12m6-12v12" stroke-width="2.5"/>',
 right:'<path d="m9 5.5 6.5 6.5L9 18.5"/>',
 left:'<path d="M15 5.5 8.5 12l6.5 6.5"/>',
 long:'<path d="M1 12h35l-7-5m7 5-7 5"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 list:'<path d="M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',
 minus:'<path d="M4 12h16"/>',
 flat:'<path d="M2 5h20v14H2zM5 5v14m14-14v14"/>',
 scroll:'<path d="M2 4h3v16H2zM19 4h3v16h-3zM5 6h14M5 18h14"/>',
 target:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.5"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
 eye:'<path d="M1 12Q12-3 23 12 12 27 1 12Z"/><circle cx="12" cy="12" r="3.5"/>'
}
export function icons(name){
 return '<svg viewBox="0 0 '+(name==='long'?38:24)+' 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>'
}

export function ridges(svg){
 let seed=1338
 const rand=()=>{seed=(seed*16807)%2147483647; return seed/2147483647}
 // Jagged crests with short 'hemp-fibre' contour strokes.
 let lines=''
 for(let layer=0;layer<3;layer++){
   const outline=[]
   for(let x=0;x<=800;x++){
     let summit=0
     for(const [i,h,w] of [[70,16,29],[136,22,19],[249,11,28],[299,25,15],[355,38,27],[415,13,20],[544,23,41],[612,14,24],[694,40,18],[734,15,17]]){
       summit=Math.max(summit,h*Math.exp(-.5*((x-i+layer*17)/w)**2))
     }
     const s=x+layer*32
     outline.push((53-Math.min(1,x/50,(800-x)/45)*(summit*(1-layer*.25)+2*Math.sin(s*.15)+1.45*Math.cos(s*.29)+3*rand()+layer)).toFixed(1))
   }
   lines+='<path d="M0 54 '+outline.map((y,i)=>'L'+i+' '+y).join('')+'L800 54Z" stroke-width=".82" fill-opacity=".06" opacity="'+(.46+layer*.16)+'"/>'
   for(let x=20;x<780;x+=3+Math.floor(rand()*5)){
     const y=+outline[x],h=(54-y)*(.2+rand()*.8)
     lines+='<path d="M'+x+' '+y+'q-3 5 -'+h*.69+' '+h+'" opacity=".45" stroke-width=".6" fill="none"/>'
   }
 }
 svg.innerHTML=lines
}
