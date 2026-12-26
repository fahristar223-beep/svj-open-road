import * as THREE from "three";

const mount = document.querySelector("#game");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91a8ba);
scene.fog = new THREE.Fog(0x91a8ba, 65, 300);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 700);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "default" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
  renderer.setSize(innerWidth, innerHeight);
  renderer.setClearColor(0x718697, 1);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  mount.appendChild(renderer.domElement);
} catch (error) {
  const box = document.querySelector("#loadError");
  if (box) {
    box.style.display = "block";
    document.querySelector("#loadErrorText").textContent = "WebGL tidak bisa dibuat: " + (error?.message || error);
  }
  throw error;
}

const hemi = new THREE.HemisphereLight(0xdcecff, 0x52604e, 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe2c5, 2.1);
sun.position.set(-35, 55, 25); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun);
const material = (color, roughness=0.8, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});

const ground = new THREE.Mesh(new THREE.PlaneGeometry(600,600), new THREE.MeshBasicMaterial({color:0x52634e}));
ground.rotation.x = -Math.PI/2; ground.position.y = -0.15; ground.receiveShadow = true; scene.add(ground);

// Scenic loop road
const points = [];
for (let i=0;i<=220;i++){const a=i/220*Math.PI*2;points.push(new THREE.Vector3(Math.sin(a)*75,0,Math.cos(a)*75));}
const curve = new THREE.CatmullRomCurve3(points,true,"catmullrom",0.18);
const positions=[], indices=[];
const segments=440;
for(let i=0;i<=segments;i++){
  const p=curve.getPointAt(i/segments),t=curve.getTangentAt(i/segments),s=new THREE.Vector3(-t.z,0,t.x).normalize();
  for(const w of [-7,7]) positions.push(p.x+s.x*w,0.02,p.z+s.z*w);
}
for(let i=0;i<segments;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
const roadGeo=new THREE.BufferGeometry();
roadGeo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));roadGeo.setIndex(indices);roadGeo.computeVertexNormals();
const road=new THREE.Mesh(roadGeo,new THREE.MeshBasicMaterial({color:0x30363b,side:THREE.DoubleSide}));road.receiveShadow=true;scene.add(road);

function tree(x,z,scale=1){
  const g=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13*scale,.2*scale,1.8*scale,7),material(0x594532));trunk.position.y=.9*scale;g.add(trunk);
  const crown=new THREE.Mesh(new THREE.ConeGeometry(1.1*scale,3*scale,7),material(0x294b3d));crown.position.y=2.7*scale;g.add(crown);
  g.position.set(x,0,z);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(g);
}
for(let i=0;i<110;i++){
  const p=curve.getPointAt(i/110),t=curve.getTangentAt(i/110),side=new THREE.Vector3(-t.z,0,t.x);
  for(const sign of [-1,1]){const q=p.clone().addScaledVector(side,sign*(12+Math.random()*24));tree(q.x,q.z,.65+Math.random()*.7);}
}

// Procedural supercar placeholder — not a licensed or exact SVJ model.
const car=new THREE.Group();
const bodyMat=new THREE.MeshPhysicalMaterial({color:0xb9c5ca,metalness:.78,roughness:.24,clearcoat:1});
const body=new THREE.Mesh(new THREE.BoxGeometry(2.2,.48,4.55),bodyMat);body.position.y=.76;car.add(body);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.55,.62,1.7),new THREE.MeshPhysicalMaterial({color:0x172b36,metalness:.25,roughness:.18,transparent:true,opacity:.85}));cabin.position.set(0,1.23,.1);car.add(cabin);
const roof=new THREE.Mesh(new THREE.BoxGeometry(1.48,.12,1.5),bodyMat);roof.position.set(0,1.56,.1);car.add(roof);
for(const x of [-.84,.84])for(const z of [-1.55,1.55]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.47,.47,.28,24),material(0x101419,.35,.25));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.5,z);car.add(wheel);
}
car.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});scene.add(car);
// Start the car on the loop instead of in the empty centre.
car.position.set(0,0,75);
car.rotation.y=Math.PI/2;

