function chapterNumber(id: string) {
  const match = /^mission-chapter([1-9]\d*)-list$/.exec(id);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

export function categoryPosts<T extends { id: string; data: { category: string } }>(
  posts: readonly T[], category: string,
) {
  const entries = posts.filter(post => post.data.category === category);
  if (category === 'missions') {
    // A stable sort keeps individual guides in their original newest-first order.
    entries.sort((a, b) => chapterNumber(a.id) - chapterNumber(b.id));
  }
  return entries;
}
