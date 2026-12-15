// 把 Blogger 舊文轉成 Markdown，圖片抓原圖轉 WebP，另產生 1200×630 分享圖。
// 用法：node scripts/import-blogger.mjs <feed.json> <設定.json>
// 設定.json：[{ "url": Blogger 網址, "slug": 新網址, "topic": 主題代碼, "description": 搜尋說明 }]
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const [feedPath, cfgPath] = process.argv.slice(2);
const feed = JSON.parse(fs.readFileSync(feedPath, 'utf8'));
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const NAVY = '#152831';

const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

const inline = (s) => decode(s
  .replace(/<strong>|<b>/g, '**').replace(/<\/strong>|<\/b>/g, '**')
  .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g, '[$2]($1)')
  .replace(/<br\s*\/?>/g, '\n')
  .replace(/<[^>]+>/g, '')).trim();

async function fetchImage(src, file) {
  const big = src.replace(/\/(s|w)\d+[^/]*\//, '/s0/');
  const res = await fetch(big);
  if (!res.ok) throw new Error(`圖片下載失敗 ${res.status}：${big}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toFile(file);
  return buf;
}

async function ogImage(buf, file) {
  // 圖卡多為直式，置中放在深色底上，不裁切文字
  const inner = await sharp(buf).resize({ width: 1200, height: 630, fit: 'contain', background: NAVY }).toBuffer();
  await sharp(inner).jpeg({ quality: 82 }).toFile(file);
}

for (const c of cfg) {
  const e = feed.feed.entry.find((x) => x.link.find((l) => l.rel === 'alternate').href === c.url);
  if (!e) throw new Error(`feed 找不到：${c.url}`);
  const dir = path.join('src/content/posts', c.slug);
  fs.mkdirSync(dir, { recursive: true });
  let html = e.content.$t.replace(/\r/g, '');

  // 最後更新日期移到前置資料
  let updated = e.updated.$t.slice(0, 10);
  html = html.replace(/<p>最後更新：(\d+) 年 (\d+) 月 (\d+) 日<\/p>/, (_, y, m, d) => {
    updated = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    return '';
  });

  // FAQ 微資料改成一般標題與段落，JSON-LD 由版型產生
  html = html.replace(/<div itemscope[^>]*>|<div itemprop="text">|<\/div>(?=\s*<\/div>)/g, '')
    .replace(/<h3 itemprop="name">/g, '<h3>');

  const out = [];
  let n = 0;
  let cover = '';
  const blocks = html.split(/(?=<(?:p|h2|h3|ul|ol|div class="separator")[ >])/);
  for (const b of blocks) {
    const t = b.trim();
    if (!t) continue;
    const img = t.match(/<img [^>]*alt="([^"]*)"[^>]*src="([^"]+)"/);
    if (img) {
      n += 1;
      const name = `${String(n).padStart(2, '0')}.webp`;
      const buf = await fetchImage(img[2], path.join(dir, name));
      if (n === 1) {
        cover = `./${name}`;
        await ogImage(buf, path.join('public/og', `${c.slug}.jpg`));
      }
      out.push(`![${decode(img[1])}](./${name})`);
      continue;
    }
    let m;
    if ((m = t.match(/^<h2>(.*?)<\/h2>/s))) out.push(`## ${inline(m[1])}`);
    else if ((m = t.match(/^<h3>(.*?)<\/h3>/s))) out.push(`### ${inline(m[1])}`);
    else if ((m = t.match(/^<(ul|ol)>(.*?)<\/\1>/s))) {
      const items = [...m[2].matchAll(/<li>(.*?)<\/li>/gs)].map((x, i) => `${m[1] === 'ol' ? `${i + 1}.` : '-'} ${inline(x[1])}`);
      out.push(items.join('\n'));
    } else if ((m = t.match(/^<p>(.*?)<\/p>/s))) {
      const s = inline(m[1]);
      if (s) out.push(s);
    } else {
      const s = inline(t);
      if (s) throw new Error(`${c.slug} 有沒處理的區塊：${t.slice(0, 80)}`);
    }
  }

  const fm = [
    '---',
    `title: ${JSON.stringify(c.title || e.title.$t.trim())}`,
    `description: ${JSON.stringify(c.description)}`,
    `date: ${e.published.$t.slice(0, 10)}`,
    `updated: ${updated}`,
    `topic: ${c.topic}`,
    `tags: ${JSON.stringify((e.category || []).map((x) => x.term))}`,
    `cover: ${cover}`,
    `coverAlt: ${JSON.stringify(out.find((x) => x.startsWith('![')).match(/^!\[(.*)\]/)[1])}`,
    `blogger: ${c.url}`,
    '---',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(dir, 'index.md'), fm + out.join('\n\n') + '\n');
  console.log(`${c.slug}：${out.length} 段、${n} 張圖`);
}
