import{W as _,P as q,S as H,B as D,a as O,b as J,c as K,A as N,d as Q,D as F,T as $,G as W,M as ee,F as te,e as z,f as oe,g as V,V as se,h as ae}from"./three.module-Cy2oMytb.js";import{a as Z}from"./index-DupkWlaD.js";const P=1672/941,ne=V.clamp,ie=`
varying vec2 v;
varying float distanceZ;
void main(){
  v=uv;
  distanceZ=-position.z;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`,re=`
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
}`;function ce(v){const s=new ae(1,1,447,253),{position:l,uv:n}=s.attributes;for(let i=0,t=0;i<254;i++){const r=ne(i-1,0,251),a=i===0?-.42:i===253?1.1:r/251;for(let o=0;o<448;o++,t++){const f=o/447,c=1/(.096+.48*v[r*448+o]/255);l.setXYZ(t,(f-.5)*c*P,(.5-a)*c,-c),n.setXY(t,f,a)}}return s}function le(){const v=new W,m=new ee({color:3157541,side:F,transparent:!0,opacity:.86}),u=[[0,0,0,1],[-.18,.12,-.14,.71],[-.39,.085,-.05,.84],[-.28,-.06,-.16,.54],[-.55,.19,-.35,.56],[-.72,.12,-.29,.46],[-.58,-.03,-.45,.38]];for(const[s,l,n,i]of u){const t=new W;for(const a of[-1,1]){const o=new D;o.setAttribute("position",new te([0,0,.02,.025,.02,.004,.084,.005,-.013,.056,.023,-.025,.014,.012,-.012,0,-.008,-.012],3)),o.setIndex([0,1,4,1,2,3,3,4,1,4,5,0]);const f=new z(o,m);f.scale.x=a,t.add(f)}const r=new z(new oe(1,6,5),m);r.scale.set(.012,.009,.047),t.add(r),t.position.set(s,l,n),t.scale.setScalar(i),t.rotation.y=.48+s*.15,v.add(t)}return v}async function he(v){const m=v.getContext("webgl2",{alpha:!0,antialias:!0});if(!m)return;const u=new _({canvas:v,context:m,alpha:!0,antialias:!0}),s=new q(2*Math.atan(.5)*180/Math.PI,P,.05,25),l=new H,n=le();l.add(n);const i=new D,t=new Float32Array(630);for(let e=0;e<t.length;e+=3)t[e]=(Math.random()-.5)*8,t[e+1]=(Math.random()-.5)*4,t[e+2]=-1.2-Math.random()*3;i.setAttribute("position",new O(t,3));const r=new J(i,new K({size:.011,color:16770729,transparent:!0,opacity:.42,depthWrite:!1,blending:N}));l.add(r);let a,o,f=0;const c={plate:{value:null},time:{value:0},scene:{value:0},portrait:{value:0}},j=new Q({uniforms:c,vertexShader:ie,fragmentShader:re,side:F}),C=new $;async function L(e,p){const h=++f,[g,M]=await Promise.all([C.loadAsync(Z(p+".webp")),fetch(Z(p+".bin")).then(k=>k.arrayBuffer())]);if(f!==h){g.dispose();return}if(M.byteLength!==448*252)throw Error("Missing scene geometry");a&&(l.remove(a),a.geometry.dispose(),c.plate.value.dispose()),o=new Uint8Array(M),c.plate.value=g,c.scene.value=e,a=new z(ce(o),j),l.add(a),n.visible=e!==4,r.visible=e!==2}let A,S;const b=new se;function R({time:e,w:p,h,centerX:g,centerY:M,width:k,height:E,dx:I,dy:T,z:U,markers:X,mobile:Y}){if(!a)return;(p!==A||h!==S)&&(u.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(32e5/(p*h)))),u.setSize(A=p,S=h,!1));const B=p/k,G=h/E;if(s.setViewOffset(B,G,B*g-p/2,G*M-h/2,p,h),s.position.set(I,T,-U),s.updateMatrixWorld(),c.time.value=e,c.portrait.value=Y,n.visible){const d=e%72;n.position.set(-1.28+.124*d,1.06+.105*Math.sin(d*.39),-3.7-Math.sin(d*.15)*.3),n.children.forEach((x,w)=>{const y=.46*Math.sin(e*(3.24+w*.12)+w*1.4)-.02;x.children[0].rotation.z=-y,x.children[1].rotation.z=y,x.rotation.z=.27*Math.cos(e*.57+w*2.1)}),n.children[0].children[0].material.opacity=.84*(1-V.smoothstep(d,48,63))*(d<2?.88:1)}r.position.set(.24*Math.sin(e*.3),.28*Math.cos(e*.23),0),r.rotation.z=e*.016,u.render(l,s);for(const d of X){const{x,y:w}=d,y=1/(.096+.48*o[Math.round(w*251)*448+Math.round(x*447)]/255);b.set((x-.5)*P*y,(.5-w)*y,-y).project(s),d.position((1+b.x)/2,(1-b.y)/2)}}return{draw:R,load:L}}export{he as createWorld};
