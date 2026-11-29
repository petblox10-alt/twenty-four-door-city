import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF, OrthographicCamera, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import house1 from '@/assets/models/house_1.glb.asset.json';
import house2 from '@/assets/models/house_2.glb.asset.json';
import house3 from '@/assets/models/house_3.glb.asset.json';
import wall from '@/assets/models/wall_wood_block.glb.asset.json';
import tree from '@/assets/models/tree_high_crooked.glb.asset.json';
import pine from '@/assets/models/pine_crooked.glb.asset.json';
import pumpkin from '@/assets/models/pumpkin.glb.asset.json';
import maia from '@/assets/models/maia.glb.asset.json';
import fountain from '@/assets/models/fountain_round_detail.glb.asset.json';
import { doors, zones, canOpen, type Door } from './world';
import { scenePalette, type Palette } from './palette';
import { Maia } from './maia';
import { DoorPlate, WorldLabel, type PlateState } from './plates';
const models = [house1.url, house2.url, house3.url];
type Point = [number,number,number];
function Model({url,height=3,position=[0,0,0],rotation=0,width,tint,palette,illuminated=true}:{url:string;height?:number;position?:Point;rotation?:number;width?:number;tint?:string;palette?:Palette;illuminated?:boolean}) {
 const {scene}=useGLTF(url);
 const object=useMemo(()=>{
  const result=clone(scene); const box=new THREE.Box3().setFromObject(result);const size=box.getSize(new THREE.Vector3());const center=box.getCenter(new THREE.Vector3());
  result.position.set(-center.x,-box.min.y,-center.z);const root=new THREE.Group();root.add(result);const factor=height/Math.max(size.y,.01);root.scale.set(width ? width/Math.max(size.x,.01) : factor,factor,factor);
  result.traverse(child=>{if(child instanceof THREE.Mesh){child.castShadow=true;child.receiveShadow=true; const list=Array.isArray(child.material)?child.material:[child.material];const materials=list.map(original=>{const material=original.clone();if(material instanceof THREE.MeshStandardMaterial){material.roughness=.86;if(tint){material.map=null;material.color.set(tint);}if(palette){const name=material.name.toLowerCase();if(name.includes('window')){material.color.set(palette.gold);material.emissive.set(palette.gold);material.emissiveIntensity=.8;}else if(name.includes('rooftile'))material.color.set(palette.snow);else if(name.includes('plaster')||name==='beige')material.color.set(palette.wall);else if(name.includes('stone'))material.color.set(palette.stone);else if(name.includes('wood'))material.color.set(palette.roof);}}return material});const first=materials[0];if(first)child.material=Array.isArray(child.material)?materials:first;}});
   result.traverse(child=>{if(child instanceof THREE.Mesh&&palette&&!illuminated){const materials=Array.isArray(child.material)?child.material:[child.material];materials.forEach(material=>{if(material instanceof THREE.MeshStandardMaterial&&material.name.toLowerCase().includes('window')){material.color.set(palette.stone);material.emissiveIntensity=0;}})}});
  return root;
  },[scene,height,width,tint,palette,illuminated]);
 return <primitive object={object} position={position} rotation-y={rotation}/>;
}
function texture(color:string,kind:'snow'|'stone') {
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d');if(ctx){ctx.fillStyle=color;ctx.fillRect(0,0,128,128);let seed=43;for(let i=0;i<1700;i++){seed=(seed*16807)%2147483647;const x=seed%128;seed=(seed*16807)%2147483647;const y=seed%128;ctx.fillStyle=i%2?'rgba(255,255,255,.075)':'rgba(0,0,0,.07)';ctx.fillRect(x,y,2,2)}if(kind==='stone'){ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=1;for(let y=0;y<128;y+=16){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(128,y);ctx.stroke();for(let x=(y%32===0?0:8);x<128;x+=20){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+16);ctx.stroke()}}}}
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(kind==='snow'?10:3,kind==='snow'?10:3);return map;
}
function Road({a,b,p}:{a:[number,number];b:[number,number];p:Palette}) {
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]);const map=useMemo(()=>texture(p.stone,'stone'),[p.stone]);useEffect(()=>()=>map.dispose(),[map]);
 return <mesh position={[(a[0]+b[0])/2,.11,(a[1]+b[1])/2]} rotation={[-Math.PI/2,0,-Math.atan2(b[0]-a[0],b[1]-a[1])]} receiveShadow><planeGeometry args={[1.8,length]}/><meshStandardMaterial map={map} roughness={1}/></mesh>;
}
function Lamp({x,z,p}:{x:number;z:number;p:Palette}) {
 return <group position={[x,.15,z]}><mesh position={[0,1,0]}><cylinderGeometry args={[.045,.065,2,6]}/><meshStandardMaterial color={p.roof}/></mesh><mesh position={[0,2.05,0]}><boxGeometry args={[.27,.4,.27]}/><meshStandardMaterial color={p.gold} emissive={p.gold} emissiveIntensity={1.2}/></mesh><mesh position={[0,2.34,0]}><coneGeometry args={[.25,.25,4]}/><meshStandardMaterial color={p.roof}/></mesh><mesh position={[0,.015,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.65,16]}/><meshBasicMaterial color={p.gold} transparent opacity={.1} depthWrite={false}/></mesh></group>;
}
function PathLantern({x,z,p,lit}:{x:number;z:number;p:Palette;lit:boolean}) {
 return <group position={[x,.1,z]}><mesh position={[0,.45,0]}><cylinderGeometry args={[.03,.045,.9,6]}/><meshStandardMaterial color={p.roof}/></mesh><mesh position={[0,.98,0]}><boxGeometry args={[.19,.26,.19]}/><meshStandardMaterial color={lit?p.gold:p.stone} emissive={p.gold} emissiveIntensity={lit?1.6:0}/></mesh><mesh position={[0,1.17,0]}><coneGeometry args={[.17,.17,4]}/><meshStandardMaterial color={p.roof}/></mesh>{lit&&<mesh position={[0,.012,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.7,16]}/><meshBasicMaterial color={p.gold} transparent opacity={.16} depthWrite={false}/></mesh>}</group>;
}
function Spire({x,z,height,p}:{x:number;z:number;height:number;p:Palette}) {
 return <group position={[x,0,z]} rotation-z={-.035}><Model url={wall.url} height={height} width={1.65} tint={p.wall}/><mesh position={[0,height+1.65,0]} rotation-y={Math.PI/4}><coneGeometry args={[1.5,3.3,4]}/><meshStandardMaterial color={p.roof}/></mesh><mesh position={[0,height+1.72,0]} rotation-y={Math.PI/4}><coneGeometry args={[1.52,3.27,4]}/><meshStandardMaterial color={p.snow}/></mesh><mesh position={[0,height*.65,.83]}><boxGeometry args={[.33,.85,.045]}/><meshStandardMaterial color={p.gold} emissive={p.gold} emissiveIntensity={.7}/></mesh><mesh position={[0,height+3.5,0]}><octahedronGeometry args={[.16]}/><meshStandardMaterial color={p.gold} emissive={p.gold} emissiveIntensity={1}/></mesh></group>;
}
function Building({door,p,onSelect,available,found,exploration}:{door:Door;p:Palette;onSelect:(door:Door)=>void;available:number;found:number[];exploration:boolean}) {
 const height=3.1+(door.day%3)*.6;const active=canOpen(door.day,available,exploration,found);const state:PlateState=found.includes(door.day)?'found':active?'unlocked':'future';
 return <group position={[door.x,.14,door.z]} onClick={(event:ThreeEvent<MouseEvent>)=>{event.stopPropagation();onSelect(door)}} onPointerOver={()=>{document.body.style.cursor='pointer'}} onPointerOut={()=>{document.body.style.cursor='auto'}}>
  <Model url={models[door.day%3]??house1.url} height={height} width={2.5} palette={p} illuminated={active}/>
  {door.day%3===0&&<group position={[.8,0,-.65]}><Spire x={0} z={0} height={height*.9} p={p}/></group>}
  <mesh position={[0,1,1.27]}><boxGeometry args={[.45,.85,.03]}/><meshStandardMaterial color={active?p.gold:p.roof} emissive={p.gold} emissiveIntensity={active?1.2:0}/></mesh>
  {[-.72,.72].map(x=><mesh key={x} position={[x,2,1.18]}><boxGeometry args={[.38,.5,.035]}/><meshStandardMaterial color={active?p.gold:p.stone} emissive={p.gold} emissiveIntensity={active?.7:0}/></mesh>)}
  <mesh position={[0,.015,1.8]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.8,16]}/><meshBasicMaterial color={p.gold} transparent opacity={active?.18:.02} depthWrite={false}/></mesh>
  <DoorPlate day={door.day} state={state} p={p} position={[0,.52,1.72]}/>
  <PathLantern x={-1.55} z={1.9} p={p} lit={active}/>
 </group>;
}
function flakeTexture() {
 const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d');
 if(ctx){const g=ctx.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)}
 return new THREE.CanvasTexture(canvas);
}
function Snow({p}:{p:Palette}) {
 const ref=useRef<THREE.Points>(null);const count=700;
 const flake=useMemo(()=>flakeTexture(),[]);useEffect(()=>()=>flake.dispose(),[flake]);
 const {positions,phase}=useMemo(()=>{let seed=123;const a=new Float32Array(count*3);const ph=new Float32Array(count);for(let i=0;i<a.length;i++){seed=seed*16807%2147483647;a[i]=(seed/2147483647-.5)*65;if(i%3===1)a[i]=(seed/2147483647)*22}for(let i=0;i<count;i++){seed=seed*16807%2147483647;ph[i]=seed/2147483647*Math.PI*2}return {positions:a,phase:ph}},[]);
 useFrame((state,delta)=>{const obj=ref.current;if(!obj)return;const attr=obj.geometry.getAttribute('position');const dt=Math.min(delta,.05);const t=state.clock.elapsedTime;for(let i=0;i<attr.count;i++){let y=attr.getY(i)-dt*(.55+(i%5)*.08);if(y<0)y=22;attr.setY(i,y);attr.setX(i,attr.getX(i)+Math.sin(t*.6+(phase[i]??0))*dt*.35)}attr.needsUpdate=true});
 return <points ref={ref} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial map={flake} size={.32} sizeAttenuation color={p.snow} transparent opacity={.85} alphaTest={.01} depthWrite={false}/></points>;
}
export type SceneProps = { zone:number; zoom:number; target:Door|null; found:number[]; available:number; exploration:boolean; onSelect:(door:Door)=>void; onArrive:(door:Door)=>void; onReady:()=>void };
function LoadedModels({children,onReady}:{children:React.ReactNode;onReady:()=>void}) {
 const ready=useRef(false);
 useFrame(()=>{if(!ready.current){ready.current=true;onReady()}});
 return <>{children}</>;
}
function World(props:SceneProps & {p:Palette}) {
  const {p}=props;const player=useRef<THREE.Group>(null);const path=useRef<{x:number;z:number}[]>([]);const walking=useRef<Door|null>(null);const moving=useRef(false);const oldZone=useRef(0);const focus=useRef(new THREE.Vector3(0,0,-8));
 const map=useMemo(()=>texture(p.snow,'snow'),[p.snow]);useEffect(()=>()=>map.dispose(),[map]);
 useEffect(()=>{const door=props.target;if(!door || !player.current)return;const previous=zones[oldZone.current]??zones[0];const next=zones[door.zone]??zones[0];const pos=player.current.position;path.current=[{x:previous.x,z:pos.z},{x:previous.x,z:previous.z},{x:0,z:previous.z},{x:0,z:next.z},{x:next.x,z:next.z},{x:door.x,z:next.z},{x:door.x,z:door.z+2}];walking.current=door;oldZone.current=door.zone},[props.target]);
 useFrame((state,delta)=>{
  const dt=Math.min(delta,.05);const obj=player.current;const waypoint=path.current[0];
   moving.current=Boolean(waypoint);
  if(obj&&waypoint){const dx=waypoint.x-obj.position.x,dz=waypoint.z-obj.position.z;const length=Math.hypot(dx,dz);if(length<.12){obj.position.set(waypoint.x,.18,waypoint.z);path.current.shift();if(path.current.length===0&&walking.current){props.onArrive(walking.current);walking.current=null}}else{const step=Math.min(length,dt*8);obj.position.x+=dx/length*step;obj.position.z+=dz/length*step;obj.rotation.y=Math.atan2(dx,dz);obj.position.y=.18+Math.sin(state.clock.elapsedTime*14)*.025}}
  const district=zones[props.zone]??zones[0];const wide=props.zone===0;
  const desired=new THREE.Vector3(wide?0:district.x,0,wide?-8:district.z);
  focus.current.lerp(desired,1-Math.exp(-3*dt));
  state.camera.position.copy(focus.current).add(new THREE.Vector3(32,32,38));state.camera.lookAt(focus.current);
   if(state.camera instanceof THREE.OrthographicCamera){const base=state.size.width<700?10:Math.min(state.size.width/62,state.size.height/48);const zoom=base*props.zoom*(wide?1:1.3);state.camera.zoom=THREE.MathUtils.damp(state.camera.zoom,zoom,4,dt);state.camera.updateProjectionMatrix()}
   state.camera.updateMatrixWorld();
 });
 return <>
 <OrthographicCamera makeDefault position={[32,32,38]} zoom={22} near={.1} far={180}/>
 <color attach="background" args={[p.sky]}/><fog attach="fog" args={[p.sky,65,120]}/>
 <ambientLight intensity={.65}/><hemisphereLight args={[p.blue,p.wine,1.1]}/>
 <directionalLight position={[-12,25,12]} color={p.gold} intensity={2} castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-35} shadow-camera-right={35} shadow-camera-top={35} shadow-camera-bottom={-35} shadow-bias={-.001}/>
 <Environment resolution={32}><Lightformer intensity={1.5} position={[0,20,0]} scale={[40,40,1]} color={p.blue}/><Lightformer intensity={1} position={[-15,10,5]} scale={[20,20,1]} color={p.gold}/></Environment>
 <Stars radius={75} depth={20} count={700} factor={2} saturation={0} fade speed={.2}/>
 <mesh position={[0,-.8,-8]} receiveShadow><cylinderGeometry args={[26,23,1.5,64]}/><meshStandardMaterial color={p.roof} roughness={1}/></mesh>
 <mesh position={[0,-.04,-8]} rotation-x={-Math.PI/2} receiveShadow><circleGeometry args={[26,64]}/><meshStandardMaterial map={map} roughness={1}/></mesh>
 <mesh position={[18,.015,-8]} rotation-x={-Math.PI/2}><planeGeometry args={[3.8,36]}/><meshStandardMaterial color={p.water} metalness={.4} roughness={.22}/></mesh>
 <Road a={[-18,0]} b={[19,0]} p={p}/><Road a={[-15,-12]} b={[16,-12]} p={p}/><Road a={[0,8]} b={[0,-25]} p={p}/>
 {zones.map((zone,i)=><group key={zone.name}><Road a={[zone.x,zone.z-5]} b={[zone.x,zone.z+5]} p={p}/><Road a={[zone.x-5,zone.z]} b={[zone.x+5,zone.z]} p={p}/>
 <mesh position={[zone.x,.08,zone.z]} rotation-x={-Math.PI/2} receiveShadow><circleGeometry args={[2.3,32]}/><meshStandardMaterial color={p.stone} map={map}/></mesh>

 {[[-1.3,-1.3],[1.3,1.3]].map(([x,z],j)=><Lamp key={j} x={zone.x+(x??0)} z={zone.z+(z??0)} p={p}/>)}
 </group>)}
 <Suspense fallback={null}><LoadedModels onReady={props.onReady}>
 {doors.map(door=><Building key={door.day} door={door} p={p} onSelect={props.onSelect} available={props.available} found={props.found} exploration={props.exploration}/>)}
 <Model url={fountain.url} height={1.2} position={[9,.13,-12]} tint={p.wall}/>
 <Spire x={0} z={-23} height={6} p={p}/>
 {Array.from({length:38},(_,i)=>{const angle=i/38*Math.PI*2;const x=Math.cos(angle)*24,z=Math.sin(angle)*23-8;return <Model key={i} url={i%3?pine.url:tree.url} height={3+(i%4)*.65} position={[x,.02,z]} rotation={i*.9} tint={i%3?p.tree:p.roof}/>})}
 {[-16,-13,-8,-4,5,8,13].map((x,i)=><Model key={x} url={pine.url} height={2.3+(i%3)} position={[x,.1,7+(i%2)*2]} tint={p.tree}/>)}
 {[[-13,-7],[-9,-17],[-5,-10],[5,-17],[14,-17],[14,5]].map(([x,z],i)=><Model key={i} url={tree.url} height={3.4} position={[x??0,.1,z??0]} tint={p.roof}/>)}
 {[[-10,5],[-5,0],[5,0],[12,5]].map(([x,z],i)=><Model key={i} url={pumpkin.url} height={.45} position={[x??0,.1,z??0]}/>)}
  <group ref={player} position={[0,.18,5]}><Maia p={p} moving={moving}/></group>
 </LoadedModels></Suspense>
 <group position={[0,.18,0]}>
 {[0,1,2].map(i=><mesh key={i} position={[0,1.2+i*.9,0]}><coneGeometry args={[2-i*.5,2.3,9]}/><meshStandardMaterial color={p.tree}/></mesh>)}
 {Array.from({length:25},(_,i)=>{const h=.7+i*.1;const radius=1.8*(1-h/4);return <mesh key={i} position={[Math.cos(i*2.4)*radius,h,Math.sin(i*2.4)*radius]}><sphereGeometry args={[.09,6,6]}/><meshStandardMaterial color={i%2?p.gold:p.wine} emissive={p.gold} emissiveIntensity={i%2?.5:0}/></mesh>})}
 <mesh position={[0,4,0]} rotation-z={Math.PI/4}><octahedronGeometry args={[props.found.length===24?.6:.3]}/><meshStandardMaterial color={p.gold} emissive={p.gold} emissiveIntensity={2}/></mesh>
 </group>
 <group position={[18,.2,0]}><mesh receiveShadow><boxGeometry args={[5,.3,2.4]}/><meshStandardMaterial color={p.wall}/></mesh>{[-1,1].map(z=><mesh key={z} position={[0,.65,z]}><boxGeometry args={[5,.08,.1]}/><meshStandardMaterial color={p.roof}/></mesh>)}</group>
 {[-15,-9,-4,4,9,14].map((x,i)=><Lamp key={i} x={x} z={1.15} p={p}/>)}
 {zones.map((zone,i)=><WorldLabel key={zone.name} text={zone.name} position={[zone.x,.35,zone.z+5.3]} p={p} height={.85}/>)}
 <Snow p={p}/>
 </>;
}
export function VillageScene(props:SceneProps) {
 const palette=useMemo(()=>scenePalette(),[]);
 return <Suspense fallback={null}><AssetScene {...props} p={palette}/></Suspense>;
}
function AssetScene(props:SceneProps & {p:Palette}) {
 // Resolve every individual GLTF cache before Canvas mounts, so Html roots never
 // mount inside a subsequently suspended scene.
 useGLTF(house1.url);useGLTF(house2.url);useGLTF(house3.url);
 useGLTF(wall.url);useGLTF(tree.url);useGLTF(pine.url);useGLTF(pumpkin.url);
 useGLTF(maia.url);useGLTF(fountain.url);
 return <Canvas shadows dpr={[1,1.5]} gl={{antialias:true,alpha:false}}><World {...props}/></Canvas>;
}
