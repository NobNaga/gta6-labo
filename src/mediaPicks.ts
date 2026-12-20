export type Entry = {
  url:string; author:string; ja:string[]; en:string[];
  guides?:string[]; spoiler?:boolean; draft?:boolean;
};

// Rebuild all external URLs from an approved provider and a post or video ID.
// Tracking parameters, share tokens, and arbitrary HTML never reach the page.
export function mediaSource(raw:string) {
  const url=new URL(raw);
  if(url.protocol==='https:' && !url.username && !url.password && !url.port) {
    const host=url.hostname.replace(/^www\./,'');
    if(['x.com','twitter.com','mobile.twitter.com'].includes(host)) {
      const match=/^\/(\w{1,15})\/status\/(\d{1,20})\/?$/.exec(url.pathname);
      if(match) return {kind:'x' as const,id:match[2],href:'https://x.com/'+match[1]+'/status/'+match[2]};
    }
    if(['youtube.com','m.youtube.com','youtu.be'].includes(host)) {
      const id=host==='youtu.be'?url.pathname.slice(1).replace(/\/$/,''):
        url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.match(/^\/(?:shorts|live)\/([^/]+)\/?$/)?.[1];
      if(id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return {kind:'youtube' as const,id,href:'https://www.youtube.com/watch?v='+id};
    }
  }
  throw Error('Xの個別投稿かYouTubeの動画URLを指定してください。 '+raw);
}

export function publishedPicks(entries:Entry[]) {
  const ids=new Set<string>();
  return entries.filter(item=>item.draft!==true).map(item=>{
    const source=mediaSource(item.url);
    const key=source.kind+':'+source.id;
    if(ids.has(key)) throw Error('厳選投稿の重複 '+key);
    ids.add(key);
    const valid=(s:unknown)=>typeof s==='string' && s.trim().length>0;
    if(!valid(item.author) || ![item.ja,item.en].every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(valid)) ||
       ![item.draft,item.spoiler].every(flag=>flag===undefined||typeof flag==='boolean') ||
       (item.guides!==undefined && (!Array.isArray(item.guides)||!item.guides.every(valid)))) {
      throw Error('厳選投稿の登録内容を確認してください。 '+key+' docs/picks.md');
    }
    return {...item,...source};
  });
}
