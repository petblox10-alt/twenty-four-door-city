import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { unlockedDay } from './world';
const secretSchema = z.string().regex(/^[a-f0-9]{64}$/);
async function digest(secret: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('');
}
export const beginJourney = createServerFn({method:'POST'}).handler(async () => {
  const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2,'0')).join('');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.from('villa_journeys').insert({secret_hash: await digest(secret)});
  if (error) throw new Error('No se pudo guardar tu invitación. Inténtalo de nuevo.');
  return {secret};
});
export const journeyProgress = createServerFn({method:'POST'}).inputValidator(z.object({secret:secretSchema, day:z.number().int().min(1).max(24).optional()})).handler(async ({data}) => {
  const hash = await digest(data.secret);
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const {data: journey, error} = await supabaseAdmin.from('villa_journeys').select('id').eq('secret_hash',hash).maybeSingle();
  if(error || !journey) throw new Error('La invitación no es válida.');
  if(data.day !== undefined) {
    if(data.day > unlockedDay(new Date())) throw new Error('Esta puerta todavía duerme.');
    const result = await supabaseAdmin.from('villa_discoveries').upsert({journey_id:journey.id,day:data.day},{onConflict:'journey_id,day',ignoreDuplicates:true});
    if(result.error) throw new Error('No se pudo guardar la estrella.');
  }
  const result = await supabaseAdmin.from('villa_discoveries').select('day').eq('journey_id',journey.id).order('day').limit(24);
  if(result.error) throw new Error('No se pudo recuperar tu progreso.');
  return {days:result.data.map(row => row.day), available:unlockedDay(new Date())};
});
