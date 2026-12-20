type Device = 'ps5' | 'xbox';

// Match controller labels, never substrings of names like Xbox or L20.
const directions = /十字キー(?:上下|左右|[上下左右])?|D-pad(?: (?:[Uu]p *\/ *[Dd]own|[Ll]eft *\/ *[Rr]ight|[Uu]p|[Dd]own|[Ll]eft|[Rr]ight))?/;
const inputs = {
  ps5: /[△○〇◯×✕□]|[LR][123]|Triangle|Circle|Square|Cross|OPTIONS|Options|タッチパッド|[Tt]ouchpad/,
  xbox: /[ABXY]|[LR][BTS]|メニューボタン|ビューボタン|Menu|View/,
};
const pattern = (device:Device) => new RegExp(
  '(?<![a-zA-Z0-9_])(?:'+directions.source+'|'+inputs[device].source+')(?![a-zA-Z0-9_])','g');
const patterns = {ps5:pattern('ps5'),xbox:pattern('xbox')};

const faces:Record<string,string> = {
  '△':'Triangle','○':'Circle','〇':'Circle','◯':'Circle','□':'Square','×':'Cross','✕':'Cross',
  'タッチパッド':'Touchpad',touchpad:'Touchpad','メニューボタン':'Menu','ビューボタン':'View',OPTIONS:'Options',
};
const names:Record<string,string> = {
  Triangle:'三角',Circle:'丸',Square:'四角',Cross:'バツ',Menu:'メニュー',View:'ビュー',Touchpad:'タッチパッド',Options:'オプション',
};
const paths:Record<string,string> = {
  Triangle:'M10 2.5 18 16H2Z', Circle:'M10 2.5a7.5 7.5 0 1 0 .01 0Z',
  Square:'M3.5 3.5h13v13h-13Z', Cross:'M3.5 3.5l13 13m-13 0 13-13',
  Menu:'M3 5h14M3 10h14M3 15h14', View:'M6.5 12H2V3H13V6 M7 8h11v9H7Z',
  Touchpad:'M2 4h16l-1.5 12h-13Z M6 8h.1M10 8h.1M14 8h.1M8 12h.1M12 12h.1',
  Pad:'M7 1H13V7H19V13H13V19H7V13H1V7H7Z',
};
const arrows:Record<string,string> = {
  '上':'↑','下':'↓','左':'←','右':'→','上下':'↕','左右':'↔',
  up:'↑',down:'↓',left:'←',right:'→','up/down':'↕','left/right':'↔',
};

export function* padInputs(text:string, device:Device) {
  for(const match of text.matchAll(patterns[device])) {
    const raw=match[0];
    const index=match.index;
    // An English article at the start of a sentence isn't the Xbox A button.
    if(raw==='A' && !text.slice(0,index).trim() && /^\s+[a-z]+/i.test(text.slice(index+1))) continue;
    const pad=/^(十字キー|D-pad)/.test(raw);
    const key=pad?'Pad':faces[raw]??raw;
    const arrow=pad?arrows[raw.replace(/^(十字キー|D-pad)/,'').replaceAll(' ','').toLowerCase()]:'';
    const shape=/^[LR][1B]$/.test(key)?'shoulder':/^[LR][2T]$/.test(key)?'trigger':
      /^[LR][3S]$/.test(key)?'stick':key==='Touchpad'?'touch':key==='Options'?'options':'face';
    yield {index,raw,key,shape,arrow};
  }
}

function render(text:Text, device:Device) {
  const run=document.createElement('span');
  run.className='pad-run';
  const ja=document.documentElement.lang==='ja';
  let offset=0;
  for(const {index,raw,key,shape,arrow} of padInputs(text.data,device)) {
    const chip=document.createElement('kbd');
    chip.className='pad-key '+shape;
    chip.dataset.key=key;
    chip.dataset.pad=device;
    const label=key==='Pad'?raw:ja?(names[key]??key):key;
    chip.title=(device==='ps5'?'PS5':'Xbox')+' '+label;
    chip.setAttribute('role','img');
    chip.setAttribute('aria-label',chip.title);
    // Keep source text exactly once for filtering, copying and article search.
    const source=document.createElement('span');
    source.textContent=raw;
    chip.append(source);
    if(paths[key]) {
      source.className='pad-source';
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 20 20');
      svg.setAttribute('aria-hidden','true');
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',paths[key]);
      svg.append(path);
      chip.append(svg);
    }
    if(arrow) chip.dataset.arrow=arrow;
    const gap=text.data.slice(offset,index);
    const previous=run.lastElementChild;
    if(previous?.matches('.pad-key') && /^\s*[+＋/／]\s*$/.test(gap)) {
      const pair=document.createElement('span');
      pair.className='pad-pair';
      const separator=document.createElement('span');
      separator.textContent=gap;
      pair.append(previous,separator,chip);
      run.append(pair);
    } else run.append(gap,chip);
    offset=index+raw.length;
  }
  if(!offset) return;
  run.append(text.data.slice(offset));
  text.replaceWith(run);
}

function decorate(root:Element, device:Device) {
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes:Text[]=[];
  while(walker.nextNode()) {
    const node=walker.currentNode as Text;
    if(!node.parentElement?.closest('a,button,kbd,pre,code,svg,script,style,.pad-run')) nodes.push(node);
  }
  for(const node of nodes) render(node,device);
}

export function setupPadKeys() {
  for(const el of document.querySelectorAll('[data-pad-input]')) {
    const device=el.getAttribute('data-pad-input');
    if(device==='ps5' || device==='xbox') decorate(el,device);
  }
  for(const table of document.querySelectorAll<HTMLTableElement>('.prose table,.reference table')) {
    const labels=Array.from(table.tHead?.rows[0]?.cells??[],c=>c.textContent?.trim().toLowerCase());
    const ps=labels.indexOf('ps5'), xbox=labels.indexOf('xbox');
    const both=ps>=0 && xbox>=0;
    const melee=table.closest('[data-guide-id="melee-combat"]');
    for(const row of table.rows) {
      if(both && row.cells[ps] && row.cells[xbox]) {
        const left=row.cells[ps],right=row.cells[xbox];
        left.dataset.device='ps5';
        right.dataset.device='xbox';
        if(/^(同じ|同左|same)$/i.test(right.textContent?.trim()??'')) {
          right.textContent=left.textContent?.replace(/\bL2\b/g,'LT').replace(/\bR2\b/g,'RT')??'';
        }
      }
      if(row.parentElement!==table.tHead) {
        for(const cell of row.cells) {
          const label=labels[cell.cellIndex];
          if(label==='ps5'||label==='xbox') decorate(cell,label);
          else if(melee && (label==='入力'||label==='input')) decorate(cell,'ps5');
        }
      }
    }
  }
}
