import * as BABYLON from "https://esm.sh/@babylonjs/core@7.54.3";

const mount=document.querySelector("#game");
const engine=new BABYLON.Engine(document.createElement("canvas"),true,{preserveDrawingBuffer:false,stencil:true,antialias:true});
mount.appendChild(engine.getRenderingCanvas());
const canvas=engine.getRenderingCanvas();
engine.setHardwareScalingLevel(Math.max(1,window.devicePixelRatio>1.5?1.25:1));
const scene=new BABYLON.Scene(engine);
scene.clearColor=new BABYLON.Color4(.48,.60,.68,1);
scene.fogMode=BABYLON.Scene.FOGMODE_EXP2;scene.fogDensity=.0025;scene.fogColor=new BABYLON.Color3(.48,.60,.68);
const camera=new BABYLON.FreeCamera("camera",new BABYLON.Vector3(0,6,-11),scene);
camera.fov=.95;camera.minZ=.1;camera.maxZ=700;camera.setTarget(BABYLON.Vector3.Zero());camera.attachControl(canvas,false);
const hemi=new BABYLON.HemisphericLight("sky",new BABYLON.Vector3(0,1,0),scene);hemi.intensity=1.1;
const sun=new BABYLON.DirectionalLight("sun",new BABYLON.Vector3(-.5,-1,.4),scene);sun.position=new BABYLON.Vector3(-35,55,-25);sun.intensity=1.8;
const mat=(name,color,rough=.8,metal=0)=>{const m=new BABYLON.PBRMaterial(name,scene);m.albedoColor=BABYLON.Color3.FromHexString(color);m.roughness=rough;m.metallic=metal;return m;};
const grass=mat("grass","#52634e"), asphalt=mat("asphalt","#30363b"), white=mat("lane","#d9d9d2"), bark=mat("bark","#594532"), leaf=mat("leaf","#294b3d");
const ground=BABYLON.MeshBuilder.CreateGround("ground",{width:600,height:600},scene);ground.position.y=-.16;ground.material=grass;
const roadPaths=[],edgePaths=[];
for(let i=0;i<=220;i++){const a=i/220*Math.PI*2;roadPaths.push(new BABYLON.Vector3(Math.sin(a)*75,.02,Math.cos(a)*75));}
const road=BABYLON.MeshBuilder.CreateTube("road",{path:[...roadPaths,roadPaths[0]],radius:7.1,tessellation:8,cap:BABYLON.Mesh.CAP_ALL},scene);road.material=asphalt;
// Build a wide closed ribbon road from paired inner/outer edge paths.
road.dispose();
const left=[],right=[];
for(let i=0;i<=220;i++){const a=i/220*Math.PI*2;left.push(new BABYLON.Vector3(Math.sin(a)*68,0,Math.cos(a)*68));right.push(new BABYLON.Vector3(Math.sin(a)*82,0,Math.cos(a)*82));}
const track=BABYLON.MeshBuilder.CreateRibbon("track",{pathArray:[left,right],closePath:true,closeArray:false,sideOrientation:BABYLON.Mesh.DOUBLESIDE},scene);track.material=asphalt;
for(let i=0;i<110;i++){const a=i/110*Math.PI*2;for(const sign of [-1,1]){const x=Math.sin(a)*(75+sign*(13+Math.random()*22)),z=Math.cos(a)*(75+sign*(13+Math.random()*22)),s=.65+Math.random()*.7;const trunk=BABYLON.MeshBuilder.CreateCylinder("trunk",{height:1.8*s,diameterTop:.26*s,diameterBottom:.4*s,tessellation:7},scene);trunk.position.set(x,.9*s,z);trunk.material=bark;const crown=BABYLON.MeshBuilder.CreateCylinder("crown",{height:3*s,diameterTop:0,diameterBottom:2.2*s,tessellation:7},scene);crown.position.set(x,2.7*s,z);crown.material=leaf;}}
const car=new BABYLON.TransformNode("SVJ concept",scene);
const paint=mat("metallic silver","#b9c5ca",.22,.78),glass=mat("tinted glass","#172b36",.16,.25),rubber=mat("rubber","#101419",.9,.05),rim=mat("alloy","#9ba8ad",.25,.85),lamp=mat("LED","#e5f4ff",.18,.2);
function box(name,w,h,d,x,y,z,m){const o=BABYLON.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);o.parent=car;o.position.set(x,y,z);o.material=m;return o;}
function customBody(){
 const positions=[-1.02,.48,-2.15, 1.02,.48,-2.15, -1.08,.48,2.05, 1.08,.48,2.05, -.88,1.02,-1.25, .88,1.02,-1.25, -.78,.94,1.35, .78,.94,1.35, -1.02,.48,-2.15, -1.08,.48,2.05, -.88,1.02,-1.25, -.78,.94,1.35, 1.02,.48,-2.15, .78,.94,1.35, .88,1.02,-1.25, 1.08,.48,2.05, -1.02,.48,-2.15, .88,1.02,-1.25, 1.02,.48,-2.15, -1.08,.48,2.05, .78,.94,1.35, -.78,.94,1.35, 1.08,.48,2.05];
 const indices=[0,4,5,0,5,1,2,3,6,3,7,6,0,2,4,2,6,4,1,5,3,3,5,7,4,6,7,4,7,5,0,1,2,1,3,2];
 const normals=[];const vd=new BABYLON.VertexData();vd.positions=positions;vd.indices=indices;BABYLON.VertexData.ComputeNormals(positions,indices,normals);vd.normals=normals;const mesh=new BABYLON.Mesh("sculpted low-poly body",scene);vd.applyToMesh(mesh);mesh.parent=car;mesh.material=paint;
}
customBody();
const cabin=box("canopy",1.48,.56,1.62,0,1.12,-.02,glass);cabin.rotation.x=-.06;
box("roof",1.12,.08,1.05,0,1.43,-.08,paint);
box("front splitter",2.12,.09,.42,0,.43,2.13,rubber);
box("rear diffuser",1.9,.16,.35,0,.42,-2.2,rubber);
box("rear wing",1.85,.09,.42,0,1.22,-2.05,paint);
for(const x of [-.72,.72]){box("headlight",.42,.09,.13,x,.75,2.12,lamp);box("tail light",.52,.08,.12,x,.77,-2.13,mat("red lamp","#a51e25",.25,.2));}
const wheels=[];
for(const x of [-1,1])for(const z of [-1.42,1.42]){const wheel=new BABYLON.TransformNode("wheel assembly",scene);wheel.parent=car;wheel.position.set(x,.48,z);const tire=BABYLON.MeshBuilder.CreateCylinder("tire",{height:.28,diameter:.91,tessellation:32},scene);tire.parent=wheel;tire.rotation.z=Math.PI/2;tire.material=rubber;const alloy=BABYLON.MeshBuilder.CreateCylinder("rim",{height:.30,diameter:.55,tessellation:12},scene);alloy.parent=wheel;alloy.rotation.z=Math.PI/2;alloy.material=rim;wheels.push(wheel);}
car.position.set(0,0,75);car.rotation.y=Math.PI/2;
const state={speed:0,heading:Math.PI/2,gear:1,rpm:900};
const held={throttle:false,brake:false,hand:false,left:false,right:false},keys={};
addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE")state.gear=Math.min(7,state.gear+1);if(e.code==="KeyQ")state.gear=Math.max(1,state.gear-1);});
addEventListener("keyup",e=>keys[e.code]=false);
function hold(id,key){const el=document.getElementById(id);if(!el)return;const down=e=>{e.preventDefault();held[key]=true;el.classList.add("active");},up=e=>{e.preventDefault();held[key]=false;el.classList.remove("active");};el.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(t=>el.addEventListener(t,up));}
hold("throttle","throttle");hold("brake","brake");hold("hand","hand");hold("left","left");hold("right","right");
let time=17,weather="clear",cameraMode="chase",started=false;
document.querySelector("#time").oninput=e=>{time=+e.target.value;updateWorld();};
document.querySelector("#weather").onchange=e=>{weather=e.target.value;updateWorld();};
document.querySelector("#camera").onchange=e=>cameraMode=e.target.value;
document.querySelector("#reset").onclick=()=>{car.position.set(0,0,75);state.heading=Math.PI/2;car.rotation.y=state.heading;state.speed=0;};
document.querySelector("#setupToggle").onclick=()=>document.querySelector("#settingsPanel").classList.toggle("open");
document.querySelector("#closeSettings").onclick=()=>document.querySelector("#settingsPanel").classList.remove("open");
document.querySelector("#startBtn").onclick=()=>{started=true;document.querySelector("#start").style.display="none";};
const speedEl=document.querySelector("#speed"),rpmEl=document.querySelector("#rpm"),gearEl=document.querySelector("#gear");
function updateWorld(){const day=Math.max(.08,Math.sin((time-5)/15*Math.PI)),dusk=Math.max(0,1-Math.abs(time-18)/3);hemi.intensity=.35+day;sun.intensity=.4+day*1.8;sun.diffuse=new BABYLON.Color3(1,.82-dusk*.12,.68-dusk*.2);const sky=new BABYLON.Color3(.25+day*.28,.32+day*.3,.38+day*.32);scene.clearColor=new BABYLON.Color4(sky.r,sky.g,sky.b,1);scene.fogColor=sky;scene.fogDensity=weather==="rain"?.008:.0025;}
updateWorld();
engine.runRenderLoop(()=>{const dt=Math.min(engine.getDeltaTime()/1000,.04);if(started){const throttle=held.throttle||keys.KeyW||keys.ArrowUp?1:0,brake=held.brake||keys.KeyS||keys.ArrowDown?1:0,steer=(held.right?1:0)-(held.left?1:0)||((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0);state.speed=BABYLON.Scalar.Clamp(state.speed+throttle*(10/(1+(state.gear-1)*.13))*dt-brake*23*dt-(.7+(held.hand?8:0))*dt,0,78);state.heading-=steer*state.speed*.012*dt*(held.hand?1.4:1);car.position.x+=Math.sin(state.heading)*state.speed*dt;car.position.z+=Math.cos(state.heading)*state.speed*dt;car.rotation.y=state.heading;wheels.forEach(w=>w.rotation.x+=state.speed*dt*1.7);state.rpm=900+throttle*Math.min(6500,state.speed*85+900);speedEl.textContent=String(Math.round(state.speed*3.6)).padStart(3,"0");rpmEl.textContent=Math.round(state.rpm).toLocaleString();gearEl.textContent=state.gear;}
let off=cameraMode==="close"?new BABYLON.Vector3(0,3.5,-7):new BABYLON.Vector3(0,6,-11);if(cameraMode==="cockpit")off=new BABYLON.Vector3(0,1.55,1);const c=Math.cos(state.heading),s=Math.sin(state.heading);const rotated=new BABYLON.Vector3(off.x*c+off.z*s,off.y,-off.x*s+off.z*c);camera.position.copyFrom(car.position.add(rotated));camera.setTarget(car.position.add(new BABYLON.Vector3(0,cameraMode==="cockpit"?1.1:1,0)));scene.render();});
addEventListener("resize",()=>engine.resize());
