import { languages, guides } from '../../guides';
import { searchData } from '../../searchData';

export async function getStaticPaths() {
  return Promise.all(languages.map(async lang=>{
    const {id,body}=searchData(await guides(lang),lang);
    return {params:{id},props:{body}};
  }));
}
export function GET({props}:{props:{body:string}}) {
  return new Response(props.body,{headers:{'Content-Type':'application/json; charset=utf-8'}});
}
