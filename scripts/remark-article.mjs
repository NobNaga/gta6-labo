// Author annotations are removed before indexing. Keep the actual Markdown tables
// intact for no-JS reading, full-text search and the shared controls reference.
const columnCounts = {quick:[3],facts:[2],codes:[2,3],ranking:[],compare:[],controls:[],normal:[]};

// Keep button names in the rendered Markdown for no-JS readers and indexing.
function annotateInputs(node) {
  if (!node.children || ['heading','link','linkReference','image','definition'].includes(node.type)) return;
  node.children=node.children.flatMap(child=>{
    if (child.type!=='text') {
      annotateInputs(child);
      return child;
    }
    const parts=[];
    let from=0;
    for (const match of child.value.matchAll(/:(ps5|xbox)\[([^\]\n]+)\]/gi)) {
      if (match.index>from) parts.push({type:'text',value:child.value.slice(from,match.index)});
      parts.push({type:'emphasis',data:{hName:'span',hProperties:{'data-pad-input':match[1].toLowerCase()}},
        children:[{type:'text',value:match[2]}]});
      from=match.index+match[0].length;
    }
    if (!from) return child;
    if (from<child.value.length) parts.push({type:'text',value:child.value.slice(from)});
    return parts;
  });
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
    annotateInputs(tree);
  };
}
