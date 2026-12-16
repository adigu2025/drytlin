// 發布程式的測試：node scripts/publish.test.mjs
// 每個案例在暫存資料夾跑一次 publish.mjs，確認該擋的擋下、該過的產生正確檔案。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
sharp.cache(false); // Windows 上 sharp 會鎖住檔案，暫存資料夾刪不掉

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-'));
const imgDir = path.join(tmp, 'img');
fs.mkdirSync(imgDir);
for (const n of [1, 2]) {
  await sharp({ create: { width: 1080, height: 1350, channels: 3, background: '#3E6A7C' } }).jpeg().toFile(path.join(imgDir, `卡_0${n}.jpg`));
}

const pack = (body) => `---\n狀態: 草稿\n---\n# 內容包標題\n\n## 四、一稿四投\n\n### Blog\n\n${body}\n\n### Threads\n\nThreads 版不應出現\n`;
const good = `## 冷圈套和夾子差在哪裡\n\n第一段開頭。\n\n【圖卡 1：圖卡：冷圈套示意圖】\n\n## 怎麼選\n\n內文。\n\n【圖卡 2：圖卡：指引建議整理】\n\n## 醫師的話\n\n歡迎來門診。\n\n木子澄安診所｜高雄市仁武區仁孝路 282 號｜07-3739496\n林彥廷醫師　消化內科`;

const mapFile = path.join(tmp, 'blogger-map.json');
fs.writeFileSync(mapFile, '[\n  {"url":"https://yantinglinmd.blogspot.com/2026/08/old.html","slug":"old-post","topic":"gastroscopy"}\n]\n');
const run = (src, args) => {
  const f = path.join(tmp, `src-${Math.random().toString(36).slice(2)}.md`);
  fs.writeFileSync(f, src);
  try {
    const out = execFileSync('node', ['scripts/publish.mjs', f, '--out', path.join(tmp, 'posts'), '--og', path.join(tmp, 'og'), '--map', mapFile, ...args], { encoding: 'utf8', stdio: 'pipe' });
    return { ok: true, out };
  } catch (e) {
    return { ok: false, out: String(e.stderr) + String(e.stdout) };
  }
};
const base = ['--topic', 'colonoscopy', '--desc', '小瘜肉多半用冷圈套切除，夾子只留給很小又難套的。', '--images', imgDir, '--date', '2026-12-15'];

let fail = 0;
const check = (name, cond, out) => {
  console.log(`${cond ? '✓' : '✗'} ${name}`);
  if (!cond) { fail += 1; console.log(out); }
};

let r = run(pack(good), ['--slug', 'Cold_Snare', ...base]);
check('永久連結不是小寫英文加連字號就擋下', !r.ok && r.out.includes('永久連結'), r.out);

r = run(pack(good), ['--slug', 'cold-snare', ...base.map((x) => (x === 'colonoscopy' ? 'colon' : x))]);
check('主題代碼不存在就擋下', !r.ok && r.out.includes('主題'), r.out);

r = run(pack(good), ['--slug', 'cold-snare', '--topic', 'colonoscopy', '--desc', '一'.repeat(81), '--images', imgDir]);
check('搜尋說明超過 80 字就擋下', !r.ok && r.out.includes('搜尋說明'), r.out);

r = run(pack(good.replace('【圖卡 1：圖卡：冷圈套示意圖】', '【圖卡 1】')), ['--slug', 'cold-snare', ...base]);
check('圖卡標記沒寫圖片說明就擋下', !r.ok && r.out.includes('圖片說明'), r.out);

r = run(pack(good.replace('【圖卡 2：圖卡：指引建議整理】', '【圖卡 3：圖卡：第三張】')), ['--slug', 'cold-snare', ...base]);
check('圖卡編號超過圖片張數就擋下', !r.ok && r.out.includes('圖卡 3'), r.out);

