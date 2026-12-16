// 發布到網站：把內容包的 Blog 版（或一般衛教文章）轉成網站文章。
// 用法：
//   node scripts/publish.mjs <內容包或文章.md> --slug <英文網址> --topic <主題代碼> --desc "<搜尋說明>"
//        [--images <圖卡資料夾>] [--tags 標籤1,標籤2] [--date YYYY-MM-DD]
//        [--blogger <Blogger 網址>] [--threads <Threads 網址>] [--map <對照表>]
// 帶 --blogger 時順便補進 scripts/blogger-map.json。
// 圖片位置：內文獨立一段寫【圖卡 N：圖片說明】，N 是圖卡資料夾裡依檔名排序的第 N 張。
// 產生：src/content/posts/<slug>/index.md、01.webp…、public/og/<slug>.jpg。
// 任何一項不合格就整篇不寫入。之後跑 npm run build 檢查，再 commit、push。
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const NAVY = '#152831';
const argv = process.argv.slice(2);
const src = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'));
const opt = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const outDir = opt('out') || 'src/content/posts';
const ogDir = opt('og') || 'public/og';
const mapFile = opt('map') || 'scripts/blogger-map.json';
const errs = [];
const warns = [];

if (!src || !fs.existsSync(src)) {
  console.error('找不到來源檔。用法：node scripts/publish.mjs <內容包或文章.md> --slug … --topic … --desc …');
  process.exit(1);
}

