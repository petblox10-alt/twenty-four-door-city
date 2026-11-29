export const YEAR = 2026;
export const zones = [
  { name: 'Plaza de la Luna', subtitle: 'Donde comienza la magia', x: 0, z: 0, icon: 'moon' },
  { name: 'Barrio de las Cartas', subtitle: 'Palabras que abrazan', x: -12, z: 0, icon: 'mail' },
  { name: 'Bosque de los Susurros', subtitle: 'Lo que el corazón recuerda', x: -9, z: -12, icon: 'tree' },
  { name: 'Puerto de los Recuerdos', subtitle: 'Instantes que no se van', x: 10, z: 0, icon: 'anchor' },
  { name: 'Jardín de los Deseos', subtitle: 'Todo lo que nos espera', x: 9, z: -12, icon: 'flower' },
  { name: 'Colina de las Estrellas', subtitle: 'Un cielo para los dos', x: 0, z: -21, icon: 'star' },
] as const;
const names = ['La primera luz','El correo de medianoche','Un pequeño universo','La casa de las campanas','Palabras bajo la nieve','El sobre azul','La biblioteca del corazón','Una carta para mañana','El árbol que escucha','Flores de invierno','El sendero secreto','Un abrazo en el bosque','El faro de los instantes','La estación del ayer','El puente de los recuerdos','Nuestra pequeña orilla','Un deseo compartido','El invernadero azul','La fuente de los sueños','Promesas en flor','El reloj de las estrellas','La torre de la luna','La última chispa','Nuestra estrella'];
const types = ['letter','story','question','challenge'] as const;
export const doors = Array.from({ length: 24 }, (_, i) => {
  const zone = Math.floor(i / 4); const center = zones[zone] ?? zones[0];
   const offsets = [[-3, 3], [-3, -3], [3, -3], [3, 3]];
  const offset = offsets[i % 4] ?? [0,0];
  return { day: i + 1, zone, title: names[i] ?? 'Una sorpresa', kind: types[i % 4] ?? 'letter', x: center.x + (offset[0] ?? 0), z: center.z + (offset[1] ?? 0) };
});
export type Door = typeof doors[number];
export function entranceOf(door: Door) { return { x: door.x, y: .32, z: door.z + 1.65 }; }
export function unlockedDay(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year:'numeric', month:'numeric',day:'numeric' }).formatToParts(now);
  const value = (name: string) => Number(parts.find(p => p.type === name)?.value ?? 0);
  if (value('year') < YEAR) return 0;
  if (value('year') > YEAR) return 24;
  if (value('month') < 12) return 0;
  return Math.min(24, value('day'));
}
export function canOpen(day: number, available: number, exploration: boolean, discovered: number[]) {
  return day >= 1 && day <= 24 && (exploration || day <= available || discovered.includes(day));
}
export function addDiscovery(previous: number[], day: number, exploration: boolean) {
  return exploration ? previous : [...new Set([...previous, day])].sort((a,b) => a-b);
}
export function routeTo(from: {x:number;z:number}, to: {x:number;z:number}) {
  return [{ x: from.x, z: to.z }, to];
}
export const tales = [
 'Maia, hay lugares que no aparecen en ningún mapa. Se construyen con palabras pequeñas, con miradas y con ganas de quedarse. Esta villa es uno de ellos. Hoy, su primera luz es para ti.',
 'El cartero de Medianoche encontró un sobre que brillaba bajo la nieve. No tenía dirección: solo un nombre. «Maia». Y comprendió que algunas cartas no necesitan un camino, porque el corazón ya sabe llegar.',
 'Si pudiéramos guardar un instante en una estrella, ¿cuál elegirías?',
 'Esta noche, compartamos un deseo: cada uno escribe un lugar al que le gustaría ir juntos. Abrimos las respuestas al mismo tiempo.',
];
