import rss from '@astrojs/rss';
import { SITE, url } from '../site';
import { allPosts } from '../posts';

export async function GET(context) {
  const posts = await allPosts();
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: new URL(url('/'), context.site).href,
    items: posts.map((p) => ({ title: p.data.title, description: p.data.description, pubDate: p.data.date, link: url(`/posts/${p.id}/`) })),
    customData: '<language>zh-TW</language>',
  });
}
