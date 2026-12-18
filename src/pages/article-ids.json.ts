import { guides, languages } from '../guides';

// Wrangler imports this build output. Only published article IDs can be counted.
export async function GET() {
  const entries = await Promise.all(languages.map(async lang => [
    lang, (await guides(lang)).filter(post => !post.data.draft).map(post => post.id),
  ]));
  return Response.json(Object.fromEntries(entries));
}
