import {useEffect,useMemo,useRef,type RefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF,useAnimations} from '@react-three/drei';
import * as THREE from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import asset from '@/assets/models/maia.glb.asset.json';
import type {Palette} from './palette';

function patchwork(p:Palette) {
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
 const ctx=canvas.getContext('2d');
 if(ctx){
  const colors=[p.rose,p.mustard,p.turquoise];
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   ctx.fillStyle=colors[(row*2+col)%3]??p.rose;ctx.fillRect(col*64,row*64,64,64);
   ctx.strokeStyle=p.stitch;ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.strokeRect(col*64+3,row*64+3,58,58);
   ctx.setLineDash([]);ctx.lineWidth=1;
   for(let i=12;i<60;i+=14){ctx.beginPath();ctx.moveTo(col*64+i,row*64+20);ctx.lineTo(col*64+i+5,row*64+27);ctx.stroke();}
  }
 }
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return map;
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
    color.set(hair?p.copper:y<.035?p.stitch:p.skin);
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
 useFrame((state,delta)=>{
  const next=moving.current?'walk':'idle';
  if(mode.current!==next){actions[mode.current]?.fadeOut(.3);actions[next]?.reset().fadeIn(.3).play();mode.current=next;}
  if(gown.current)gown.current.rotation.z=THREE.MathUtils.damp(gown.current.rotation.z,Math.sin(state.clock.elapsedTime*(moving.current?7:1.5))*(moving.current?.045:.015),4,Math.min(delta,.05));
 });
 return <group><primitive object={object}/><mesh ref={gown} position={[0,.57,0]} castShadow receiveShadow><cylinderGeometry args={[.22,.4,.82,12,1,true]}/><meshStandardMaterial map={map} side={THREE.DoubleSide} roughness={.95}/></mesh></group>;
}