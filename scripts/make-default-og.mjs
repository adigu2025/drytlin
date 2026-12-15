// 產生預設分享圖 public/og/default.jpg（1200×630）。文字或配色改了再跑一次
import sharp from 'sharp';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#152831"/>
<rect x="0" y="0" width="24" height="630" fill="#BC7F30"/>
<g font-family="Microsoft JhengHei, PingFang TC, Noto Sans TC, sans-serif" fill="#fff">
<text x="110" y="270" font-size="84" font-weight="700">林彥廷醫師</text>
<text x="110" y="360" font-size="46">腸胃肝膽衛教</text>
<text x="110" y="470" font-size="34" fill="#C9D8DE">消化內科｜胃鏡・大腸鏡・肝膽・肥胖治療</text>
</g></svg>`;
await sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toFile('public/og/default.jpg');
console.log('public/og/default.jpg');
