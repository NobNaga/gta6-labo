export function chapterNumber(id: string) {
  const match = /^mission-chapter([1-9]\d*)-list$/.exec(id);
  return match ? Number(match[1]) : undefined;
}

export function categoryPosts<T extends { id: string; data: { category: string } }>(
  posts: readonly T[], category: string,
) {
  const entries = posts.filter(post => post.data.category === category);
  if (category === 'missions') {
    // A stable sort keeps individual guides in their original newest-first order.
    const rank = (post: T) => chapterNumber(post.id) ?? Number.MAX_SAFE_INTEGER;
    entries.sort((a, b) => rank(a) - rank(b));
  }
  return entries;
}