r = run(pack(good + '\n\n〔Threads 連結〕'), ['--slug', 'cold-snare', ...base]);
check('還有待補字樣就擋下', !r.ok && r.out.includes('待補'), r.out);

r = run(pack(good), ['--slug', 'cold-snare', ...base]);
const md = r.ok ? fs.readFileSync(path.join(tmp, 'posts/cold-snare/index.md'), 'utf8') : '';
check('正確的內容包可以發布', r.ok, r.out);
check('標題取 Blog 第一個大標', md.includes('title: "冷圈套和夾子差在哪裡"'), md);
check('只取 Blog 段，不含 Threads 版', md && !md.includes('Threads 版不應出現'), md);
check('簽名檔拿掉（網站有作者框）', md && !md.includes('仁孝路') && md.includes('歡迎來門診'), md);
check('圖卡標記換成圖片', md.includes('![圖卡：冷圈套示意圖](./01.webp)') && md.includes('![圖卡：指引建議整理](./02.webp)'), md);
check('封面與封面說明是第一張', md.includes('cover: ./01.webp') && md.includes('coverAlt: "圖卡：冷圈套示意圖"'), md);
const meta = r.ok ? await sharp(path.join(tmp, 'posts/cold-snare/01.webp')).metadata() : {};
check('圖片轉成 WebP', meta.format === 'webp', JSON.stringify(meta));
const og = r.ok ? await sharp(path.join(tmp, 'og/cold-snare.jpg')).metadata() : {};
check('分享圖 1200×630', og.width === 1200 && og.height === 630, JSON.stringify(og));

r = run(pack(good + '\n\n## 常見問題\n\n### 冷切比較安全嗎？\n\n常見問題的答案。\n\n## 參考文獻\n\n1. 文獻一。'), ['--slug', 'faq-article', ...base]);
const md3 = r.ok ? fs.readFileSync(path.join(tmp, 'posts/faq-article/index.md'), 'utf8') : '';
check('Blog 段裡的 ### 常見問題不會截斷文章', md3.includes('### 冷切比較安全嗎？') && md3.includes('文獻一') && !md3.includes('Threads 版不應出現'), r.out + md3);

r = run(pack(good), ['--slug', 'cold-snare', ...base]);
check('同名文章已存在就擋下，避免蓋掉', !r.ok && r.out.includes('已存在'), r.out);

r = run(good.replace(/^## /, '# '), ['--slug', 'plain-article', ...base]);
const md2 = r.ok ? fs.readFileSync(path.join(tmp, 'posts/plain-article/index.md'), 'utf8') : '';
check('一般衛教文章（# 標題）也能發布', r.ok && md2.includes('title: "冷圈套和夾子差在哪裡"'), r.out + md2);

// 帶 --blogger 發布時要補進 blogger-map.json（舊網址對新網址的唯一對照，migrate.test 會核對）
const BURL = 'https://yantinglinmd.blogspot.com/2026/12/new-post.html';
r = run(pack(good), ['--slug', 'with-blogger', ...base, '--blogger', BURL]);
const map = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
check('帶 --blogger 就補進對照表，舊的不動', r.ok && map.length === 2 && map[0].slug === 'old-post'
  && map[1].url === BURL && map[1].slug === 'with-blogger' && map[1].topic === 'colonoscopy', r.out + JSON.stringify(map));
check('對照表維持一行一篇的格式', fs.readFileSync(mapFile, 'utf8').split('\n').filter((l) => l.startsWith('  {')).length === 2, fs.readFileSync(mapFile, 'utf8'));
r = run(pack(good), ['--slug', 'with-blogger-2', ...base, '--blogger', BURL]);
check('Blogger 網址已在對照表上就擋下，避免一篇對到兩個網址', !r.ok && r.out.includes('對照表'), r.out);

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* 刪不掉就留給系統清 */ }
console.log(fail ? `${fail} 項沒過` : '全部通過');
process.exit(fail ? 1 : 0);
