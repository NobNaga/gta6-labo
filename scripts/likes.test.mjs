import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {handleLike,initLikes,likeCount,LIKE_DISPLAY_MIN} from '../worker/likes.js';

function fixture(t) {
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  // Mirror the synchronous SQL cursor used by the Durable Object.
  const sql={exec(text,...args) {
    const rows=db.prepare(text).all(...args);
    return {toArray:()=>rows};
  }};
  initLikes(sql);
  return {db,sql};
}

test('counts are independent per slug, never negative, and hidden below the configured limit',t=>{
  const {db,sql}=fixture(t);
  const min=LIKE_DISPLAY_MIN;
  assert.ok(Number.isSafeInteger(min) && min>0);
  assert.equal(likeCount(sql,'first',0),null);
  assert.equal(likeCount(sql,'first',-1),null);
  for(let i=1;i<min;i++) assert.equal(likeCount(sql,'first',1),null);
  assert.equal(likeCount(sql,'first',1),min);
  assert.equal(likeCount(sql,'second',0),null);
  initLikes(sql);
  assert.equal(likeCount(sql,'first',0),min);
  assert.equal(likeCount(sql,'first',1),min+1);
  assert.equal(likeCount(sql,'first',-1),min);
  assert.equal(likeCount(sql,'first',-1),null);
  for(let i=0;i<min;i++) likeCount(sql,'first',-1);
  assert.deepEqual({...db.prepare('SELECT * FROM likes').get()},{slug:'first',n:0});
});

test('likes API validates requests, shares a single counter and never caches totals',async t=>{
  const {sql}=fixture(t);
  const origin='https://example.com';
  const headers={Origin:origin,'X-Guide-Like':'1'};
  const env={VIEWS:{getByName(name){
    assert.equal(name,'likes');
    return {likeCount:(slug,delta)=>likeCount(sql,slug,delta)};
  }}};
  const api=(method,opts={},slug='test')=>handleLike(
    new Request(origin+'/api/likes/'+slug,{method,...opts}),env,slug,{ja:['test'],en:['test']});
  assert.equal((await api('GET',{},'unknown')).status,404);
  assert.equal((await api('POST')).status,403);
  assert.equal((await api('POST',{headers,body:'unexpected'})).status,403);
  assert.equal((await api('DELETE',{headers:{...headers,Origin:'https://other.example'}})).status,403);
  assert.equal((await api('PUT',{headers})).status,405);
  // Cloudflare may represent a zero-byte request as an empty stream.
  assert.equal((await api('DELETE',{headers:{...headers,'Content-Length':'0'},body:''})).status,200);
  for(let i=1;i<=LIKE_DISPLAY_MIN;i++) assert.equal((await api('POST',{headers})).status,200);
  const total=await api('GET');
  assert.equal(total.headers.get('Cache-Control'),'no-store');
  assert.deepEqual(await total.json(),{count:LIKE_DISPLAY_MIN});
  assert.deepEqual(await (await api('DELETE',{headers})).json(),{count:null});
});
