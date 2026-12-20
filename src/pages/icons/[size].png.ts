import sharp from 'sharp';

export function getStaticPaths() {
  return ['180','192','512'].map(size=>({params:{size}}));
}
export async function GET({params:{size}}:{params:{size:string}}) {
  const width=Number(size);
  const mark=await sharp('public/assets/sunset.svg',{density:1200}).resize(Math.round(width*.86)).png().toBuffer();
  const icon=await sharp({create:{width,height:width,channels:3,background:'#0d0e19'}})
    .composite([{input:mark,gravity:'centre'}]).png().toBuffer();
  return new Response(new Uint8Array(icon),{headers:{'Content-Type':'image/png'}});
}
