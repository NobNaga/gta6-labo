// Convert a standalone author directive into a plain, searchable paragraph.
// Astro replaces that paragraph with a map component when rendering the guide.
export default function remarkMaps() {
  return (tree, file) => {
    function visit(node, parent) {
      if (node.type === 'paragraph' && node.children[0]?.value?.trimStart().startsWith('::map')) {
        // Read original Markdown before typographic quote replacement.
        const raw=String(file.value).slice(node.position.start.offset,node.position.end.offset);
        const match = /^::map\[([^\]\n]+)\]\{(group|pin)="([a-z0-9-]+)"\}$/.exec(raw.trim());
        if (!match || !match[1].trim() || parent.type !== 'root') {
          file.fail('地図は前後に空行を入れ、::map[表示名]{group="bank"} の形式で書いてください。', node);
        }
        const [, label, kind, key] = match;
        node.children = [{type:'text',value:label.trim()}];
        node.data = { hProperties: { 'data-guide-map': kind + ':' + key } };
      }
      for (const child of node.children ?? []) visit(child, node);
    }
    visit(tree, null);
  };
}
