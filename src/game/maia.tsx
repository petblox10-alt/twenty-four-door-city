import {useEffect,useMemo,useRef,type RefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF,useAnimations} from '@react-three/drei';
import * as THREE from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import asset from '@/assets/models/maia.glb.asset.json';
import type {Palette} from './palette';
import {WorldLabel} from './plates';

function patchwork(p:Palette) {
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
 const ctx=canvas.getContext('2d');
 if(ctx){
  const colors=[p.rose,p.mustard,p.turquoise,p.rose,p.turquoise,p.mustard];
  let seed=7;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  for(let row=0;row<4;row++)for(let col=0;col<8;col++){
   const x=col*32,y=row*64;
   ctx.fillStyle=colors[(row*3+col*2+Math.floor(rnd()*2))%colors.length]??p.rose;ctx.fillRect(x,y,32,64);
   // trama sutil
   ctx.fillStyle='rgba(0,0,0,.08)';for(let k=0;k<64;k+=4)ctx.fillRect(x,y+k,32,1);
   ctx.strokeStyle=p.stitch;ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.strokeRect(x+2,y+2,28,60);
   ctx.setLineDash([]);ctx.lineWidth=1.4;
   for(let k=10;k<56;k+=12){ctx.beginPath();ctx.moveTo(x+6,y+k);ctx.lineTo(x+13,y+k+5);ctx.moveTo(x+19,y+k);ctx.lineTo(x+26,y+k+5);ctx.stroke()}
  }
 }
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;return map;
}
const STITCH_COLOR='#14101c';
function Stitch({position,rotation=[0,0,0],length=.09}:{position:[number,number,number];rotation?:[number,number,number];length?:number}) {
 return <group position={position} rotation={rotation}>
  <mesh><boxGeometry args={[.006,length,.006]}/><meshBasicMaterial color={STITCH_COLOR}/></mesh>
  {[-1,0,1].map(k=><mesh key={k} position={[0,k*length*.32,0]}><boxGeometry args={[.03,.006,.006]}/><meshBasicMaterial color={STITCH_COLOR}/></mesh>)}
 </group>;
}

