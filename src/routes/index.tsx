import { createFileRoute } from '@tanstack/react-router';
import { VillaExperience } from '@/game/experience';
export const Route = createFileRoute('/')({
 ssr:false,
 head:()=>({meta:[
 {title:'Villa Medianoche · Un diciembre para Maia'},
 {name:'description',content:'Un pueblo mágico bajo la luna. Veinticuatro días, pequeños secretos y un cielo compartido para Maia.'},
 {property:'og:title',content:'Villa Medianoche · Un diciembre para Maia'},
 {property:'og:description',content:'Una invitación a descubrir un pequeño mundo navideño creado con amor para Maia.'},
 {property:'og:type',content:'website'},
 {name:'twitter:card',content:'summary_large_image'},
 {name:'robots',content:'noindex, nofollow'},
 ]}),
 component:VillaExperience,
});
