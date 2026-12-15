import { getCollection, type CollectionEntry } from 'astro:content';
import { readMinutes, type ListItem } from 'site-theme/lib';
import { url, topicName } from './site';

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
    meta: `${topicName(p.data.topic)}｜閱讀約 ${readMinutes(p.body)} 分鐘`,
    cover: p.data.cover,
  }));
