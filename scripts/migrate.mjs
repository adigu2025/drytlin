// Blogger 舊文搬家：從公開 feed 讀全文，轉成 Markdown，圖片抓原圖轉 WebP，另產生 1200×630 分享圖。
// 用法：
//   node scripts/migrate.mjs --plan [篇數]   列出還沒搬的文章、建議主題、醫療法字眼，不寫檔
//   node scripts/migrate.mjs                 搬 blogger-map.json 上還沒有資料夾的文章，再更新站內互連
//   加 --feed <feed.json> 改用存好的 feed，不連網抓
// 對照表 scripts/blogger-map.json：[{ url: Blogger 網址, slug: 新網址, topic?, title?, description? }]
//   這是舊網址對新網址的唯一對照；Blogger 正式改成摘要加連結時照這張表。
//   新網址命名：主題詞加區辨詞（colonoscopy-prep、colonoscopy-prep-diet），不用 -2 這種流水號。
// 一篇有任何問題就整篇不寫入。之後跑 node scripts/migrate.test.mjs 與 npm run build。
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BLOG = 'https://yantinglinmd.blogspot.com';
const NAVY = '#152831';
const MAP_FILE = 'scripts/blogger-map.json';
const POSTS = 'src/content/posts';

// ---------- HTML 解析（Blogger 內文夠單純，不另裝套件） ----------
const VOID = new Set(['br', 'img', 'hr', 'input', 'meta', 'link', 'wbr']);
export const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');

function parse(html) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+|<)/g;
  let m;
  while ((m = re.exec(html))) {
    const top = stack[stack.length - 1];
    if (m[4] !== undefined) { top.children.push({ text: m[4] }); continue; }
    if (!m[2]) continue; // 註解
    const tag = m[2].toLowerCase();
    if (m[1]) { // 結束標籤：找到同名的才關，找不到就忽略
      const i = stack.map((n) => n.tag).lastIndexOf(tag);
      if (i > 0) stack.length = i;
      continue;
    }
    const attrs = {};
    for (const a of m[3].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? '');
    }
    const node = { tag, attrs, children: [] };
    top.children.push(node);
    if (!VOID.has(tag) && !/\/\s*$/.test(m[3])) stack.push(node);
  }
  return root;
}

