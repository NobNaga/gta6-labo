import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';
import type { Guide } from './guides';

type Node = DefaultTreeAdapterMap['node'];
type Section = { id: string; heading: string; lines: string[] };
export type ArticleTable = { id: string; heading: string; headers: string[]; rows: string[][] };

function plain(node: Node): string {
  if ('value' in node) return node.value;
  if (node.nodeName === 'br') return ' ';
  if (!('childNodes' in node) || ['script','style','template'].includes(node.nodeName)) return '';
  return node.childNodes.map(plain).join('').replace(/\s+/g, ' ');
}

// Read Astro's rendered Markdown at build time so fragments and table labels match the page.
export function articleData(post: Guide) {
  const root = parseFragment(post.rendered?.html ?? '');
  const sections: Section[] = [{ id: '', heading: '', lines: [] }];
  const tables: ArticleTable[] = [];
  let section = sections[0];
  function visit(node: Node) {
    if (!('childNodes' in node)) return;
    // Neither site search nor the separate controls reference should reveal a solution.
    if (node.nodeName === 'details' && 'attrs' in node &&
        node.attrs.some(a => a.name === 'class' && a.value.split(/\s+/).includes('story-detail'))) return;
    if (/^h[1-6]$/.test(node.nodeName) && 'attrs' in node) {
      section = { id: node.attrs.find(a => a.name === 'id')?.value ?? '', heading: plain(node).trim(), lines: [] };
      sections.push(section);
    } else if (node.nodeName === 'table') {
      const [headers, ...rows] = node.childNodes.flatMap(group => 'childNodes' in group
        ? group.childNodes.filter(tr => tr.nodeName === 'tr' && 'childNodes' in tr)
          .map(tr => 'childNodes' in tr ? tr.childNodes.filter(c => ['th','td'].includes(c.nodeName)).map(c => plain(c).trim()) : [])
        : []);
      if (!headers) return;
      tables.push({ id: section.id, heading: section.heading, headers, rows });
      section.lines.push(headers.join(' ｜ '));
      for (const row of rows) {
        section.lines.push(row.map((cell, i) => i ? [headers[i], cell].filter(Boolean).join(' ') : cell).join(' ｜ '));
      }
    } else if (['p','li','pre'].includes(node.nodeName)) {
      section.lines.push(plain(node).trim());
    } else if (!['script','style','template'].includes(node.nodeName)) {
      node.childNodes.forEach(visit);
    }
  }
  visit(root);
  return { sections, tables };
}
