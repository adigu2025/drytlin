// Blogger 發布版轉成 publish.mjs 吃的 Markdown：網站文字以 YT 在 Blogger 上發布的版本為準（YT 2026-12-17）。
// 用法：
//   node scripts/from-blogger.mjs <Blogger 網址> [--alts <檔案>] > 暫存.md
//       印出「# 標題」加內文，每張圖換成獨立一段【圖卡 N：圖片說明】
//   node scripts/from-blogger.mjs <Blogger 網址> --info
//       印出發布日、標籤、圖片張數，發布日給 publish.mjs 的 --date 用
//   加 --feed <feed.json> 改用存好的 feed，不連網抓
// 圖卡編號 N 取自圖片檔名結尾的 -01、-02（匯出的 JPG 檔名），YT 在 Blogger 調換圖片順序也對得到同一張；
//   檔名沒有編號才照出現順序。
// 圖片說明：Blogger 上的 alt 優先；空的就從 --alts 檔裡的【圖卡 N：說明】補（內容包或網站文章都可以）。
// 接著：node scripts/publish.mjs 暫存.md --slug … --topic … --desc … --images <圖卡 JPG 資料夾> --date <發布日> --blogger <網址>
import fs from 'node:fs';
import { toMarkdown } from './migrate.mjs';

const BLOG = 'https://yantinglinmd.blogspot.com';
const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const url = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'));
const die = (msg) => { console.error(msg); process.exit(1); };

if (!url || !url.startsWith(`${BLOG}/`)) die(`要給 Blogger 文章網址（${BLOG}/…），收到：${url || '（沒有）'}`);

async function loadEntries() {
  if (opt('feed')) return JSON.parse(fs.readFileSync(opt('feed'), 'utf8')).feed.entry || [];
  // 新文章一定在最前面；草稿、排程文章不會出現在公開 feed
  const res = await fetch(`${BLOG}/feeds/posts/default?alt=json&max-results=25`);
  if (!res.ok) die(`Blogger feed 讀取失敗 HTTP ${res.status}`);
  return (await res.json()).feed.entry || [];
}

const entries = await loadEntries();
const e = entries.find((x) => x.link.find((l) => l.rel === 'alternate')?.href === url);
if (!e) die(`公開 feed 找不到 ${url}。還沒按發布、網址打錯，或是較舊的文章（只查最新 25 篇）。`);
const r = toMarkdown(e.content.$t);

if (argv.includes('--info')) {
  const tags = (e.category || []).map((x) => x.term);
  console.log(`標題 ${e.title.$t.trim()}\n發布日 ${e.published.$t.slice(0, 10)}\n標籤 ${tags.join('、')}\n圖片 ${r.images.length} 張`);
  process.exit(0);
}

const alts = {};
if (opt('alts')) {
  for (const m of fs.readFileSync(opt('alts'), 'utf8').matchAll(/^【圖卡 ?(\d+)[：:](.+?)】\s*$/gm)) alts[+m[1]] = m[2].trim();
}
const errs = [];
const nums = r.images.map((img, i) => {
  const m = decodeURIComponent(img.src.split('/').pop()).match(/-(\d+)\.(?:jpe?g|png|webp)$/i);
  return m ? +m[1] : i + 1;
});
const dup = nums.find((n, i) => nums.indexOf(n) !== i);
if (dup) errs.push(`有兩張圖的檔名編號都是 ${dup}，對不到圖卡資料夾`);
const text = r.images.map((img, i) => {
  const s = img.alt || alts[nums[i]];
  if (!s) errs.push(`圖卡 ${nums[i]} 在 Blogger 上沒有 alt，${opt('alts') ? `--alts 檔裡也沒有【圖卡 ${nums[i]}：說明】` : '請用 --alts 指定有【圖卡 N：說明】的檔案'}`);
  return s;
});
let k = 0;
const body = r.blocks.map((b) => b.replace(/^!\[.*\]\(IMG\d+\)$/, () => { const i = k++; return `【圖卡 ${nums[i]}：${text[i]}】`; }));
if (!body.length) errs.push('內文是空的');
if (errs.length) die(errs.join('\n'));

process.stdout.write(`# ${e.title.$t.trim()}\n\n${body.join('\n\n')}\n`);
