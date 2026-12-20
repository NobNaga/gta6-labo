import {readFileSync,appendFileSync} from 'node:fs';
import {publishedPicks} from '../src/mediaPicks.ts';

const picks=publishedPicks(JSON.parse(readFileSync('src/data/picks.json','utf8')));
const issues=[];
const queue=[...picks];
async function check() {
  while(queue.length) {
    const {kind,href,id,author}=queue.shift();
    const endpoint=new URL(kind==='x'?'https://publish.twitter.com/oembed':'https://www.youtube.com/oembed');
    endpoint.searchParams.set('url',href.replace('https://x.com/','https://twitter.com/'));
    endpoint.searchParams.set('format','json');
    const warn=reason=>issues.push('- ['+kind+' '+id+']('+href+') '+reason);
    try {
      const res=await fetch(endpoint,{signal:AbortSignal.timeout(6000)});
      if(!res.ok) {
        warn(([401,403,404,410].includes(res.status)?'非公開・削除・埋め込み制限の可能性':'取得できませんでした')+'（HTTP '+res.status+'）');
        continue;
      }
      const data=await res.json();
      if(!data.html || !data.author_name) warn('投稿情報を取得できませんでした');
      else if(data.author_name!==author) warn('投稿者の表示名が登録内容と異なります');
    } catch {
      warn('接続できませんでした。後で元の投稿を確認してください。');
    }
  }
}
await Promise.all([check(),check(),check()]);
const report=['','## 厳選動画・投稿','',picks.length+'件中、確認候補 '+issues.length+'件。配信元の公開情報を照合しました。再生可否は元投稿で確認してください。','',...issues,''].join('\n');
if(process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,report);
console.log(report);
