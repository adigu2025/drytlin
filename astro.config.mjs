// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 試運行在 GitHub Pages 子路徑；上線改成 site: 'https://drytlin.com'、拿掉 base，並把 src/site.ts 的 NOINDEX 改 false
export default defineConfig({
  site: 'https://adigu2025.github.io',
  base: '/drytlin',
  trailingSlash: 'always',
  integrations: [sitemap()],
});
