(() => {
const canvas=document.getElementById("renderCanvas");
const engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,antialias:true,powerPreference:"high-performance"});
engine.setHardwareScalingLevel(Math.min(1.5,window.devicePixelRatio>1?1.25:1));
const scene=new BABYLON.Scene(engine); scene.clearColor=new BABYLON.Color4(.53,.72,.84,1);
scene.fogMode=BABYLON.Scene.FOGMODE_EXP2;scene.fogDensity=.0008;scene.fogColor=new BABYLON.Color3(.68,.79,.87);
const camera=new BABYLON.ArcRotateCamera("camera",-Math.PI/2,1.18,30,new BABYLON.Vector3(0,3,0),scene);
camera.lowerRadiusLimit=12;camera.upperRadiusLimit=55;camera.wheelPrecision=35;camera.attachControl(canvas,true);camera.panningSensibility=0;
const hemi=new BABYLON.HemisphericLight("sky",new BABYLON.Vector3(0,1,0),scene);hemi.intensity=.9;
const sun=new BABYLON.DirectionalLight("sun",new BABYLON.Vector3(-.5,-1,.35),scene);sun.position=new BABYLON.Vector3(80,120,-80);sun.intensity=1.35;
const mat=(name,color,metal=0,rough=.6)=>{let m=new BABYLON.PBRMaterial(name,scene);m.albedoColor=BABYLON.Color3.FromHexString(color);m.metallic=metal;m.roughness=rough;return m};
const groundMat=mat("terrain","#526c50",0,.95), runwayMat=mat("asphalt","#252d35",.1,.85), white=mat("markings","#e9edf0"), navy=mat("fuselage","#dce5eb",.55,.28), blue=mat("trim","#12618b",.45,.3), glass=mat("canopy","#102e43",.8,.12), rubber=mat("rubber","#15191d");
let ground=BABYLON.MeshBuilder.CreateGround("terrain",{width:1800,height:1800,subdivisions:24},scene);ground.material=groundMat;
const runway=BABYLON.MeshBuilder.CreateGround("runway",{width:32,height:1100},scene);runway.position.y=.03;runway.material=runwayMat;
for(let z=-500;z<520;z+=55){let mark=BABYLON.MeshBuilder.CreateBox("centerline",{width:1.1,height:.04,depth:25},scene);mark.position.set(0,.08,z);mark.material=white}
for(let x of [-15,15]){let edge=BABYLON.MeshBuilder.CreateBox("edge",{width:.35,height:.04,depth:1100},scene);edge.position.set(x,.08,0);edge.material=white}
for(let i=0;i<28;i++){let hill=BABYLON.MeshBuilder.CreateSphere("distant terrain",{diameter:1,segments:12},scene);let s=55+Math.random()*130;hill.scaling.set(s*.9,s*.35,s);hill.position.set((Math.random()-.5)*1500,-s*.18,350+Math.random()*700);hill.material=groundMat}
const aircraft=new BABYLON.TransformNode("aircraft",scene);aircraft.position.set(0,4,-65);
function box(n,w,h,d,x,y,z,material){let m=BABYLON.MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);m.parent=aircraft;m.position.set(x,y,z);m.material=material;return m}
function cyl(n,diam,height,x,y,z,material,rot){let m=BABYLON.MeshBuilder.CreateCylinder(n,{diameter:diam,height,tessellation:24},scene);m.parent=aircraft;m.position.set(x,y,z);if(rot)m.rotation=rot;m.material=material;return m}
// Provisional engineering blockout: proportions and moving control surfaces are intentionally explicit.
let fus=cyl("fuselage",1.55,12,0,0,0,navy,new BABYLON.Vector3(Math.PI/2,0,0));
fus.scaling.x=1; fus.scaling.y=.72;
let nose=BABYLON.MeshBuilder.CreateSphere("nose",{diameter:1.5,segments:24},scene);nose.parent=aircraft;nose.position.set(0,0,-6);nose.scaling.z=1.4;nose.material=navy;
let tail=BABYLON.MeshBuilder.CreateBox("tail",{width:3.1,height:.16,depth:1.6},scene);tail.parent=aircraft;tail.position.set(0,.2,4.8);tail.material=blue;
let fin=BABYLON.MeshBuilder.CreateBox("fin",{width:.18,height:1.8,depth:2.2},scene);fin.parent=aircraft;fin.position.set(0,.95,4.7);fin.material=blue;
function wing(side){let w=BABYLON.MeshBuilder.CreateBox("wing",{width:13.8,height:.22,depth:2.1},scene);w.parent=aircraft;w.position.set(0,-.05,-.2);w.rotation.y=0;w.material=navy;return w}wing();
let canopy=BABYLON.MeshBuilder.CreateSphere("canopy",{diameter:1,segments:24},scene);canopy.parent=aircraft;canopy.position.set(0,.62,-3.4);canopy.scaling.set(.65,.55,2.15);canopy.material=glass;
const gear=[];for(let x of [-.78,.78]){let leg=cyl("landing strut",.12,1.1,x,-.75,1.5,blue);let wheel=cyl("wheel",.72,.24,x,-1.25,1.5,rubber,new BABYLON.Vector3(0,0,Math.PI/2));gear.push(leg,wheel)}
let propHub=cyl("propeller hub",.34,.5,0,0,-6.8,blue,new BABYLON.Vector3(Math.PI/2,0,0));
let blades=[];for(let a=0;a<4;a++){let b=BABYLON.MeshBuilder.CreateBox("propeller blade",{width:.18,height:2.3,depth:.08},scene);b.parent=aircraft;b.position.set(0,0,-7.02);b.rotation.z=a*Math.PI/2; b.material=blue;blades.push(b)}
// Clouds are layered billboards made of soft low-contrast volumes.
const cloudMat=new BABYLON.StandardMaterial("cloud",scene);cloudMat.diffuseColor=new BABYLON.Color3(.96,.98,1);cloudMat.alpha=.78;cloudMat.specularColor=new BABYLON.Color3(0,0,0);
for(let i=0;i<34;i++){let node=new BABYLON.TransformNode("cloud cluster",scene);node.position.set((Math.random()-.5)*1100,90+Math.random()*100,Math.random()*1200-250);for(let j=0;j<5;j++){let p=BABYLON.MeshBuilder.CreateSphere("cloud puff",{diameter:1,segments:10},scene);p.parent=node;p.scaling.set(12+Math.random()*13,5+Math.random()*5,8+Math.random()*10);p.position.set((j-2)*11,Math.random()*4,Math.random()*8);p.material=cloudMat}}
let state={speed:0,alt:4000,heading:0,pitch:0,roll:0,throttle:0.38,view:"external",brake:false};
const held={};function setKey(k,v){held[k]=v}
document.querySelectorAll("[data-key]").forEach(btn=>{let k=btn.dataset.key;btn.addEventListener("pointerdown",e=>{e.preventDefault();setKey(k,true);btn.classList.add("pressed")});["pointerup","pointerleave","pointercancel"].forEach(ev=>btn.addEventListener(ev,()=>{setKey(k,false);btn.classList.remove("pressed")}))});
window.addEventListener("keydown",e=>{let map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",w:"throttle",W:"throttle",s:"brake",S:"brake"," ":"brake"};if(map[e.key]){e.preventDefault();setKey(map[e.key],true)}});window.addEventListener("keyup",e=>{let map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",w:"throttle",W:"throttle",s:"brake",S:"brake"," ":"brake"};if(map[e.key])setKey(map[e.key],false)});
function setView(v){state.view=v;document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===v));document.getElementById("viewLabel").textContent=v.toUpperCase()+" VIEW"}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>setView(b.dataset.view));
document.getElementById("resetBtn").onclick=()=>{state={...state,speed:0,alt:4000,heading:0,pitch:0,roll:0,throttle:.38};aircraft.position.set(0,4,-65);aircraft.rotation.set(0,0,0)};
let last=performance.now(),frames=0,fpsTime=0,fps=0;
engine.runRenderLoop(()=>{let now=performance.now(),dt=Math.min((now-last)/1000,.04);last=now;frames++;fpsTime+=dt;if(fpsTime>1){fps=frames;frames=0;fpsTime=0;document.getElementById("fps").textContent=fps}
state.throttle=Math.max(0,Math.min(1,state.throttle+(held.throttle?dt*.28:0)-(held.brake?dt*.65:0)));
state.speed=Math.max(0,Math.min(240,state.speed+(state.throttle*65-state.speed*.055-(held.brake?70:0))*dt));
let turn=(held.left?1:0)-(held.right?1:0),pitch=(held.up?1:0)-(held.down?1:0);
state.roll+=(turn*42-state.roll*2.5)*dt;state.roll=Math.max(-55,Math.min(55,state.roll));state.pitch+=(pitch*22-state.pitch*2.2)*dt;state.pitch=Math.max(-25,Math.min(25,state.pitch));
state.heading=(state.heading+turn*state.roll*.11*dt+360)%360;
aircraft.rotation.z=-BABYLON.Tools.ToRadians(state.roll);aircraft.rotation.x=BABYLON.Tools.ToRadians(state.pitch);aircraft.rotation.y=BABYLON.Tools.ToRadians(state.heading);
let forward=state.speed*.11*dt;aircraft.position.x+=Math.sin(BABYLON.Tools.ToRadians(state.heading))*forward;aircraft.position.z-=Math.cos(BABYLON.Tools.ToRadians(state.heading))*forward;aircraft.position.y+=Math.sin(BABYLON.Tools.ToRadians(state.pitch))*state.speed*.012*dt;state.alt=Math.max(0,4000+aircraft.position.y*250);
let spin=now*.035*(.2+state.throttle*2);blades.forEach((b,i)=>b.rotation.z=spin+i*Math.PI/2);
if(state.view==="external"){camera.setTarget(aircraft.position);camera.alpha=-Math.PI/2+BABYLON.Tools.ToRadians(state.heading);camera.beta=1.18;camera.radius=30}
if(state.view==="chase"){camera.setTarget(aircraft.position);camera.alpha=-Math.PI/2+BABYLON.Tools.ToRadians(state.heading);camera.beta=1.35;camera.radius=20}
if(state.view==="top"){camera.setTarget(aircraft.position);camera.alpha=-Math.PI/2;camera.beta=.15;camera.radius=38}
let sp=Math.round(state.speed),al=Math.round(state.alt),hd=Math.round(state.heading),pt=state.pitch.toFixed(1);
document.getElementById("hudSpeed").innerHTML=String(sp).padStart(3,"0")+" <small>KT</small>";document.getElementById("hudAlt").textContent=String(al).padStart(4,"0")+" FT";document.getElementById("hudHeading").textContent=String(hd).padStart(3,"0")+"°";
document.getElementById("speedRead").innerHTML=String(sp).padStart(3,"0")+" <small>KT</small>";document.getElementById("altRead").innerHTML=String(al).padStart(4,"0")+" <small>FT</small>";document.getElementById("headingRead").innerHTML=String(hd).padStart(3,"0")+"<small>°</small>";document.getElementById("pitchRead").innerHTML=pt+"<small>°</small>";
document.getElementById("speedMeter").style.width=(sp/240*100)+"%";document.getElementById("altMeter").style.width=(Math.min(al,12000)/12000*100)+"%";document.getElementById("headingMeter").style.width=(hd/360*100)+"%";document.getElementById("pitchMeter").style.width=((state.pitch+25)/50*100)+"%";
scene.render()});
window.addEventListener("resize",()=>engine.resize());
document.getElementById("clock").textContent=new Date().toLocaleTimeString("pt-BR");
setInterval(()=>document.getElementById("clock").textContent=new Date().toLocaleTimeString("pt-BR"),1000);
document.getElementById("boot").classList.add("hidden");document.getElementById("app").classList.remove("hidden");
})();
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
