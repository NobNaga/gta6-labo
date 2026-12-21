import { markTrophies } from './remark-trophies.mjs';

// Author annotations are removed before indexing. Keep the actual Markdown tables
// intact for no-JS reading, full-text search and the shared controls reference.
const columnCounts = {quick:[3],facts:[2],codes:[2,3],ranking:[],compare:[],controls:[],normal:[]};

// Preserve label text for no-JS readers and indexing. Leave links and code alone.
const badges = {
  '取り逃し注意':'missable', 'possibly missable':'missable',
  '後戻り不可':'warning', 'no return':'warning',
  '時限':'timed', timed:'timed', '任意':'optional', optional:'optional',
};
function annotateInline(node) {
  if (!node.children || ['heading','link','linkReference','image','definition'].includes(node.type)) return;
  node.children=node.children.flatMap(child=>{
    if (child.type!=='text') {
      annotateInline(child);
      return child;
    }
    const parts=[];
    let from=0;
    for (const match of child.value.matchAll(/:(ps5|xbox)\[([^\]\n]+)\]|【(後戻り不可|時限|任意|取り逃し注意)】|\[(No Return|Timed|Optional|Possibly Missable)\]/gi)) {
      if (match.index>from) parts.push({type:'text',value:child.value.slice(from,match.index)});
      const label=match[2] ?? match[3] ?? match[4];
      const hProperties=match[1] ? {'data-pad-input':match[1].toLowerCase()} : {'data-badge':badges[label.toLowerCase()]};
      parts.push({type:'emphasis',data:{hName:'span',hProperties},children:[{type:'text',value:label}]});
      from=match.index+match[0].length;
    }
    if (!from) return child;
    if (from<child.value.length) parts.push({type:'text',value:child.value.slice(from)});
    return parts;
  });
}

// Mark only the secret range. Use real details/summary so the initial HTML
// works offline and without JavaScript. Keep author labels as escaped text.
function foldSpoilers(tree,file) {
  const output=[];
  let start;
  function protect(node) {
    if(node.data?.hProperties?.['data-guide-map'])
      file.fail('地図はネタバレの折りたたみの外に置いてください。',node);
    if(node.type==='footnoteReference' || node.type==='footnoteDefinition')
      file.fail('折りたたみの中では、脚注を使わず本文に記載してください。',node);
    // Astro automatically advertises h2 text in both tables of contents.
    // Keep the heading semantics without creating a jump link into closed text.
    if(node.type==='heading') {
      node.type='paragraph';
      node.data={hName:'div',hProperties:{role:'heading','aria-level':node.depth}};
    }
    for(const child of node.children??[]) protect(child);
  }
  for(const block of tree.children) {
    const raw=block.type==='paragraph'?String(file.value).slice(block.position.start.offset,block.position.end.offset).trim():'';
    if(!raw.startsWith(':::')) {
      if(start) {
        protect(block);
        start.blocks.push(block);
      } else output.push(block);
      continue;
    }
    if(raw===':::') {
      if(!start) file.fail('::: に対応する :::spoiler[見出し] がありません。',block);
      if(!start.blocks.length) file.fail('折りたたむ本文がありません。',block);
      output.push({type:'blockquote',data:{hName:'details',hProperties:{className:['story-detail']}},children:[
        {type:'paragraph',data:{hName:'summary'},children:[{type:'text',value:start.label}]},
        {type:'blockquote',data:{hName:'div',hProperties:{'data-nosnippet':''}},children:start.blocks},
      ]});
      start=undefined;
      continue;
    }
    const label=/^:::spoiler\[([^\]\r\n]+)\]$/.exec(raw)?.[1].trim();
    if(!label || start) file.fail(':::spoiler[見出し] と ::: は前後に空行を入れ、入れ子にせず記入してください。',block);
    start={label,block,blocks:[]};
  }
  if(start) file.fail(':::spoiler[見出し] の終わりに空行と ::: が必要です。',start.block);
  tree.children=output;
}

export default function remarkArticle() {
  return (tree,file)=>{
    const blocks=tree.children;
    for(let i=0;i<blocks.length;i++) {
      const block=blocks[i];
      if(block.type==='blockquote') {
        const first=block.children[0]?.children?.[0];
        if(first?.type!=='text') continue;
        const tag=/^\[!(TIP|WARNING)\](?:\s+|$)/.exec(first.value);
        if(!tag) continue;
        first.value=first.value.slice(tag[0].length);
        block.data={hProperties:{'data-callout':tag[1].toLowerCase()}};
        if(!first.value && block.children[0].children.length===1) block.children.shift();
        if(!block.children.length) file.fail('要点・注意の本文がありません',block);
      }
      if(block.type!=='paragraph' || !block.children[0]?.value?.startsWith('::table')) continue;
      const raw=String(file.value).slice(block.position.start.offset,block.position.end.offset);
      const key=/^::table\[([a-z]+)\]$/.exec(raw.trim())?.[1];
      const table=blocks[i+1];
      if(!Object.hasOwn(columnCounts,key) || table?.type!=='table')
        file.fail('::table[種類] の前後に空行を入れ、すぐ下に対応する表を置いてください。docs/article-design.md を参照。',block);
      const counts=columnCounts[key];
      if(['ranking','compare','controls'].includes(key) && table.children[0].children.length<2)
        file.fail(key+' には2列以上の表を指定してください。',block);
      if(counts.length && !counts.includes(table.children[0].children.length))
        file.fail(key+' の列数は '+counts.join(' または ')+' 列です。',block);
      table.data={hProperties:{'data-table-style':key}};
      blocks.splice(i,1);
    }
    foldSpoilers(tree,file);
    annotateInline(tree);
    if (file.basename === 'trophy-list.md') markTrophies(tree,file);
  };
}
