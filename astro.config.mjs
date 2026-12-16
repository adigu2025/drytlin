// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { articlePlugin } from 'site-theme/rehype';
import { tableCellsPlugin } from './src/table-cells.mjs';
import { CLINIC, LINKS } from './src/site.ts';

// 試運行在 GitHub Pages 子路徑；上線改成 site: 'https://drytlin.com'、拿掉 base，並把 src/site.ts 的 NOINDEX 改 false
export default defineConfig({
  site: 'https://adigu2025.github.io',
  base: '/drytlin',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    // 表格短格子不換行；參考文獻不編號；文章第一節後插一行預約連結
    processor: satteri({
      hastPlugins: [tableCellsPlugin(), articlePlugin({ cta: { parts: ['想和我討論檢查或看診：', [CLINIC.booking, '線上預約'], '，或', [LINKS.line, '用診所 LINE 詢問'], '。'] } })],
    }),
  },
});
