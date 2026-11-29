import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Palette } from './palette';

export type PlateState = 'future' | 'unlocked' | 'found';

/** Medallón gótico: borde dorado doble, costuras punteadas y numeral central. */
function plateTexture(day: number, state: PlateState, p: Palette) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const lit = state !== 'future';
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  // Halo cálido solo para días actuales/desbloqueados.
  if (lit) {
    const halo = ctx.createRadialGradient(c, c, 60, c, c, 126);
    halo.addColorStop(0, 'rgba(255,200,110,.55)');
    halo.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);
  }

  // Placa en forma de arco apuntado (gótico).
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(c - 66, c + 78);
    ctx.lineTo(c - 66, c - 12);
    ctx.quadraticCurveTo(c - 66, c - 54, c, c - 92);
    ctx.quadraticCurveTo(c + 66, c - 54, c + 66, c - 12);
    ctx.lineTo(c + 66, c + 78);
    ctx.closePath();
  };
  path();
  ctx.fillStyle = state === 'found' ? p.gold : lit ? '#2a1c3a' : '#15121f';
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = lit ? p.gold : '#5d5560';
  ctx.stroke();

  // Segundo filete interior.
  ctx.save();
  ctx.translate(c, c - 4);
  ctx.scale(0.86, 0.86);
  ctx.translate(-c, -c + 4);
  path();
  ctx.lineWidth = 3;
  ctx.strokeStyle = lit ? 'rgba(255,225,160,.9)' : 'rgba(150,140,160,.5)';
  ctx.stroke();
  ctx.restore();

  // Costuras (puntadas) alrededor.
  ctx.save();
  ctx.translate(c, c - 4);
  ctx.scale(0.74, 0.74);
  ctx.translate(-c, -c + 4);
  path();
  ctx.setLineDash([9, 8]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = state === 'found' ? '#2a1c3a' : lit ? p.gold : '#6b6470';
  ctx.stroke();
  ctx.restore();

  // Remaches en las esquinas inferiores.
  ctx.fillStyle = lit ? p.gold : '#5d5560';
  [[c - 56, c + 68], [c + 56, c + 68]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x ?? 0, y ?? 0, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Numeral.
  ctx.font = '700 84px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = state === 'found' ? '#241633' : lit ? '#ffe3a6' : '#8a8294';
  if (lit && state !== 'found') {
    ctx.shadowColor = 'rgba(255,190,90,.9)';
    ctx.shadowBlur = 16;
  }
  ctx.fillText(String(day).padStart(2, '0'), c, c + 8);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/**
 * Medallón colocado en la entrada de la casa. Vive dentro del grupo de la casa,
 * así que escala y se mueve con la cámara exactamente igual que el resto del mapa.
 */
export function DoorPlate({
  day,
  state,
  p,
  position = [0, 0.5, 1.7],
}: {
  day: number;
  state: PlateState;
  p: Palette;
  position?: [number, number, number];
}) {
  const map = useMemo(() => plateTexture(day, state, p), [day, state, p]);
  useEffect(() => () => map.dispose(), [map]);
  const lit = state !== 'future';
  return (
    <group position={position} rotation={[-0.55, 0, 0]}>
      <mesh>
        <planeGeometry args={[1.25, 1.25]} />
        <meshBasicMaterial
          map={map}
          transparent
          depthWrite={false}
          opacity={lit ? 1 : 0.62}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function labelTexture(text: string, color: string, accent: string, small: boolean) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `${small ? 600 : 500} ${small ? 54 : 60}px "Cormorant Garamond", Georgia, serif`;
  const measure = document.createElement('canvas').getContext('2d');
  let width = 300;
  if (measure) {
    measure.font = font;
    width = Math.ceil(measure.measureText(text).width) + 90;
  }
  canvas.width = width;
  canvas.height = 112;
  if (ctx) {
    ctx.fillStyle = 'rgba(14,10,24,.72)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    const r = 18;
    ctx.beginPath();
    ctx.roundRect(4, 8, width - 8, 96, r);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(12, 16, width - 24, 80, r - 6);
    ctx.stroke();
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, width / 2, 58);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, aspect: width / 112 };
}

/** Etiqueta (zona o Maia) fija al suelo/escena: nunca se separa del mapa. */
export function WorldLabel({
  text,
  position,
  p,
  small = false,
  height = 0.9,
  gold = false,
}: {
  text: string;
  position: [number, number, number];
  p: Palette;
  small?: boolean;
  height?: number;
  gold?: boolean;
}) {
  const { map, aspect } = useMemo(
    () => labelTexture(text, gold ? p.gold : '#f4ecd8', p.gold, small),
    [text, p, small, gold],
  );
  useEffect(() => () => map.dispose(), [map]);
  return (
    <sprite position={position} scale={[height * aspect, height, 1]} renderOrder={20}>
      <spriteMaterial map={map} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}