export function Maia({p,moving}:{p:Palette;moving:RefObject<boolean>}) {
 const {scene,animations}=useGLTF(asset.url);
 const gown=useRef<THREE.Mesh>(null);
 const object=useMemo(()=>{
  const result=clone(scene);
  result.traverse(child=>{
   if(!(child instanceof THREE.Mesh))return;
   child.castShadow=true;child.receiveShadow=true;
   const original=Array.isArray(child.material)?child.material[0]:child.material;
   const image=original instanceof THREE.MeshStandardMaterial?original.map?.image:null;
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   if(ctx&&image)ctx.drawImage(image as CanvasImageSource,0,0,512,512);
   const pixels=ctx?.getImageData(0,0,512,512).data;
   const geo=child.geometry.clone();const pos=geo.getAttribute('position');const uv=geo.getAttribute('uv');
   const colors=new Float32Array(pos.count*3);const color=new THREE.Color();
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const offset=(Math.min(511,Math.max(0,Math.floor(uv.getY(i)*512)))*512+Math.min(511,Math.max(0,Math.floor(uv.getX(i)*512))))*4;
    const r=pixels?.[offset]??0,g=pixels?.[offset+1]??0,b=pixels?.[offset+2]??0;
    const hair=child.name.includes('head')&&Math.max(r,g,b)-Math.min(r,g,b)<25;
    color.set(hair?new THREE.Color(p.copper).offsetHSL(0,.12,.03):y<.035?p.stitch:p.skin);
    // Extend the existing sculpted hair, retaining the imported rig and silhouette.
    if(hair&&y<.62&&z<-.06)pos.setY(i,y-(.62-y)*1.25);
    if(!hair&&child.name.includes('head')&&y>.41&&y<.45&&Math.abs(x)>.11)color.set(p.stitch);
    color.toArray(colors,i*3);
   }
   geo.setAttribute('color',new THREE.BufferAttribute(colors,3));geo.computeVertexNormals();child.geometry=geo;
   child.material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});
  });
  const box=new THREE.Box3().setFromObject(result);const size=box.getSize(new THREE.Vector3());const center=box.getCenter(new THREE.Vector3());
  result.position.set(-center.x,-box.min.y,-center.z);
  const root=new THREE.Group();root.add(result);root.scale.setScalar(1.8/Math.max(size.y,.01));return root;
 },[scene,p]);
 const {actions}=useAnimations(animations,object);
 const map=useMemo(()=>patchwork(p),[p]);const mode=useRef('');
 useEffect(()=>()=>{map.dispose();object.traverse(child=>{if(child instanceof THREE.Mesh){child.geometry.dispose();const mats=Array.isArray(child.material)?child.material:[child.material];mats.forEach(m=>m.dispose())}})},[object,map]);
 const hem=useMemo(()=>{const g=new THREE.CylinderGeometry(.22,.4,.82,16,1,true);const pos=g.getAttribute('position');for(let i=0;i<pos.count;i++){if(pos.getY(i)<0){const a=Math.atan2(pos.getZ(i),pos.getX(i));const r=Math.hypot(pos.getX(i),pos.getZ(i));const jag=1+(Math.round(a*16/Math.PI)%2===0?.1:-.04);pos.setX(i,pos.getX(i)/r*r*jag);pos.setZ(i,pos.getZ(i)/r*r*jag);pos.setY(i,pos.getY(i)+(Math.round(a*16/Math.PI)%2===0?-.06:.04))}}g.computeVertexNormals();return g},[]);
 useEffect(()=>()=>hem.dispose(),[hem]);
 const hair=useRef<THREE.Group>(null);const body=useRef<THREE.Group>(null);
 useFrame((state,delta)=>{
  const dt=Math.min(delta,.05);const t=state.clock.elapsedTime;const walk=moving.current;
  const next=walk?'walk':'idle';
  if(mode.current!==next){actions[mode.current]?.fadeOut(.3);actions[next]?.reset().fadeIn(.3).play();mode.current=next;}
  if(gown.current){gown.current.rotation.z=THREE.MathUtils.damp(gown.current.rotation.z,Math.sin(t*(walk?7:1.4))*(walk?.05:.018),4,dt);gown.current.rotation.x=THREE.MathUtils.damp(gown.current.rotation.x,walk?Math.sin(t*7+1)*.03:Math.sin(t*1.1)*.01,4,dt)}
  if(hair.current){hair.current.rotation.x=THREE.MathUtils.damp(hair.current.rotation.x,(walk?.16:.04)+Math.sin(t*(walk?6:1.2))*(walk?.07:.025),3,dt);hair.current.rotation.z=Math.sin(t*(walk?4:.9))*(walk?.06:.03)}
  if(body.current)body.current.position.y=THREE.MathUtils.damp(body.current.position.y,walk?0:Math.sin(t*1.6)*.012,6,dt);
 });
 const copper=new THREE.Color(p.copper).offsetHSL(0,.12,.03);
 return <group>
  <group ref={body}><primitive object={object}/>
   <mesh ref={gown} position={[0,.57,0]} castShadow receiveShadow geometry={hem}><meshStandardMaterial map={map} side={THREE.DoubleSide} roughness={.95}/></mesh>
   {/* cabello largo rojo cobrizo */}
   <group ref={hair} position={[0,1.55,-.1]}>
    {[-.12,-.04,.04,.12].map((x,i)=><mesh key={x} position={[x,-.5-i%2*.06,-.04-(i%2)*.02]} castShadow><capsuleGeometry args={[.07,.78-i%2*.08,4,8]}/><meshStandardMaterial color={copper} roughness={.7}/></mesh>)}
    <mesh position={[0,-.1,0]}><sphereGeometry args={[.19,12,10]}/><meshStandardMaterial color={copper} roughness={.7}/></mesh>
   </group>
   {/* costuras sutiles */}
   <Stitch position={[.2,1.55,.09]} length={.1}/>
   <Stitch position={[-.2,1.55,.09]} length={.1}/>
   <Stitch position={[0,1.44,.17]} rotation={[0,0,Math.PI/2]} length={.12}/>
   <Stitch position={[.22,.95,.05]} length={.14}/>
   <Stitch position={[-.22,.95,.05]} length={.14}/>
  </group>
  <WorldLabel text="Maia" position={[0,2.35,0]} p={p} small gold height={.5}/>
 </group>;
}
