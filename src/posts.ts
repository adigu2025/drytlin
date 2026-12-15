import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

// 新到舊，草稿不出現
export async function allPosts(): Promise<Post[]> {
  const list = await getCollection('posts', ({ data }) => !data.draft);
  return list.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

// 從文章 HTML 的「常見問題」段落抓出問答，給 FAQPage 結構化資料用
export function faqOf(html = ''): { q: string; a: string }[] {
  const m = html.match(/<h2[^>]*>常見問題<\/h2>([\s\S]*?)(?=<h2|$)/);
  if (!m) return [];
  const strip = (s: string) => s.replace(/<[^>]+>/g, '').trim();
  return [...m[1].matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3|$)/g)].map((x) => ({ q: strip(x[1]), a: strip(x[2]) }));
}
