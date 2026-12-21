// Only the aggregate for an article is persisted. No per-visitor records.
export const LIKE_DISPLAY_MIN = 10;

export function initLikes(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS likes (slug TEXT PRIMARY KEY, n INTEGER NOT NULL CHECK(n >= 0))');
}

export function likeCount(sql, slug, change) {
  if (change === 1) {
    sql.exec('INSERT INTO likes (slug,n) VALUES (?,1) ON CONFLICT(slug) DO UPDATE SET n=n+1', slug);
  } else if (change === -1) {
    sql.exec('UPDATE likes SET n=n-1 WHERE slug=? AND n>0', slug);
  }
  const count = sql.exec('SELECT n FROM likes WHERE slug=?', slug).toArray()[0]?.n ?? 0;
  return count > 0 && count >= LIKE_DISPLAY_MIN ? count : null;
}

export async function handleLike(request, env, slug, articles) {
  const url = new URL(request.url);
  if (url.search || (!articles.ja.includes(slug) && !articles.en.includes(slug)))
    return new Response(null, {status:404});
  const method = request.method;
  if (!['GET','POST','DELETE'].includes(method))
    return new Response(null, {status:405, headers:{Allow:'GET, POST, DELETE'}});
  // The Workers runtime can provide a readable stream even for a zero-byte POST.
  const hasBody = request.body !== null && request.headers.get('Content-Length') !== '0';
  if (method !== 'GET' && (request.headers.get('Origin') !== url.origin ||
      request.headers.get('X-Guide-Like') !== '1' || hasBody))
    return new Response(null, {status:403});
  const change = method === 'POST' ? 1 : method === 'DELETE' ? -1 : 0;
  const count = await env.VIEWS.getByName('likes').likeCount(slug,change);
  return Response.json({count}, {headers:{'Cache-Control':'no-store'}});
}