const state={speed:0,heading:0,steer:0,gear:1,rpm:900};
const held={throttle:false,brake:false,hand:false,left:false,right:false};
const keys={};
addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE")state.gear=Math.min(7,state.gear+1);if(e.code==="KeyQ")state.gear=Math.max(1,state.gear-1);});
addEventListener("keyup",e=>keys[e.code]=false);
function hold(id,key){const el=document.getElementById(id);if(!el){console.error("Missing control element:",id);return;}const down=e=>{e.preventDefault();held[key]=true;el.classList.add("active");};const up=e=>{e.preventDefault();held[key]=false;el.classList.remove("active");};el.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(type=>el.addEventListener(type,up));}
hold("throttle","throttle");hold("brake","brake");hold("hand","hand");hold("left","left");hold("right","right");



let time=17,weather="clear",cameraMode="chase",started=false;
const rainCount=650,rainPositions=new Float32Array(rainCount*3);
for(let i=0;i<rainCount;i++){rainPositions[i*3]=(Math.random()-.5)*130;rainPositions[i*3+1]=Math.random()*35;rainPositions[i*3+2]=(Math.random()-.5)*130;}
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute("position",new THREE.BufferAttribute(rainPositions,3));
const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xc7e2f0,size:.1,transparent:true,opacity:.55}));rain.visible=false;scene.add(rain);

function updateWorld(){
  const daylight=Math.max(.08,Math.sin((time-5)/15*Math.PI));
  const dusk=Math.max(0,1-Math.abs(time-18)/3);
  const sky=new THREE.Color().setHSL(.57,.25,.34+daylight*.28);
  scene.background=sky;scene.fog.color.copy(sky);hemi.intensity=.35+daylight*.95;sun.intensity=.3+daylight*2;
  sun.color.setHSL(.1+dusk*.04,.45,.72);
  rain.visible=weather==="rain";
}
document.querySelector("#time").oninput=e=>{time=+e.target.value;updateWorld();};
document.querySelector("#weather").onchange=e=>{weather=e.target.value;updateWorld();};
document.querySelector("#camera").onchange=e=>cameraMode=e.target.value;
document.querySelector("#reset").onclick=()=>{car.position.set(0,0,0);car.rotation.y=0;state.speed=0;state.heading=0;};

document.querySelector("#setupToggle").onclick=()=>document.querySelector("#settingsPanel").classList.toggle("open");document.querySelector("#closeSettings").onclick=()=>document.querySelector("#settingsPanel").classList.remove("open");
document.querySelector("#startBtn").onclick=()=>{started=true;document.querySelector("#start").style.display="none";};
const speedEl=document.querySelector("#speed"),rpmEl=document.querySelector("#rpm"),gearEl=document.querySelector("#gear");
const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  if(started){
    const throttle=held.throttle||keys.KeyW||keys.ArrowUp?1:0;
    const brake=held.brake||keys.KeyS||keys.ArrowDown?1:0;
    const steer=(held.right?1:0)-(held.left?1:0)||((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0);
    state.speed=THREE.MathUtils.clamp(state.speed+throttle*(10/(1+(state.gear-1)*.13))*dt-brake*23*dt-(.7+(held.hand?8:0))*dt,0,78);
    state.heading-=steer*state.speed*.012*dt*(held.hand?1.4:1);
    car.position.x+=Math.sin(state.heading)*state.speed*dt;
    car.position.z+=Math.cos(state.heading)*state.speed*dt;
    car.rotation.y=state.heading;
    state.rpm=900+throttle*Math.min(6500,state.speed*85+900);
    speedEl.textContent=String(Math.round(state.speed*3.6)).padStart(3,"0");
    rpmEl.textContent=Math.round(state.rpm).toLocaleString();gearEl.textContent=state.gear;
    if(weather==="rain"){
      const a=rainGeo.attributes.position.array;
      for(let i=0;i<rainCount;i++){a[i*3+1]-=26*dt;if(a[i*3+1]<0){a[i*3+1]=34;a[i*3]=car.position.x+(Math.random()-.5)*100;a[i*3+2]=car.position.z+(Math.random()-.5)*100;}}
      rainGeo.attributes.position.needsUpdate=true;rain.position.set(car.position.x,0,car.position.z);
    }
  }
  let offset=cameraMode==="close"?new THREE.Vector3(0,3.5,-7):new THREE.Vector3(0,6,-11);
  if(cameraMode==="cockpit")offset=new THREE.Vector3(0,1.55,1);
  offset.applyAxisAngle(new THREE.Vector3(0,1,0),state.heading);
  camera.position.copy(car.position.clone().add(offset));
  camera.lookAt(car.position.x,car.position.y+(cameraMode==="cockpit"?1.1:1),car.position.z);
  renderer.render(scene,camera);
}
updateWorld();animate();
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);});
