// 文章表格：去掉空白後 6 個字以內的格子（年限、類別、表頭）加 data-short，CSS 讓它不換行，欄寬讓給它
// 做法同 Blogger 佈景的表格欄寬修正（主 repo 社群文案/Blogger佈景_2026-12-15表格欄寬.js），改成建置時處理
export function tableCellsPlugin() {
  return () => ({
    name: 'drytlin-table-cells',
    element: {
      filter: ['td', 'th'],
      visit(node, ctx) {
        if (ctx.textContent(node).replace(/\s/g, '').length <= 6) ctx.setProperty(node, 'dataShort', '');
      },
    },
  });
}
