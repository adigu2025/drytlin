# drytlin：林彥廷醫師的腸胃肝膽衛教網站

Astro 靜態網站。push 到 `main`，GitHub Actions 會自動建置並發布到 <https://adigu2025.github.io/drytlin/>。

目前是試運行版：全站 noindex，搜尋引擎不收錄。上線步驟寫在 `astro.config.mjs` 開頭與主 repo 的阿福卡片。

## 發一篇新文章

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
| `node scripts/import-blogger.mjs <feed.json> scripts/import-list.json` | 從 Blogger feed 搬文章 |
| `node scripts/make-default-og.mjs` | 重做預設分享圖 |

## 檔案位置

- 網站資料、醫師資料、主題、連結：`src/site.ts`
- 外框與共用樣式：`src/layouts/Base.astro`
- 文章：`src/content/posts/<網址>/index.md`
