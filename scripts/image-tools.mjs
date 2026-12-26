import sharp from 'sharp';

// Always encode from the original, never from a previous build or another rendition.
export async function variants(input, { preview, diagram, previewWidth = 192 }) {
  const source=sharp(input);
  const meta=await source.metadata();
  if(meta.pages>1) return { full:input };
  const small=preview ? await source.clone().rotate()
    .resize(previewWidth, Math.round(previewWidth*0.75),{fit:'inside',withoutEnlargement:true})
    .webp({quality:80}).toBuffer() : undefined;
  const threshold=diagram ? 500000 : 120000;
  let full=input;
  if(input.length>=threshold) {
    const encoded=await source.clone().rotate().webp({
      quality:diagram ? 93 : 84, smartSubsample:true, effort:5,
    }).toBuffer();
    if(encoded.length<input.length) full=encoded;
  }
  return { full, small };
}
