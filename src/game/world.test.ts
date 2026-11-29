import {describe,it,expect} from 'vitest';
import {unlockedDay,canOpen,addDiscovery,doors,zones,entranceOf} from './world';
describe('Villa Medianoche rules',()=>{
 it('opens December 1 at midnight in Peru, not UTC',()=>{expect(unlockedDay(new Date('2026-12-01T04:59:59Z'))).toBe(0);expect(unlockedDay(new Date('2026-12-01T05:00:00Z'))).toBe(1)});
 it('keeps future days locked',()=>{expect(canOpen(2,1,false,[])).toBe(false);expect(canOpen(1,1,false,[])).toBe(true)});
 it('caps the calendar at 24',()=>{expect(unlockedDay(new Date('2026-12-31T12:00:00Z'))).toBe(24)});
 it('allows all 24 in exploration without changing Maia progress',()=>{expect(canOpen(24,0,true,[])).toBe(true);expect(addDiscovery([1],24,true)).toEqual([1])});
 it('revisits discovered doors',()=>{expect(canOpen(4,0,false,[4])).toBe(true);expect(addDiscovery([4],4,false)).toEqual([4])});
 it('has six districts and four doors in each',()=>{expect(zones).toHaveLength(6);expect(doors).toHaveLength(24);for(let i=0;i<6;i++)expect(doors.filter(d=>d.zone===i)).toHaveLength(4)});
 it.each([
  ['Plaza de la Luna',[1,2,3,4]],['Barrio de las Cartas',[5,6,7,8]],
  ['Bosque de los Susurros',[9,10,11,12]],['Puerto de los Recuerdos',[13,14,15,16]],
  ['Jardín de los Deseos',[17,18,19,20]],['Colina de las Estrellas',[21,22,23,24]],
 ])('keeps the consecutive days in %s',(name,days)=>{
  const zone=zones.findIndex(item=>item.name===name);
  expect(doors.filter(door=>door.zone===zone).map(door=>door.day)).toEqual(days);
 });
 it('anchors plates at each house entrance rather than above its roof',()=>{
  for(const door of doors)expect(entranceOf(door)).toEqual({x:door.x,y:.32,z:door.z+1.65});
 });
});
