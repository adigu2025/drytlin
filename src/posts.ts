import { getCollection, type CollectionEntry } from 'astro:content';
import { readMinutes, fmtDate, type ListItem } from 'site-theme/lib';
import { url, topicName } from './site';

export type Post = CollectionEntry<'posts'>;

// 新到舊，草稿不出現
export async function allPosts(): Promise<Post[]> {
  const list = await getCollection('posts', ({ data }) => !data.draft);
  return list.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

// 給版型的文章列表用：meta 是「日期｜主題｜閱讀約 N 分鐘」
export const toItems = (posts: Post[]): ListItem[] =>
  posts.map((p) => ({
    href: url(`/posts/${p.id}/`),
    title: p.data.title,
    description: p.data.description,
    meta: `${fmtDate(p.data.date)}｜${topicName(p.data.topic)}｜閱讀約 ${readMinutes(p.body)} 分鐘`,
    cover: p.data.cover,
  }));