// 1. 取出 Blog 段：內容包取「### Blog」到下一個內容包段落（### Threads／IG／FB…，或 ## 大節）；
//    Blog 裡「## 常見問題」底下的 ### 問題不算段落結尾。一般文章去掉前置資料
let text = fs.readFileSync(src, 'utf8').replace(/\r/g, '');
const blog = text.match(/^### Blog\n([\s\S]*?)(?=^### (?:Threads|IG|FB|Instagram|Facebook|設計紀錄|逐張文字|要重繪的圖|已依審稿修改|版型總覽|換算對照)|^## [一二三四五六七八九十]+、|(?![\s\S]))/m);
if (blog) text = blog[1];
else text = text.replace(/^---\n[\s\S]*?\n---\n/, '');
text = text.trim();

// 2. 標題：第一行的 # 或 ## 大標
const t = text.match(/^#{1,2} (.+)\n/);
if (!t) errs.push('Blog 段第一行要是文章標題（# 或 ## 開頭）');
const title = t ? t[1].trim() : '';
text = t ? text.slice(t[0].length).trim() : text;

// 3. 簽名檔拿掉：網站文末已有作者框與診所資料
text = text.split('\n').filter((l) => !/^木子澄安診所｜|^林彥廷醫師[　 ]+消化內科/.test(l.trim())).join('\n')
  .replace(/\n{3,}/g, '\n\n').trim();

// 4. 前置資料檢查
const slug = opt('slug') || '';
if (!/^[a-z0-9]+(-[a-z0-9]+){0,5}$/.test(slug)) errs.push(`永久連結「${slug}」要是 1 至 6 個小寫英文單字，用連字號連接，例如 cold-snare-polypectomy`);
if (slug && fs.existsSync(path.join(outDir, slug))) errs.push(`文章 ${slug} 已存在；要改舊文請直接改它的 index.md`);
const topics = [...fs.readFileSync('src/site.ts', 'utf8').matchAll(/\{ id: '([a-z-]+)'/g)].map((m) => m[1]);
const topic = opt('topic') || '';
if (!topics.includes(topic)) errs.push(`主題代碼「${topic}」不存在，可用：${topics.join('、')}`);
const desc = (opt('desc') || '').trim();
if (!desc) errs.push('缺搜尋說明 --desc');
else if ([...desc].length > 80) errs.push(`搜尋說明 ${[...desc].length} 字，上限 80 字`);
else if ([...desc].length > 50) warns.push(`搜尋說明 ${[...desc].length} 字，Google 搜尋結果通常只顯示約 50 字`);
const date = opt('date') || new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errs.push(`日期「${date}」格式要是 YYYY-MM-DD`);
const tags = (opt('tags') || '').split(/[,，、]/).map((s) => s.trim()).filter(Boolean);
for (const k of ['blogger', 'threads']) {
  const v = opt(k);
  if (v && !/^https:\/\/\S+$/.test(v)) errs.push(`--${k} 要是 https 網址`);
}
// Blogger 網址要補進舊網址對新網址的對照表（migrate.test.mjs 核對兩邊一致）
const map = opt('blogger') ? JSON.parse(fs.readFileSync(mapFile, 'utf8')) : [];
const had = map.find((m) => m.url === opt('blogger'));
if (had) errs.push(`Blogger 網址已在對照表 ${mapFile}，對到 ${had.slug}`);

// 5. 圖卡：【圖卡 N：說明】換成圖片
const imgDir = opt('images');
const files = imgDir ? fs.readdirSync(imgDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort() : [];
if (imgDir && !files.length) errs.push(`圖卡資料夾 ${imgDir} 裡沒有 jpg、png 或 webp`);
const used = [];
text = text.replace(/^【圖卡 ?(\d+)(?:[：:](.*?))?】$/gm, (all, n, alt) => {
  n = Number(n);
  if (!alt?.trim()) errs.push(`【圖卡 ${n}】沒寫圖片說明，格式：【圖卡 ${n}：圖卡：主標，重點數字】`);
  if (n < 1 || n > files.length) errs.push(`【圖卡 ${n}】找不到對應圖片（圖卡資料夾有 ${files.length} 張）`);
  used.push({ n, alt: (alt || '').trim() });
  return `![${(alt || '').trim()}](./${String(n).padStart(2, '0')}.webp)`;
});
if (files.length && !used.length) warns.push('有給圖卡資料夾，但內文沒有【圖卡 N：說明】標記，文章不會有圖');

// 6. 待補字樣
const left = text.match(/〔[^〕]*〕|【[^】]*】|待補|TODO/);
if (left) errs.push(`內文還有待補字樣：${left[0]}`);
if (!text) errs.push('內文是空的');

if (errs.length) {
  console.error('沒有發布，請先修正：\n' + errs.map((e) => `- ${e}`).join('\n'));
  process.exit(1);
}

// 7. 寫入
const dir = path.join(outDir, slug);
fs.mkdirSync(dir, { recursive: true });
fs.mkdirSync(ogDir, { recursive: true });
const nums = [...new Set(used.map((u) => u.n))];
for (const n of nums) {
  await sharp(path.join(imgDir, files[n - 1])).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 })
    .toFile(path.join(dir, `${String(n).padStart(2, '0')}.webp`));
}
const first = used[0];
if (first) {
  // 圖卡多為直式，置中放在深色底上，不裁切文字
  const inner = await sharp(path.join(imgDir, files[first.n - 1])).resize({ width: 1200, height: 630, fit: 'contain', background: NAVY }).toBuffer();
  await sharp(inner).jpeg({ quality: 82 }).toFile(path.join(ogDir, `${slug}.jpg`));
}
const fm = [
  '---',
  `title: ${JSON.stringify(title)}`,
  `description: ${JSON.stringify(desc)}`,
  `date: ${date}`,
  `topic: ${topic}`,
  `tags: ${JSON.stringify(tags)}`,
  ...(first ? [`cover: ./${String(first.n).padStart(2, '0')}.webp`, `coverAlt: ${JSON.stringify(first.alt)}`] : []),
  ...(opt('blogger') ? [`blogger: ${opt('blogger')}`] : []),
  ...(opt('threads') ? [`threads: ${opt('threads')}`] : []),
  '---',
  '',
].join('\n');
fs.writeFileSync(path.join(dir, 'index.md'), fm + text + '\n');
if (opt('blogger')) {
  map.push({ url: opt('blogger'), slug, topic });
  fs.writeFileSync(mapFile, `[\n${map.map((m) => `  ${JSON.stringify(m)}`).join(',\n')}\n]\n`);
}

for (const w of warns) console.log(`提醒：${w}`);
console.log(`已產生 ${dir}（${nums.length} 張圖${first ? '、分享圖' : '，沒有分享圖，會用網站預設圖'}）。下一步：npm run build`);
