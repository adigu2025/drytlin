import { getCollection, type CollectionEntry } from 'astro:content';
import type { ListItem } from 'site-theme/lib';
import { url, fmtDate, topicName } from './site';

export type Post = CollectionEntry<'posts'>;

// 新到舊，草稿不出現
export async function allPosts(): Promise<Post[]> {
  const list = await getCollection('posts', ({ data }) => !data.draft);
  return list.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

// 給版型的文章列表用
export const toItems = (posts: Post[]): ListItem[] =>
  posts.map((p) => ({
    href: url(`/posts/${p.id}/`),
    title: p.data.title,
    description: p.data.description,
    meta: `${fmtDate(p.data.date)}｜${topicName(p.data.topic)}`,
    cover: p.data.cover,
  }));
