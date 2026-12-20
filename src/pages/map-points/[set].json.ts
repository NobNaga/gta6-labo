import { mapSets } from '../../guideMaps';
import { towns } from '../../mapData';
import type { APIRoute } from 'astro';

export function getStaticPaths() {
  return Array.from(mapSets.keys(),set=>({params:{set}}));
}
export const GET:APIRoute = ({params}) =>
  new Response(JSON.stringify({pins:mapSets.get(params.set!),towns}),{headers:{'Content-Type':'application/json'}});
