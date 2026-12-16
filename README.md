# drytlin：林彥廷醫師的腸胃肝膽衛教網站

Astro 靜態網站。push 到 `main`，GitHub Actions 會自動建置並發布到 <https://adigu2025.github.io/drytlin/>。

目前是試運行版：全站 noindex，搜尋引擎不收錄。上線步驟寫在 `astro.config.mjs` 開頭與主 repo 的阿福卡片。

## 發一篇新文章

YT 說「發布到網站」時，Claude 照這四步做（個人網站是主平台，Blogger 只做分流）：

1. 在內容包的 Blog 段（或衛教文章）要放圖的地方，各寫一段 `【圖卡 N：圖片說明】`。N 是圖卡匯出資料夾裡依檔名排序的第 N 張；說明格式「圖卡：主標，重點數字」，從內容包「逐張文字」寫。
2. 執行發布程式（在 drytlin 資料夾）：

```
node scripts/publish.mjs "../社群文案/內容包/<檔名>.md" --slug <英文網址> --topic <主題代碼> --desc "<搜尋說明>" --images "../社群文案圖卡匯出/<內容包檔名>" --tags 標籤1,標籤2
```

   程式會取 Blog 段、第一個大標當標題、拿掉簽名檔（網站有作者框）、圖片轉 WebP、第一張做封面與 1200×630 分享圖。永久連結、主題代碼、搜尋說明、圖片說明、待補字樣有任何一項不合格，整篇不寫入。同名文章已存在也會擋下，改舊文直接改它的 `index.md`。
3. `npm run build` 沒有錯誤，用預覽看過文章頁。
4. commit、push，約 2 分鐘上線。Blogger 版發布後把網址補進前置資料 `blogger:`，Threads 發出後補 `threads:`。

### 從 Blogger 發布版來（上線前，`/上架` 第 2 段用）

網站文字以 YT 在 Blogger 上發布的版本為準（YT 2026-12-17），YT 可能在 Blogger 上改了順序或字句：

```
node scripts/from-blogger.mjs <Blogger 網址> --info
node scripts/from-blogger.mjs <Blogger 網址> --alts "../社群文案/內容包/<檔名>.md" > 暫存.md
node scripts/publish.mjs 暫存.md --slug … --topic … --desc … --tags … --images "../社群文案圖卡匯出/<內容包檔名>" --date <發布日> --blogger <Blogger 網址>
```

`--info` 給發布日。圖卡編號取自 Blogger 圖片檔名結尾的 -01、-02，圖片說明用 Blogger 的 alt，空的就從 `--alts` 檔的【圖卡 N：說明】補。帶 `--blogger` 時 publish.mjs 會順便補進 `scripts/blogger-map.json`。測試：`node scripts/from-blogger.test.mjs`。

改發布程式前先在 `scripts/publish.test.mjs` 加會失敗的案例，跑 `node scripts/publish.test.mjs`，最後一行要是「全部通過」。

### 手動新增（程式之外的做法）

1. 在 `src/content/posts/` 新增一個資料夾，名稱就是網址（英文小寫與連字號，例如 `fatty-liver-diet`）。
2. 資料夾裡放 `index.md` 和圖片（WebP，寬度 1600px 以內）。
3. `index.md` 開頭的前置資料：

```yaml
---
title: "文章標題"
description: "搜尋說明，45 字以內"
date: 2026-12-15
updated: 2026-12-15        # 選填，改過內容才寫
topic: liver               # gastroscopy、colonoscopy、liver、gi-symptoms、obesity、beyond
tags: ["肝", "脂肪肝"]
cover: ./01.webp           # 選填，列表縮圖
coverAlt: "圖片說明"
draft: false               # true 時不發布
---
```

4. 內文用 Markdown。標題用 `##`；有「## 常見問題」段落時，底下每個 `###` 問題會自動變成 FAQ 結構化資料。
5. 分享圖：`public/og/<資料夾名稱>.jpg`（1200×630）。沒有就用預設圖，記得在文章頁確認。

沒有 Claude 時：在 GitHub 網頁進到 `src/content/posts/`，按 Add file 新增或修改 `.md`，Commit 後約 2 分鐘網站更新。

## 指令

| 指令 | 做什麼 |
|---|---|
| `npm run dev` | 本機開發，http://localhost:4321/drytlin/ |
| `npm run build` | 建置到 `dist/`，含 Pagefind 搜尋索引 |
| `npm run preview` | 看建置結果（站內搜尋只有這裡和線上版能用） |
| `node scripts/migrate.mjs --plan` | 列出還沒搬的 Blogger 舊文、建議主題、醫療法字眼 |
| `node scripts/migrate.mjs` | 搬 `scripts/blogger-map.json` 上還沒搬的文章，並把站內舊連結改成新網址 |
| `node scripts/migrate.test.mjs` | 搬家程式測試，也核對對照表與文章一一對應 |
| `node scripts/make-default-og.mjs` | 重做預設分享圖 |

## 檔案位置

- 網站資料、醫師資料、主題、連結：`src/site.ts`
- 外框與共用樣式：`src/layouts/Base.astro`
- 文章：`src/content/posts/<網址>/index.md`
- Blogger 舊網址對新網址：`scripts/blogger-map.json`（唯一對照表；新網址用「主題詞加區辨詞」，不用流水號）
