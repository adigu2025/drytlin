export { url, fmtDate } from 'site-theme/lib';
// 全站設定：網站資訊、醫師資料、主題、連結。改這裡就好，版型不用動。
export const NOINDEX = true; // 試運行期間不讓搜尋引擎收錄，上線時改 false

export const SITE = {
  name: '林彥廷醫師的腸胃肝膽衛教',
  short: '林彥廷醫師',
  brand: '林彥廷 醫師｜肝膽胃腸科',  // 頁首站名
  hero: '林彥廷 醫師｜木子澄安診所',  // 首頁主標題
  description: '消化內科林彥廷醫師的衛教文章：胃鏡、大腸鏡、肝膽、胃食道逆流與肥胖治療。',
  lang: 'zh-Hant-TW',
  perPage: 20,
};

export const AUTHOR = {
  name: '林彥廷',
  title: '林彥廷 醫師',
  en: 'Yan-Ting Lin, MD',
  specialty: '消化內科（肝膽胃腸科）',
  tagline: '用好懂的方式，整理消化內科的檢查和治療。',  // 首頁主標題下的一行
  intro: '我是消化內科醫師林彥廷，在這裡用看得懂的方式，整理腸胃與肝膽的檢查和治療。',
  education: [
    '現任 木子澄安診所 消化內科醫師',
    '前 林口長庚醫院 肝膽胃腸科主治醫師',
    '長庚大學 中醫學士及醫學士',
  ],
  boards: [
    '台灣內科醫學會 專科醫師',
    '台灣消化系醫學會 專科醫師',
    '台灣消化系內視鏡醫學會 專科醫師',
    '台灣腸道醫學會 會員',
    '台灣肥胖醫學會 會員',
  ],
  expertise: [
    ['肝膽胃腸門診', '胃食道逆流、胃痛、消化不良、幽門桿菌；脂肪肝、B 型與 C 型肝炎追蹤；腹部超音波'],
    ['預防保健與減重治療', '成人健康檢查、大腸癌與胃癌篩檢；三高慢性病；肥胖症治療與減重追蹤'],
    ['內視鏡檢查與治療', '胃鏡、大腸鏡（一般與舒眠）；胃食道逆流治療；瘜肉切除、內視鏡止血、異物取出；痔瘡治療'],
  ],
};

export const CLINIC = {
  name: '木子澄安診所',
  address: '高雄市仁武區仁孝路 282 號',
  addressParts: { region: '高雄市', locality: '仁武區', street: '仁孝路282號', country: 'TW' },
  tel: '07-3739496',
  telLink: 'tel:+88673739496',
  booking: 'https://adigu2025.github.io/book/',
  map: 'https://www.google.com/maps/search/?api=1&query=%E6%9C%A8%E5%AD%90%E6%BE%84%E5%AE%89%E8%A8%BA%E6%89%80',
};

export const LINKS = {
  instagram: 'https://www.instagram.com/dr.ytlin/',
  threads: 'https://www.threads.com/@dr.ytlin',
  line: 'https://lin.ee/tozJQav',
};

// 首頁主題卡與主題頁。keywords 是主題卡上的子題；intro 是主題頁的醫師導讀（vera 起草、iris 審過，2026-12-15）
// summary：首頁一行說明，只寫涵蓋哪些內容；intro：主題頁開頭與搜尋結果摘要
export const TOPICS = [
  { id: 'gastroscopy', summary: '胃鏡怎麼選、怎麼準備、報告怎麼看。', keywords: ['極細胃鏡', '舒眠', '切片', '幽門桿菌'], name: '胃鏡', intro: '我把胃鏡的選擇、檢查前準備與報告判讀寫在這一頁。準備做胃鏡，或拿到報告看不懂的人，可以先從這裡讀起。' },
  { id: 'colonoscopy', summary: '清腸、檢查品質，以及瘜肉切除後多久追蹤。', keywords: ['清腸', '檢查品質', '瘜肉切除', '追蹤間隔'], name: '大腸鏡與瘜肉', intro: '這一頁寫大腸鏡的清腸、檢查品質，以及瘜肉切除後的追蹤間隔。排到大腸鏡或剛切過瘜肉的人適用。' },
  { id: 'liver', summary: '脂肪肝、B 肝與 C 肝、酒精與肝臟、膽結石。', keywords: ['脂肪肝', 'B 肝與 C 肝', '酒精', '膽結石'], name: '肝膽', intro: '我整理了脂肪肝、病毒性肝炎、酒精與肝臟，以及膽囊膽道的問題。肝功能異常或有膽結石的人，可以先看這一頁。' },
  { id: 'gi-symptoms', summary: '火燒心、胃痛、脹氣、排便改變的原因與就醫時機。', keywords: ['火燒心', '胃痛', '脹氣', '排便改變'], name: '胃食道逆流與腸胃症狀', intro: '火燒心、胃痛、脹氣與排便習慣改變，是我在門診常被問到的症狀。這一頁寫常見原因與該就醫的時機。' },
  { id: 'obesity', summary: '減重藥物、飲食與長期追蹤。', keywords: ['減重藥物', '飲食', '追蹤'], name: '肥胖治療', intro: '這一頁談肥胖的藥物、飲食與追蹤，我把肥胖當成慢性病來看。正在考慮減重治療的人，可以先讀這一頁。' },
  { id: 'beyond', summary: '閱讀、論文導讀與生活隨筆。', keywords: ['論文導讀', '閱讀', '隨想'], name: '走出診間', intro: '診間以外的事寫在這裡，包括我的生活、閱讀、論文導讀，和一些隨想。想多認識我的人，歡迎翻翻。' },
] as const;

export const topicName = (id: string) => TOPICS.find((t) => t.id === id)?.name ?? id;
