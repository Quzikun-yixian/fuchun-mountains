import{ac as U,ad as _,U as P,Y as A,D as F,ak as T,v as y,i as V,E as G,al as Y,ah as q,X as B,ai as I,w as J}from"./three.module-BoRsxLts.js";function N(h,j){const b=h.getContext("webgl2",{antialias:!0,alpha:!0});if(!b)return;const g=new U({canvas:h,context:b,alpha:!0,antialias:!0}),x=new _,c=new P;x.add(c);const n=new A(-1,1,1,-1,.1,2e4);n.position.z=1e4;const M=new F(16774375,2.1);M.position.set(-2,3,7),x.add(M,new T(16775664,13351322,1.68));const m=new y({color:3546900,roughness:.42}),k=new y({color:11635275,metalness:.38,roughness:.38}),z=new y({color:14666913,roughness:.38}),R=[-1,1].map(()=>{const i=new P;function o(t,s,p,d){const r=new G(new Y(t,t,s,56),d);r.position.y=p,i.add(r)}o(66,1032,0,z),o(34,1270,0,m);for(const t of[-1,1])o(43,70,584*t,m),o(46,12,618*t,k),o(41,10,548*t,k),o(50,12,521*t,m),o(38,8,633*t,z);return c.add(i),i}),W=`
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
 }`,E=`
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
 }`,w={offset:{value:0},radiusX:{value:0}},H=new V,f=new Map;function S(i,o,t,s,p=0,d=1){const r=new q(o,t,Math.ceil(o/5),6);r.translate(i+o/2,0,0);const u=r.attributes.uv;for(let v=0;v<u.count;v++)u.setX(v,B.lerp(p,d,u.getX(v)));const l=s?H.load(s,()=>{a.visible=!0,j()},void 0,()=>{h.hidden=!0}):null;l&&(l.anisotropy=Math.min(8,g.capabilities.getMaxAnisotropy()));const e=new I({uniforms:{...w,kind:{value:s?0:1},original:{value:l}},vertexShader:W,fragmentShader:E,side:J}),a=new G(r,e);return a.frustumCulled=!1,a.visible=!s,c.add(a),()=>{c.remove(a),r.dispose(),e.dispose(),l?.dispose()}}let X,C,D,L;function O({list:i,center:o,py:t,width:s,w:p,h:d,tiltX:r,tiltY:u}){(p!==C||d!==D)&&(g.setPixelRatio(Math.min(2,devicePixelRatio)),g.setSize(C=p,D=d,!1));const l=s/2+106.814;if(n.left=-l-132,n.right=-n.left,n.top=n.right*d/p,n.bottom=-n.top,n.updateProjectionMatrix(),c.rotation.set(-.13-u*.16,r*.19,-.012*r),c.position.y=t,w.offset.value=o,w.radiusX.value=l,R.forEach((e,a)=>e.position.set((2*a-1)*s/2,0,68)),L!==i){for(const a of f.values())a();f.clear(),L=i,X?.(),X=S(-3500,Math.ceil(i.at(-1).x+i.at(-1).w)+7e3,1024,null);const e=c.children.at(-1);e.position.z=-.01,e.renderOrder=-1,e.material.depthWrite=!1}for(const e of i){const a=e.x+e.w>o-l-130&&e.x<o+l+130;a&&!f.has(e)&&f.set(e,S(e.x,e.w,900,e.src,e.u/e.tw,(e.u+e.w)/e.tw)),!a&&f.has(e)&&(f.get(e)(),f.delete(e))}g.render(x,n)}return{draw:O}}export{N as createMount};
