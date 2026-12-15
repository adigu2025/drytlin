// 全站設定：網站資訊、醫師資料、主題、連結。改這裡就好，版型不用動。
export const NOINDEX = true; // 試運行期間不讓搜尋引擎收錄，上線時改 false

export const SITE = {
  name: '林彥廷醫師的腸胃肝膽衛教',
  short: '林彥廷醫師',
  description: '消化內科林彥廷醫師的衛教文章：胃鏡、大腸鏡、肝膽、胃食道逆流與肥胖治療。',
  lang: 'zh-Hant-TW',
  perPage: 20,
};

export const AUTHOR = {
  name: '林彥廷',
  title: '林彥廷 醫師',
  en: 'Yan-Ting Lin, MD',
  specialty: '消化內科（肝膽胃腸科）',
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

// 首頁主題卡與主題頁。intro 是主題頁的醫師導讀，YT 可以直接改寫
export const TOPICS = [
  { id: 'gastroscopy', name: '胃鏡', intro: '胃鏡怎麼選、檢查前要準備什麼、報告怎麼看，相關文章都整理在這裡。' },
  { id: 'colonoscopy', name: '大腸鏡與瘜肉', intro: '大腸鏡的品質、清腸、瘜肉切除與追蹤間隔，相關文章都整理在這裡。' },
  { id: 'liver', name: '肝膽', intro: '脂肪肝、病毒性肝炎、酒精與肝臟、膽囊與膽道，相關文章都整理在這裡。' },
  { id: 'gi-symptoms', name: '胃食道逆流與腸胃症狀', intro: '火燒心、胃痛、脹氣、排便習慣改變，相關文章都整理在這裡。' },
  { id: 'obesity', name: '肥胖治療', intro: '肥胖是慢性病。藥物、飲食與追蹤，相關文章都整理在這裡。' },
  { id: 'beyond', name: '走出診間', intro: '論文導讀、心血管與其他健康議題，相關文章都整理在這裡。' },
] as const;

export const topicName = (id: string) => TOPICS.find((t) => t.id === id)?.name ?? id;

// 站內連結一律經過這裡，自動加上 base
export const url = (p = '/') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}${p}`;

export const fmtDate = (d: Date) => `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
