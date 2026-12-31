// Turns an Arabic holiday announcement into dates.
const MONTHS = { 'كانون الثاني':1,'شباط':2,'اذار':3,'نيسان':4,'ايار':5,'حزيران':6,'تموز':7,'اب':8,'ايلول':9,'تشرين الاول':10,'تشرين الثاني':11,'كانون الاول':12,
  'يناير':1,'فبراير':2,'مارس':3,'ابريل':4,'مايو':5,'يونيو':6,'يوليو':7,'اغسطس':8,'سبتمبر':9,'اكتوبر':10,'نوفمبر':11,'ديسمبر':12 }
const M = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|')
const UNITS = ['', 'الاول|الحادي', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع']

export function normalise(s) {
  return s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[\u064B-\u0652\u0640\u200c-\u200f\u202a-\u202e]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ')
}

// "السادس من كانون الثاني" -> "6 كانون الثاني"
function wordsToNumbers(t) {
  const bare = i => UNITS[i].split('|').map(w => w.replace(/^ال/, '(?:ا?ل)?')).join('|')
  for (let i = 9; i >= 1; i--) {
    t = t.replace(new RegExp(`(?<![ء-ي])(و?)ل?(?:${bare(i)}) والعشرين`, 'g'), (_, v) => (v ? 'و ' : '') + (20 + i))
    t = t.replace(new RegExp(`(?<![ء-ي])(و?)ل?(?:${bare(i)}) عشر(?![ء-ي])`, 'g'), (_, v) => (v ? 'و ' : '') + (10 + i))
  }
  const one = (w, n) => { t = t.replace(new RegExp(`(?<![ء-ي])(و?)ل?(?:${w})(?= (?:و|من (?:شهر )?(?:${M})))`, 'g'), (_, v) => (v ? 'و ' : '') + n) }
  one('(?:ا?ل)?ثلاثين', 30); one('(?:ا?ل)?عشرين', 20); one('(?:ا?ل)?عاشر', 10)
  for (let i = 9; i >= 1; i--) one(bare(i), i)
  return t.replace(new RegExp(`(\\d) (?:من )?(?:شهر )?(?=(?:${M}))`, 'g'), '$1 ')
}

const iso = (y, m, d) => {
  const x = new Date(Date.UTC(y, m - 1, d))
  return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : null
}
const addDays = (s, n) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10)

// published: 'YYYY-MM-DD'. Returns null when the text is not a holiday announcement.
export function parseAnnouncement(text, published) {
  const n = normalise(text)
  const at = n.search(/تعطيل الدوام|عطلة رسمية/)
  if (at < 0) return null
  if (/لا صحة|ينفي|تنفي|نفت|نفى|مزيف|شائع|غير صحيح/.test(n)) return null // articles about false news
  let t = n.slice(at)
    .replace(/(?:يستانف|استئناف|يستمر الدوام).*/, ' ') // the day work resumes
    // the cabinet session's own date and the signature date are not holidays
    .replace(/(?:المنعقدة|المؤرخ|جلسة)[^.،]{0,25}?\d{1,4}[/-]\d{1,2}[/-]\d{1,4}/g, ' ')
    .replace(new RegExp(`الامانة العامة لمجلس الوزراء:? \\d{1,2} (?:${M}) \\d{4}`, 'g'), ' ')
  t = wordsToNumbers(t)
  const pubYear = +published.slice(0, 4)
  const found = new Set()
  const yearFor = (m, y) => y ? +y : (m < +published.slice(5, 7) ? pubYear + 1 : pubYear)
  const add = d => { if (d && d >= published && d <= addDays(published, 60)) found.add(d) }

  // from ... until ...
  const range = new RegExp(`(\\d{1,2})(?: (${M}))?(?: ?(?:/ ?[ء-ي]+))?(?: (\\d{4}))?[^\\d.]{0,25}?(?:لغاية|حتى|الى)[^\\d.]{0,30}?(\\d{1,2}) (${M})(?: ?/ ?[ء-ي]+)?,?(?: (?:سنة )?(\\d{4}))?`, 'g')
  t = t.replace(range, (all, d1, m1, y1, d2, m2, y2) => {
    const b = iso(yearFor(MONTHS[m2], y2), MONTHS[m2], +d2)
    const a = iso(yearFor(MONTHS[m1 || m2], y1 || y2), MONTHS[m1 || m2], +d1)
    if (a && b && a <= b && b <= addDays(a, 14)) for (let d = a; d <= b; d = addDays(d, 1)) add(d)
    return ' '
  })
  // 3 و 4 كانون الثاني 2027  |  3-4 اب 2026  |  24 كانون الاول
  const list = new RegExp(`(\\d{1,2}(?:(?: ?(?:و|-|،) ?)\\d{1,2})*) (${M})(?: ?/ ?[ء-ي]+)?(?:[ ،]*(?:الجاري )?(?:سنة )?(\\d{4}))?`, 'g')
  for (const [, days, m, y] of t.matchAll(list)) {
    const nums = days.match(/\d+/g).map(Number)
    for (const d of nums) add(iso(yearFor(MONTHS[m], y), MONTHS[m], d))
  }
  for (const [, a, b, c] of t.matchAll(/(?<!\d)(\d{1,4})[/-](\d{1,2})[/-](\d{1,4})(?!\d)/g)) {
    if (a.length === 4) add(iso(+a, +b, +c)); else if (c.length === 4) add(iso(+c, +b, +a))
  }
  // Limited to one city, region or group: a person must look closely
  const limited = /فقط|حصرا|المكون|لابناء|العاصمة|محافظة|اقليم|كردستان|كوردستان|المدارس|تقليص/.test(n)
  const cancel = /الغاء (?:قرار )?(?:تعطيل|التعطيل|عطلة|العطلة)|عدم تعطيل/.test(n)
  return { dates: [...found].sort(), limited, cancel }
}
