// Build with three@0.160.1 and esbuild: esbuild gear-source.js --bundle --minify --outfile=assets/model.js
import * as T from "three";
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const $=id=>document.getElementById(id), cvs=$('gear'), view=$('viewport');
const gl=new T.WebGLRenderer({canvas:cvs,alpha:true,antialias:true});
gl.setPixelRatio(Math.min(window.devicePixelRatio,1.8));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,80);
const pm=new T.PMREMGenerator(gl),room=new RoomEnvironment();
scene.environment=pm.fromScene(room,.03).texture;room.dispose();pm.dispose();
gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.28;
const rig=new T.Group(),hub=new T.Group();scene.add(rig);rig.add(hub);
const tau=2*Math.PI;
function light(col,pow,x,y,z){const l=new T.DirectionalLight(col,pow);l.position.set(x,y,z);scene.add(l)}
light(0xe4f6ff,3,3,6,5);light(0x87b9ff,4,-4,-1,-4);light(0xff9f54,3,5,-2,-2);
function metal(color,roughness=.29,metalness=.75){return new T.MeshStandardMaterial({color,roughness,metalness})}
const silver=metal(0xc3d1df),iron=metal(0x7488a1,.35,.68),gold=metal(0xff6909,.26,.61),dark=metal(0x202c3b,.3,.76),bright=metal(0xffffff,.16);
const circle=(r,x=0,y=0)=>new T.Path().absarc(x,y,r,0,tau,true);
function add(geo,mat,z=0,x=0,y=0,spread=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.userData={z,spread,mat};hub.add(m);return m
}
function extrude(shape,d,mat,z=0,b=.018,spread=0){
 const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:36});
 geo.translate(0,0,-d/2);return add(geo,mat,z,0,0,spread)
}
function ring(r,inside,d,mat,z,spread=0,b=.012){
 const s=new T.Shape();s.absarc(0,0,r,0,tau,false);s.holes.push(circle(inside));return extrude(s,d,mat,z,b,spread)
}
light(0xdce9ff,1.35,-5,-3,6);
const wheel=new T.Shape(),n=28;
for(let i=0;i<n;i++)for(let [t,r] of [[-.5,1.84],[-.32,1.84],[-.26,1.88],[-.205,2],[-.13,2.13],[.13,2.13],[.205,2],[.26,1.88],[.32,1.84]]){
 const a=tau*(i+t)/n;wheel[i===0&&t===-.5?'moveTo':'lineTo'](Math.cos(a)*r,Math.sin(a)*r)
}
wheel.closePath();wheel.holes.push(circle(1.59));extrude(wheel,.49,silver,0,.022);
const plate=new T.Shape();plate.absarc(0,0,1.60,0,tau,false);plate.holes.push(circle(.72));
for(let i=0;i<8;i++){
 const a=tau*i/8;plate.holes.push(circle(.301,1.15*Math.cos(a),1.15*Math.sin(a)))
}
extrude(plate,.237,iron,0,.032);
ring(.74,.49,.59,silver,0);
for(let s of [-1,1]){
 ring(1.74,1.715,.01,iron,.268*s,0,.003);
 ring(1.589,1.548,.04,gold,.18*s,0,.008);
 ring(.725,.51,.092,gold,.36*s,s*.64);
 ring(.59,.411,.2,dark,.522*s,s*1.12);
 ring(.555,.419,.03,bright,.635*s,s*1.12);
 ring(.418,.26,.24,silver,.716*s,s*1.53);
 ring(.408,.274,.035,iron,.863*s,s*1.53);
 for(let i=0;i<8;i++){
  const a=i*tau/8+tau/16,x=.627*Math.cos(a),y=.627*Math.sin(a);
  const bolt=add(new T.CylinderGeometry(.055,.055,.058,6),dark,.42*s,x,y,s*.64);bolt.rotation.x=Math.PI/2;
 }
}
ring(.401,.251,1.48,iron,0);
const wire=new T.MeshBasicMaterial({color:0x9fe5ff,wireframe:true,transparent:true,opacity:.32});
let angle=0,rx=.39,ry=-.6,explode=0,desired=0,zoom=1,spin=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,last=0,frame=0;
function size(){
 const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
 gl.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();request()
}
function draw(time){
 frame=0;if(!visible)return;
 const dt=Math.min(.09,(time-last)/1000);last=time;
 if(spin)angle+=dt*.24;
 explode+=(desired-explode)*(1-Math.exp(-dt*6));
 if(matchMedia("(prefers-reduced-motion: reduce)").matches)explode=desired;
 if(Math.abs(desired-explode)<.002)explode=desired;
 hub.rotation.z=angle;rig.rotation.set(rx,ry-explode*.36,0);
 for(let m of hub.children)m.position.z=m.userData.z+explode*m.userData.spread;
 camera.position.z=(8.25+explode*1.52)/Math.min(1,camera.aspect)/zoom;
 gl.render(scene,camera);
 if(spin||explode!==desired)request()
}
function request(){if(!frame&&visible)frame=requestAnimationFrame(draw)}
function motion(v){spin=v;$('spin').textContent=v?'توقف':'چرخش';$('spin').setAttribute('aria-pressed',v);request()}
function mode(id){
 desired=+(id==='apart');
 for(let m of hub.children)m.material=id==='mesh'?wire:m.userData.mat;
 document.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scene===id));request()
}
let drag;
cvs.onpointerdown=e=>{drag=[e.clientX,e.clientY];cvs.setPointerCapture(e.pointerId);motion(false)};
cvs.onpointermove=e=>{if(!drag)return;ry+=(e.clientX-drag[0])*.012;rx+=(e.clientY-drag[1])*.012;drag=[e.clientX,e.clientY];request()};
cvs.onlostpointercapture=()=>drag=null;
cvs.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();motion(false);rx+=.15*((e.key==='ArrowDown')-(e.key==='ArrowUp'));ry+=.15*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));request()}};
$('spin').onclick=()=>motion(!spin);
$('reset').onclick=()=>{rx=.39;ry=-.6;zoom=1;angle=0;mode('solid');request()};
$('near').onclick=()=>{zoom=Math.min(1.65,zoom+.15);request()};
$('far').onclick=()=>{zoom=Math.max(.65,zoom-.15);request()};
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>mode(b.dataset.scene));
new ResizeObserver(size).observe(view);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;request()}).observe(view);
size();motion(spin);cancelAnimationFrame(frame);draw(performance.now());view.classList.add("ready");
