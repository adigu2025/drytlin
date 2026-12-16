// 舊文搬家程式的測試。用法：node scripts/migrate.test.mjs
// 前半測轉換規則（不連網），後半核對 blogger-map.json 與 src/content/posts 是否一一對應。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { toMarkdown, pickTopic, checkMap, lawScan, relink, autoDesc, normTags } from './migrate.mjs';

let pass = 0;
const t = (name, fn) => {
  try { fn(); pass += 1; } catch (e) { console.error(`✗ ${name}\n  ${e.message}`); process.exitCode = 1; }
};

// ---- 轉換規則 ----
t('段落、標題、清單、粗體、連結', () => {
  const r = toMarkdown('<p>第一段 <b>重點</b></p>\n<h2>小標</h2><ul><li>甲</li><li>乙</li></ul><ol><li>一</li></ol><p><a href="https://x.org/a">連結</a></p>');
  assert.deepEqual(r.blocks, ['第一段 **重點**', '## 小標', '- 甲\n- 乙', '1. 一', '[連結](https://x.org/a)']);
});

t('div 寫法：每個 div 一段、空白 div 略過、只有 h4 時升成 ##', () => {
  const r = toMarkdown('<div class="separator">&nbsp;</div><div class="separator"><div>開場。</div><div>第二段。</div></div><h4 style="x">這個研究做了什麼？</h4><div>內容</div><div><br /></div><div>下一段</div>');
  assert.deepEqual(r.blocks, ['開場。', '第二段。', '## 這個研究做了什麼？', '內容', '下一段']);
});

t('標題層級依序對應 ## ###', () => {
  const r = toMarkdown('<h2>大</h2><h3 itemprop="name">中</h3><h4>小</h4>');
  assert.deepEqual(r.blocks, ['## 大', '### 中', '#### 小']);
});

t('圖片：抓 s0 原圖、保留替代文字、圖說另成一段', () => {
  const r = toMarkdown('<div class="separator"><a href="https://b.g/img/a/s1350/x.jpg"><img alt="圖卡：甲 &amp; 乙" src="https://b.g/img/a/w512-h640/x.jpg" width="512" /></a></div>\n<p>圖片來源：某處</p>');
  assert.deepEqual(r.images, [{ src: 'https://b.g/img/a/s0/x.jpg', alt: '圖卡：甲 & 乙' }]);
  assert.deepEqual(r.blocks, ['![圖卡：甲 & 乙](IMG1)', '圖片來源：某處']);
});

t('表格轉成 Markdown 表格', () => {
  const r = toMarkdown('<table>\n<tr><th>檢查</th><th>適合誰</th></tr>\n<tr><td>糞便 | 抗原</td><td>初次檢查</td></tr>\n</table>');
  assert.deepEqual(r.blocks, ['| 檢查 | 適合誰 |\n| --- | --- |\n| 糞便 \\| 抗原 | 初次檢查 |']);
});

t('最後更新移到前置資料、文末空白 br 不留', () => {
  const r = toMarkdown('<p>內文</p><p>最後更新：2026 年 1 月 5 日</p><br /><br />');
  assert.equal(r.updated, '2026-01-05');
  assert.deepEqual(r.blocks, ['內文']);
});

t('FAQ 微資料的 div 拆掉，問題變標題', () => {
  const r = toMarkdown('<div itemscope itemtype="https://schema.org/FAQPage"><h2>常見問題</h2><div itemscope itemprop="mainEntity"><h3 itemprop="name">要空腹嗎？</h3><div itemscope itemprop="acceptedAnswer"><div itemprop="text"><p>要。</p></div></div></div></div>');
  assert.deepEqual(r.blocks, ['## 常見問題', '### 要空腹嗎？', '要。']);
});

t('文字裡的 < 不被當成 HTML', () => {
  const r = toMarkdown('<p>BMI &lt;23、a&lt;b</p>');
  assert.deepEqual(r.blocks, ['BMI <23、a&lt;b']);
});

t('站內互連：搬過的舊網址改成新網址，沒搬的不動', () => {
  const map = [{ url: 'https://yantinglinmd.blogspot.com/2026/08/blog-post_28.html', slug: 'gastroscope-size' }];
  const md = '看[這篇](https://yantinglinmd.blogspot.com/2026/08/blog-post_28.html)和[那篇](https://yantinglinmd.blogspot.com/2025/01/blog-post.html)';
  assert.equal(relink(md, map), '看[這篇](../gastroscope-size/)和[那篇](https://yantinglinmd.blogspot.com/2025/01/blog-post.html)');
});

t('主題依標籤判斷', () => {
  assert.equal(pickTopic(['減重', '肝', '脂肪肝']), 'obesity');
  assert.equal(pickTopic(['心血管', '肝', '脂肪肝']), 'liver');
  assert.equal(pickTopic(['內視鏡檢查', '胃']), 'gastroscopy');
  assert.equal(pickTopic(['內視鏡檢查', '大腸', '論文導讀']), 'colonoscopy');
  assert.equal(pickTopic(['大腸', '論文導讀']), 'gi-symptoms');
  assert.equal(pickTopic(['胃食道逆流', '內視鏡檢查', '胃']), 'gi-symptoms');
  assert.equal(pickTopic(['心血管', '膽固醇']), 'beyond');
});

