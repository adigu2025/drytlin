import { url } from '../site';
// 不擋爬蟲：試運行期間靠每頁的 noindex 不收錄（擋了反而看不到 noindex）
export function GET({ site }: { site: URL }) {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL(url('/sitemap-index.xml'), site).href}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
