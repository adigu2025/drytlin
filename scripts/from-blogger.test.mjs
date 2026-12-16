// Blogger 發布版轉網站文章的測試：node scripts/from-blogger.test.mjs
// 用已發布的「十二指腸瘜肉，冷切還是熱切？」（存成 fixtures/duodenal-polyp-feed.json），
// 轉出的 Markdown 交給 publish.mjs 之後，內文要和網站上那篇 index.md 一致。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL = 'https://yantinglinmd.blogspot.com/2026/12/duodenal-polyp-cold-hot-snare.html';
const FEED = 'scripts/fixtures/duodenal-polyp-feed.json';
const POST = 'src/content/posts/duodenal-polyp-cold-vs-hot/index.md';
// 這篇在 Blogger 上的圖片 alt 是空的（月排程才補），說明從 --alts 檔的【圖卡 N：說明】來
const ALTS = 'scripts/fixtures/duodenal-polyp-alts.md';

let fail = 0;
const check = (name, cond, out) => {
  console.log(`${cond ? '✓' : '✗'} ${name}`);
  if (!cond) { fail += 1; if (out !== undefined) console.log(out); }
};
const run = (args) => {
  try {
    const r = execFileSync('node', ['scripts/from-blogger.mjs', ...args], { encoding: 'utf8', stdio: 'pipe' });
    return { ok: true, out: r };
  } catch (e) {
    return { ok: false, out: String(e.stdout) + String(e.stderr) };
  }
};

let r = run([URL, '--feed', FEED]);
check('圖片沒有 alt、又沒給 --alts 就擋下', !r.ok && r.out.includes('--alts'), r.out);

r = run([URL, '--feed', FEED, '--alts', ALTS]);
check('讀得到已發布文章', r.ok, r.out);
const md = r.ok ? r.out.replace(/\r/g, '') : '';

check('第一行是文章標題', md.startsWith('# 十二指腸瘜肉，冷切還是熱切？\n'), md.slice(0, 80));
const marks = [...md.matchAll(/^【圖卡 (\d+)：(.+)】$/gm)];
check('6 張圖依序換成【圖卡 N：說明】', marks.map((m) => m[1]).join() === '1,2,3,4,5,6', marks.map((m) => m[0]).join('\n'));
check('沒有簽名檔', !/木子澄安診所｜|林彥廷醫師[　 ]+消化內科/.test(md), md.slice(-200));
check('沒有 Blogger 圖片網址', !/blogger\.googleusercontent|bp\.blogspot/.test(md));

// 圖卡標記換成 publish.mjs 會產生的圖片語法，再和網站版內文比對
const asSite = md.replace(/^# .+\n+/, '')
  .replace(/^【圖卡 (\d+)：(.+)】$/gm, (_, n, alt) => `![${alt}](./${n.padStart(2, '0')}.webp)`).trim();
const site = fs.readFileSync(POST, 'utf8').replace(/\r/g, '').replace(/^---\n[\s\S]*?\n---\n/, '').trim();
const a = asSite.split('\n');
const b = site.split('\n');
const i = a.findIndex((x, k) => x !== b[k]);
check('內文和網站版一致（含圖卡位置、常見問題、參考文獻）', asSite === site,
  i < 0 ? `長度不同：${a.length} 對 ${b.length} 行` : `第 ${i + 1} 行不同：\n  Blogger：${a[i]}\n  網站版：${b[i]}`);

// 圖卡編號照圖片檔名的 -01、-02，不照出現順序：YT 在 Blogger 調換圖片順序時，對到的仍是同一張 JPG
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'from-blogger-'));
const feed = JSON.parse(fs.readFileSync(FEED, 'utf8'));
feed.feed.entry[0].content.$t = feed.feed.entry[0].content.$t
  .replace(/cold-snare-02\.jpg/g, 'TMP').replace(/cold-snare-03\.jpg/g, 'cold-snare-02.jpg').replace(/TMP/g, 'cold-snare-03.jpg')
  .replace(/<img alt=""([^>]*cold-snare-05\.jpg)/, '<img alt="Blogger 上的說明"$1');
const feed2 = path.join(tmp, 'feed.json');
fs.writeFileSync(feed2, JSON.stringify(feed));
r = run([URL, '--feed', feed2, '--alts', ALTS]);
const order = [...r.out.matchAll(/^【圖卡 (\d+)：/gm)].map((m) => m[1]).join();
check('圖卡編號照檔名，不照出現順序', r.ok && order === '1,3,2,4,5,6', r.out);
check('Blogger 有 alt 就用 Blogger 的', r.ok && r.out.includes('【圖卡 5：Blogger 上的說明】'), r.out);
fs.rmSync(tmp, { recursive: true, force: true });

r = run([URL, '--feed', FEED, '--info']);
check('--info 印出發布日與標籤', r.ok && /發布日 2026-12-17/.test(r.out), r.out);

r = run(['https://yantinglinmd.blogspot.com/2026/12/no-such-post.html', '--feed', FEED]);
check('網址不在 feed 裡就擋下', !r.ok && r.out.includes('找不到'), r.out);

r = run(['https://example.com/x.html', '--feed', FEED]);
check('不是 yantinglinmd.blogspot.com 的網址就擋下', !r.ok && r.out.includes('Blogger'), r.out);

console.log(fail ? `\n${fail} 項沒過` : '\n全部通過');
process.exit(fail ? 1 : 0);
