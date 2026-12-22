import { DurableObject } from 'cloudflare:workers';
import articles from '../dist/article-ids.json';
import { handleLike, initLikes, likeCount } from './likes.js';

const dayInJapan = () => Math.floor((Date.now() + 9 * 3600000) / 86400000);

// One aggregate per day and article, partitioned by language. No visitor identifiers.
export class GuideViews extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS views (day INTEGER, slug TEXT, n INTEGER NOT NULL, PRIMARY KEY(day,slug))');
  }

  likeCount(slug, change) {
    if (!this.likesReady) {
      initLikes(this.sql);
      this.likesReady = true;
    }
    return likeCount(this.sql, slug, change);
  }

  record(slug, day = dayInJapan()) {
    if (this.cleaned !== day) {
      this.sql.exec('DELETE FROM views WHERE day < ?', day - 29);
      this.cleaned = day;
    }
    this.sql.exec('INSERT INTO views (day,slug,n) VALUES (?,?,1) ON CONFLICT(day,slug) DO UPDATE SET n=n+1', day, slug);
    this.cached = undefined;
  }

  // A separate object shares the daily counters and retention policy, never the rankings.
  visitors(increment) {
    const day = dayInJapan();
    if (increment) this.record('total', day);
    const count = this.sql.exec("SELECT n FROM views WHERE day=? AND slug='total'", day).toArray()[0]?.n ?? 0;
    return {day, count};
  }

  popular(lang) {
    const today = dayInJapan();
    if (this.cached?.day === today) return this.cached.results;
    const valid = new Set(articles[lang]);
    const totals = this.sql.exec(
      'SELECT slug, SUM(n) AS monthly, SUM(CASE WHEN day >= ? THEN n ELSE 0 END) AS weekly FROM views WHERE day BETWEEN ? AND ? GROUP BY slug',
      today - 6, today - 29, today
    ).toArray().filter(row => valid.has(row.slug));
    const top = key => totals.filter(row => row[key] > 0)
      .sort((a,b) => b[key] - a[key] || a.slug.localeCompare(b.slug))
      .slice(0, 5).map(row => row.slug);
    const results = { 7: top('weekly'), 30: top('monthly') };
    this.cached = { day: today, results };
    return results;
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/api/visitors') {
      const post = request.method === 'POST';
      if (url.search) return new Response(null, {status:400});
      if (!post && request.method !== 'GET') return new Response(null, {status:405});
      if (post && (request.headers.get('Origin') !== url.origin ||
          request.headers.get('X-Site-Visit') !== '1' ||
          (request.body !== null && request.headers.get('Content-Length') !== '0'))) {
        return new Response(null, {status:403});
      }
      try {
        const data = await env.VIEWS.getByName('visitors').visitors(post);
        const remaining = (data.day + 1) * 86400 - 9 * 3600 - Date.now() / 1000;
        const ttl = Math.max(0, Math.min(300, Math.floor(remaining)));
        return Response.json(data, {headers: {'Cache-Control': post ? 'no-store' : 'private, max-age=' + ttl}});
      } catch {
        return new Response(null, {status:503});
      }
    }
    const rank = path.match(/^\/api\/popular\/(ja|en)$/);
    const read = path.match(/^\/api\/read\/(ja|en)\/([a-z0-9_-]+)$/);
    const like = path.match(/^\/api\/likes\/([a-z0-9_-]+)$/);
    if (like) {
      try {
        return await handleLike(request, env, like[1], articles);
      } catch {
        return new Response(null, {status:503});
      }
    }
    if (!rank && !read) return env.ASSETS.fetch(request);
    const lang = (rank || read)[1];
    if (url.search) return new Response(null, { status: 400 });
    try {
      if (read) {
        if (request.method !== 'POST' || request.headers.get('Origin') !== url.origin ||
          request.headers.get('X-Guide-View') !== '1' || !articles[lang].includes(read[2])) {
          return new Response(null, { status: 403 });
        }
        await env.VIEWS.getByName(lang).record(read[2]);
        return new Response(null, { status: 204 });
      }
      if (request.method !== 'GET') return new Response(null, { status: 405 });
      const cache = caches.default;
      const cached = await cache.match(request);
      if (cached) return cached;
      const data = await env.VIEWS.getByName(lang).popular(lang);
      const response = Response.json(data, {
        headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' },
      });
      ctx.waitUntil(cache.put(request, response.clone()));
      return response;
    } catch {
      return new Response(null, { status: 503 });
    }
  },
};