// ---------- 轉 Markdown ----------
const BLOCK = new Set(['p', 'div', 'section', 'article', 'blockquote', 'figure', 'figcaption', 'center', 'header', 'footer']);
const HEAD = /^h([1-6])$/;
const esc = (s) => s.replace(/<(?=[a-zA-Z/!])/g, '&lt;');
const bigImage = (src) => src.replace(/\/(s|w|h)\d+[^/]*\//, '/s0/');

function inline(node, opts = {}) {
  let s = '';
  for (const c of node.children) {
    if (c.text !== undefined) { s += esc(decode(c.text)); continue; }
    if (c.tag === 'br') s += opts.br ?? ' ';
    else if (c.tag === 'img') continue;
    else if (c.tag === 'strong' || c.tag === 'b') { const x = inline(c, opts).trim(); if (x) s += `**${x}**`; }
    else if (c.tag === 'a' && c.attrs.href && !hasImg(c)) { const x = inline(c, opts).trim(); s += x ? `[${x}](${c.attrs.href})` : ''; }
    else if (c.tag === 'ul' || c.tag === 'ol') continue;
    else s += inline(c, opts);
  }
  return s.replace(/[ \t\n\r]+/g, ' ');
}
const hasImg = (n) => n.tag === 'img' || (n.children || []).some(hasImg);

function list(node, depth = 0) {
  const lines = [];
  let i = 0;
  for (const li of node.children.filter((c) => c.tag === 'li')) {
    i += 1;
    const mark = node.tag === 'ol' ? `${i}.` : '-';
    lines.push(`${'  '.repeat(depth)}${mark} ${inline(li).trim()}`);
    for (const sub of li.children.filter((c) => c.tag === 'ul' || c.tag === 'ol')) lines.push(list(sub, depth + 1));
  }
  return lines.join('\n');
}

function table(node) {
  const rows = [];
  const walk = (n) => {
    for (const c of n.children || []) {
      if (c.tag === 'tr') rows.push(c.children.filter((x) => x.tag === 'td' || x.tag === 'th').map((x) => inline(x).trim().replace(/\|/g, '\\|')));
      else if (c.tag) walk(c);
    }
  };
  walk(node);
  if (!rows.length) return '';
  const w = Math.max(...rows.map((r) => r.length));
  const line = (r) => `| ${[...r, ...Array(w - r.length).fill('')].join(' | ')} |`;
  return [line(rows[0]), line(Array(w).fill('---')), ...rows.slice(1).map(line)].join('\n');
}

// 回傳 { blocks, images, updated }。圖片在 blocks 裡先寫成 IMG1、IMG2，下載後再換成檔名。
export function toMarkdown(html) {
  const blocks = [];
  const images = [];
  const heads = [];
  let buf = '';
  const flush = () => { const s = buf.replace(/\s+/g, ' ').trim(); if (s) blocks.push(s); buf = ''; };
  const walk = (node) => {
    for (const c of node.children) {
      if (c.text !== undefined) { buf += esc(decode(c.text)); continue; }
      const h = c.tag.match(HEAD);
      if (c.tag === 'br') flush();
      else if (c.tag === 'img') {
        flush();
        if (!c.attrs.src) continue;
        images.push({ src: bigImage(c.attrs.src), alt: (c.attrs.alt || '').trim() });
        blocks.push(`![${images.at(-1).alt}](IMG${images.length})`);
      } else if (h) {
        flush();
        const x = inline(c, { br: '' }).trim();
        if (x) { heads.push(+h[1]); blocks.push({ level: +h[1], text: x }); }
      } else if (c.tag === 'ul' || c.tag === 'ol') { flush(); const x = list(c); if (x) blocks.push(x); }
      else if (c.tag === 'table') { flush(); const x = table(c); if (x) blocks.push(x); }
      else if (c.tag === 'strong' || c.tag === 'b' || (c.tag === 'a' && c.attrs.href && !hasImg(c))) buf += inline({ children: [c] });
      else if (BLOCK.has(c.tag)) { flush(); walk(c); flush(); }
      else if (c.tag === 'script' || c.tag === 'style') continue;
      else walk(c);
    }
  };
  walk(parse(html.replace(/\r/g, '')));
  flush();

  // 標題層級：用到的層級由大到小對應 ## ### ####
  const levels = [...new Set(heads)].sort();
  let out = blocks.map((b) => (typeof b === 'string' ? b : `${'#'.repeat(levels.indexOf(b.level) + 2)} ${b.text}`));

  // 最後更新日期移到前置資料；網站文末已有作者框，簽名檔拿掉
  let updated;
  out = out.filter((b) => {
    const m = b.match(/^最後更新：\s*(\d{4}) 年 (\d{1,2}) 月 (\d{1,2}) 日$/);
    if (m) { updated = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; return false; }
    return !/^木子澄安診所｜|^林彥廷醫師[　 ]+消化內科/.test(b);
  });
  return { blocks: out, images, updated };
}

// ---------- 主題、對照表、字眼、互連 ----------
const has = (tags, ...xs) => xs.some((x) => tags.includes(x));
export function pickTopic(tags) {
  if (has(tags, '肥胖', '減重')) return 'obesity';
  if (has(tags, '胃食道逆流', '消化性潰瘍', '痔瘡', '肛門')) return 'gi-symptoms';
  if (has(tags, '肝', '脂肪肝', '膽', '酒精')) return 'liver';
  if (has(tags, '大腸', '瘜肉')) return has(tags, '內視鏡檢查', '瘜肉', '癌症篩檢') ? 'colonoscopy' : 'gi-symptoms';
  if (has(tags, '胃', '食道', '幽門桿菌')) return has(tags, '內視鏡檢查', '幽門桿菌', '癌症篩檢') ? 'gastroscopy' : 'gi-symptoms';
  if (has(tags, '內視鏡檢查')) return 'gastroscopy';
  if (has(tags, '超音波')) return 'liver';
  return 'beyond';
}

// 標籤合併（YT 2026-12-16）：「肥胖」併入「減重」、「一般」沒有分類作用不留。主題要在合併前用原標籤判斷
const TAG_MERGE = { 肥胖: '減重' };
const TAG_DROP = new Set(['一般']);
export const normTags = (tags) => [...new Set(tags.filter((x) => !TAG_DROP.has(x)).map((x) => TAG_MERGE[x] || x))];

export function checkMap(map) {
  const errs = [];
  const seen = { url: new Map(), slug: new Map() };
  for (const m of map) {
    if (!/^https:\/\/yantinglinmd\.blogspot\.com\/\d{4}\/\d{2}\/[\w-]+\.html$/.test(m.url || '')) errs.push(`舊網址格式不對：${m.url}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+){0,5}$/.test(m.slug || '')) errs.push(`新網址「${m.slug}」要是 1 至 6 個小寫英文單字，用連字號連接`);
    else if (/-\d{1,2}$/.test(m.slug)) errs.push(`新網址「${m.slug}」不要用流水號結尾，改加區辨詞，例如 colonoscopy-prep-diet`);
    for (const k of ['url', 'slug']) {
      if (seen[k].has(m[k])) errs.push(`${k === 'url' ? '舊網址' : '新網址'}重複：${m[k]}`);
      seen[k].set(m[k], true);
    }
  }
  return errs;
}

const LAW_WORDS = ['保證', '根治', '痊癒', '治癒', '百分之百', '100%', '無副作用', '沒有副作用', '零風險', '最先進', '最權威', '名醫', '首創', '唯一', '優惠', '折扣', '特價', '免費', '限時', '感謝狀', '感謝函', '術前術後', '前後對比', '見證', '立即見效', '一次見效'];
export function lawScan(text) {
  const hits = [];
  for (const word of LAW_WORDS) {
    let i = -1;
    while ((i = text.indexOf(word, i + 1)) >= 0) hits.push({ word, at: i, context: text.slice(Math.max(0, i - 15), i + word.length + 15).replace(/\s+/g, ' ') });
  }
  return hits.sort((a, b) => a.at - b.at);
}

export function relink(md, map) {
  return md.replace(/\]\((https?:\/\/yantinglinmd\.blogspot\.com\/[^)\s#?]+)([^)]*)\)/g, (all, u, rest) => {
    const m = map.find((x) => x.url === u.replace(/^http:/, 'https:'));
    return m ? `](../${m.slug}/${rest.startsWith('#') ? rest : ''})` : all;
  });
}

// 第一段文字裡，80 字以內的完整句子
export function autoDesc(blocks) {
  const p = blocks.find((b) => !/^(#|!\[|- |\d+\. |\|)/.test(b));
  if (!p) return '';
  const plain = p.replace(/\*\*/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  let best = '';
  for (const m of plain.matchAll(/[。？！][」』）]*/g)) {
    const s = plain.slice(0, m.index + m[0].length);
    if ([...s].length > 80) break;
    const open = (s.match(/[「『（]/g) || []).length;
    const close = (s.match(/[」』）]/g) || []).length;
    if (open === close) best = s; // 引號、括號還沒收尾的不算完整句子
  }
  return best;
}

// ---------- 執行 ----------
async function loadFeed(file) {
  if (file) return JSON.parse(fs.readFileSync(file, 'utf8')).feed.entry;
  const all = [];
  for (let start = 1; ; start += 150) {
    const res = await fetch(`${BLOG}/feeds/posts/default?alt=json&max-results=150&start-index=${start}`);
    if (!res.ok) throw new Error(`feed 讀取失敗 ${res.status}`);
    const e = (await res.json()).feed.entry || [];
    all.push(...e);
    if (e.length < 150) return all;
  }
}
const urlOf = (e) => e.link.find((l) => l.rel === 'alternate').href;
const tagsOf = (e) => (e.category || []).map((x) => x.term);
const plainOf = (blocks) => blocks.filter((b) => !b.startsWith('![')).join('\n');

async function main() {
  const argv = process.argv.slice(2);
  const opt = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
  const map = JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'));
  const mapErrs = checkMap(map);
  if (mapErrs.length) { console.error(mapErrs.join('\n')); process.exit(1); }
  const feed = await loadFeed(opt('feed'));

  if (argv.includes('--plan')) {
    const n = Number(argv[argv.indexOf('--plan') + 1]) || 30;
    const todo = feed.filter((e) => !map.some((m) => m.url === urlOf(e)));
    console.log(`feed 共 ${feed.length} 篇，對照表 ${map.length} 篇，還沒搬 ${todo.length} 篇。前 ${Math.min(n, todo.length)} 篇：`);
    for (const e of todo.slice(0, n)) {
      const r = toMarkdown(e.content.$t);
      const hits = lawScan(plainOf(r.blocks));
      console.log(`${e.published.$t.slice(0, 10)}  ${urlOf(e).replace(BLOG, '')}  ${e.title.$t.trim()}`);
      console.log(`    標籤：${tagsOf(e).join('、')}  建議主題：${pickTopic(tagsOf(e))}  圖 ${r.images.length} 張  說明：${autoDesc(r.blocks) || '（要手寫）'}`);
      for (const h of hits) console.log(`    醫療法字眼「${h.word}」：…${h.context}…`);
    }
    return;
  }

  const sharp = (await import('sharp')).default;
  const existing = new Set(fs.readdirSync(POSTS));
  let done = 0;
  const report = [];
  for (const m of map.filter((x) => !existing.has(x.slug))) {
    const e = feed.find((x) => urlOf(x) === m.url);
    if (!e) { console.error(`✗ ${m.slug}：feed 找不到 ${m.url}`); process.exitCode = 1; continue; }
    const r = toMarkdown(e.content.$t);
    const errs = [];
    const title = (m.title || e.title.$t).trim();
    const topic = m.topic || pickTopic(tagsOf(e));
    const description = (m.description || autoDesc(r.blocks)).trim();
    if (!description) errs.push('第一段找不到 80 字以內的完整句子，請在對照表補 description');
    else if ([...description].length > 80) errs.push(`搜尋說明 ${[...description].length} 字，上限 80 字`);
    if (!r.blocks.length) errs.push('內文是空的');

    // 圖片先全部下載到記憶體，全部成功才寫檔
    const bufs = [];
    for (const img of r.images) {
      try {
        const res = await fetch(img.src);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        bufs.push(Buffer.from(await res.arrayBuffer()));
      } catch (err) { errs.push(`圖片下載失敗（${err.message}）：${img.src}`); }
    }
    if (errs.length) { console.error(`✗ ${m.slug}：\n  ${errs.join('\n  ')}`); process.exitCode = 1; continue; }

    const dir = path.join(POSTS, m.slug);
    fs.mkdirSync(dir, { recursive: true });
    const names = [];
    for (const [i, buf] of bufs.entries()) {
      const name = `${String(i + 1).padStart(2, '0')}.webp`;
      await sharp(buf).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(dir, name));
      names.push(name);
    }
    if (bufs.length) {
      // 圖卡多為直式，置中放在深色底上，不裁切文字
      const inner = await sharp(bufs[0]).resize({ width: 1200, height: 630, fit: 'contain', background: NAVY }).toBuffer();
      await sharp(inner).jpeg({ quality: 82 }).toFile(path.join('public/og', `${m.slug}.jpg`));
    }
    const body = r.blocks.map((b) => b.replace(/\]\(IMG(\d+)\)$/, (_, n) => `](./${names[n - 1]})`));
    const fm = [
      '---',
      `title: ${JSON.stringify(title)}`,
      `description: ${JSON.stringify(description)}`,
      `date: ${e.published.$t.slice(0, 10)}`,
      `updated: ${r.updated || e.updated.$t.slice(0, 10)}`,
      `topic: ${topic}`,
      `tags: ${JSON.stringify(m.tags || normTags(tagsOf(e)))}`,
      ...(bufs.length ? [`cover: ./${names[0]}`, `coverAlt: ${JSON.stringify(r.images[0].alt || title)}`] : []),
      `blogger: ${m.url}`,
      '---',
      '',
    ].join('\n');
    fs.writeFileSync(path.join(dir, 'index.md'), fm + body.join('\n\n') + '\n');
    done += 1;
    console.log(`✓ ${m.slug}：${body.length} 段、${names.length} 張圖、主題 ${topic}`);
    for (const h of lawScan(plainOf(r.blocks))) report.push(`${m.slug}「${h.word}」：…${h.context}…`);
  }

  // 站內互連：所有文章裡指向已搬舊文的連結，改成新網址
  let relinked = 0;
  for (const slug of fs.readdirSync(POSTS)) {
    const f = path.join(POSTS, slug, 'index.md');
    const md = fs.readFileSync(f, 'utf8');
    // 只改 Markdown 連結與標籤合併，前置資料的 blogger: 欄位不受影響
    const next = relink(md, map).replace(/^tags: (.+)$/m, (_, j) => `tags: ${JSON.stringify(normTags(JSON.parse(j)))}`);
    if (next !== md) { fs.writeFileSync(f, next); relinked += 1; }
  }
  console.log(`搬了 ${done} 篇；${relinked} 篇的站內連結或標籤有更新。`);
  if (report.length) console.log(`\n醫療法字眼（只列出，沒有改）：\n${report.join('\n')}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