t('對照表：網址格式、重複網址、重複新網址都擋下', () => {
  const ok = { url: 'https://yantinglinmd.blogspot.com/2026/01/a.html', slug: 'colonoscopy-prep' };
  assert.deepEqual(checkMap([ok]), []);
  assert.equal(checkMap([{ ...ok, slug: 'Colonoscopy_prep' }]).length, 1);
  assert.equal(checkMap([{ ...ok, slug: 'colonoscopy-prep-2' }]).length, 1, '不用流水號，要寫區辨詞');
  assert.equal(checkMap([ok, { ...ok, slug: 'colonoscopy-diet' }]).length, 1);
  assert.equal(checkMap([ok, { ...ok, url: 'https://yantinglinmd.blogspot.com/2026/01/b.html' }]).length, 1);
  assert.equal(checkMap([{ ...ok, url: 'http://example.com/a' }]).length, 1);
});

t('醫療法字眼掃描', () => {
  const hits = lawScan('這個療法保證有效，現在優惠價。第一次做胃鏡的人');
  assert.deepEqual(hits.map((h) => h.word), ['保證', '優惠']);
});

t('自動搜尋說明：取第一段完整句子、80 字以內', () => {
  assert.equal(autoDesc(['## 標題', '![圖](IMG1)', '健檢報告寫脂肪肝。BMI 卻正常，該擔心嗎？後面還有很多字']), '健檢報告寫脂肪肝。BMI 卻正常，該擔心嗎？');
  assert.equal(autoDesc(['一'.repeat(90)]), '');
  assert.equal(autoDesc(['門診常聽到：「我又不胖，應該沒關係吧？」其實不然。']), '門診常聽到：「我又不胖，應該沒關係吧？」其實不然。', '引號要收尾');
  assert.equal(autoDesc(['門診常聽到：「我又不胖？」']), '門診常聽到：「我又不胖？」');
});

// ---- 對照表與文章一一對應 ----
const map = JSON.parse(fs.readFileSync('scripts/blogger-map.json', 'utf8'));
t('blogger-map.json 本身格式正確', () => assert.deepEqual(checkMap(map), []));
const posts = fs.readdirSync('src/content/posts').map((slug) => {
  const md = fs.readFileSync(path.join('src/content/posts', slug, 'index.md'), 'utf8');
  return { slug, blogger: md.match(/^blogger: (\S+)$/m)?.[1], tags: JSON.parse(md.match(/^tags: (.+)$/m)?.[1] || '[]'), updated: md.match(/^updated: (.+)$/m)?.[1] };
});
t('標籤合併：肥胖併入減重、刪掉「一般」、不重複（YT 2026-12-16）', () => {
  assert.deepEqual(normTags(['減重', '肥胖', '論文導讀']), ['減重', '論文導讀']);
  assert.deepEqual(normTags(['肥胖', '兒童']), ['減重', '兒童']);
  assert.deepEqual(normTags(['一般', '胃']), ['胃']);
});
t('已搬文章沒有合併前的舊標籤', () => {
  for (const p of posts) assert.deepEqual(p.tags, normTags(p.tags), `${p.slug} 的標籤還沒合併`);
});
t('每篇至少一個標籤；對照表指定 tags 的照用', () => {
  for (const p of posts) assert.ok(p.tags.length, `${p.slug} 沒有標籤（原本只有「一般」時，要在對照表寫 tags）`);
  for (const m of map.filter((x) => x.tags)) {
    const p = posts.find((x) => x.slug === m.slug);
    if (p) assert.deepEqual(p.tags, m.tags, `${m.slug} 沒有照對照表的 tags`);
  }
});
t('搬來的文章只顯示 Blogger 原始發布日，不寫 updated（YT 2026-12-16）', () => {
  for (const p of posts.filter((x) => x.blogger)) assert.equal(p.updated, undefined, `${p.slug} 還有 updated: ${p.updated}`);
});
t('對照表每一筆都有文章，舊網址一致', () => {
  for (const m of map) {
    const p = posts.find((x) => x.slug === m.slug);
    assert.ok(p, `對照表有 ${m.slug}，但 src/content/posts 沒有這篇`);
    assert.equal(p.blogger, m.url, `${m.slug} 的 blogger: 欄位和對照表不同`);
  }
});
t('帶 blogger: 的文章都在對照表上', () => {
  for (const p of posts.filter((x) => x.blogger)) {
    assert.ok(map.some((m) => m.slug === p.slug), `${p.slug} 有 blogger: 欄位，但不在 blogger-map.json`);
  }
});

console.log(process.exitCode ? `有測試失敗（通過 ${pass} 項）` : `全部通過（${pass} 項）`);
