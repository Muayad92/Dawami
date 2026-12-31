// Reads holiday announcements from open sources and updates holidays.js.
// A holiday counts by itself only when the cabinet's own channel, or two different sources, report it.
import { readFile, writeFile } from 'node:fs/promises'
import { parseAnnouncement } from './parse.mjs'

const FILE = new URL('../holidays.js', import.meta.url)
const DAY = 864e5
const now = Date.now()
const headers = { 'user-agent': 'DawamiHolidayCheck/1.0 (+https://github.com/Muayad92/Dawami)', 'accept-language': 'ar' }

const plain = h => h.replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const tag = (x, t) => x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] || ''
const basraDate = d => new Date(new Date(d).getTime() + 3 * 36e5).toISOString().slice(0, 10)

const rss = body => (body.match(/<item[\s>][\s\S]*?<\/item>/g) || []).map(x => ({
  title: plain(tag(x, 'title')), body: plain(tag(x, 'content:encoded') || tag(x, 'description')),
  url: plain(tag(x, 'link')), published: basraDate(tag(x, 'pubDate')) }))
const karbala = body => body.split('category-block-item').slice(1).map(x => ({
  title: plain(tag(x, 'h4')), body: plain(x.match(/<\/h4>\s*<p>([\s\S]*?)<\/p>/)?.[1] || ''),
  url: 'http://karbala.gov.iq' + (x.match(/href="(\/news\/\d+)"/)?.[1] || '/news'),
  published: x.match(/(\d{4})\/(\d{2})\/(\d{2})/)?.slice(1).join('-') })).filter(x => x.published)
const telegram = body => body.split('tgme_widget_message_wrap').slice(1).map(x => ({
  title: '', body: plain(x.match(/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/)?.[1] || ''),
  url: x.match(/href="(https:\/\/t\.me\/cabinetmedia\/\d+)"/)?.[1] || 'https://t.me/cabinetmedia',
  published: x.match(/datetime="(\d{4}-\d{2}-\d{2})/)?.[1] })).filter(x => x.published)

const SOURCES = [
  { name: 'قناة الأمانة العامة لمجلس الوزراء', urls: ['https://t.me/s/cabinetmedia'], read: telegram, official: true },
  { name: 'محافظة كربلاء (موقع حكومي)', urls: ['http://karbala.gov.iq/news'], read: karbala },
  { name: 'شفق نيوز', urls: ['https://shafaq.com/ar?rss=1', 'https://shafaq.com/ar/' + encodeURIComponent('مجتـمع') + '?rss=1'], read: rss },
  // A search feed: its newest post can be old, so its age says nothing
  { name: 'وكالة اخر الاخبار', urls: ['https://www.lnaiq.com/?s=' + encodeURIComponent('تعطيل الدوام') + '&feed=rss2'], read: rss, search: true },
]
const OFFICIAL = new Set(['مجلس الوزراء', ...SOURCES.filter(s => s.official).map(s => s.name)])

const data = JSON.parse((await readFile(FILE, 'utf8')).replace(/^\s*window\.HOLIDAYS\s*=\s*/, ''))
const unread = []
let working = 0
for (const s of SOURCES) {
  const posts = []
  for (const u of s.urls) {
    try {
      const r = await fetch(u, { headers, signal: AbortSignal.timeout(40000) })
      if (!r.ok) throw new Error('HTTP ' + r.status)
      const got = s.read(await r.text())
      if (!got.length) throw new Error('no posts on the page')
      posts.push(...got)
    } catch (e) { console.log(`::warning::${s.name}: ${e.message}`) }
  }
  if (!posts.length) continue
  const newest = posts.map(p => p.published).sort().at(-1)
  const old = !s.search && now - Date.parse(newest) > 14 * DAY
  console.log(`${s.name}: ${posts.length} posts, newest ${newest}${old ? ' (OUT OF DATE, not counted)' : ''}`)
  if (!old) working++

  for (const p of posts) {
    if (now - Date.parse(p.published) > 45 * DAY) continue
    const text = `${p.title}. ${p.body}`.replace(/^\. /, '').slice(0, 700)
    const r = parseAnnouncement(text, p.published)
    if (!r) continue
    const national = !r.limited && !r.cancel && (s.official || /مجلس الوزراء/.test(text))
    if (!r.dates.length) {
      if (national && now - Date.parse(p.published) < 7 * DAY) unread.push({ text: text.slice(0, 400), source: p.url, published: p.published })
      continue
    }
    for (const date of r.dates) {
      let i = data.items.find(i => i.date === date)
      if (!i) { i = { date, text: text.slice(0, 400), source: p.url, sources: [] }; data.items.push(i); console.log(`NEW ${date} from ${s.name}: ${text.slice(0, 80)}`) }
      if (r.cancel) { if (!i.cancelled) Object.assign(i, { cancelled: true, text: text.slice(0, 400), source: p.url }); continue }
      const seen = i.sources.find(x => x.name === s.name)
      if (!seen) i.sources.push({ name: s.name, url: p.url, national })
      else if (national && !seen.national) Object.assign(seen, { url: p.url, national })
    }
  }
}
for (const i of data.items) {
  const yes = i.sources.filter(x => x.national)
  const sure = yes.length > 1 || yes.some(x => OFFICIAL.has(x.name))
  i.review = !!i.cancelled || !sure
  i.why = i.cancelled ? 'cancelled' : sure ? undefined : yes.length ? 'single' : 'limited'
}
data.items.sort((a, b) => a.date.localeCompare(b.date))
// "Next Wednesday" without a date is fine when a source gave the date the same day
data.unread = unread.filter(u => !data.items.some(i => i.date >= u.published && Date.parse(i.date) - Date.parse(u.published) < 12 * DAY && !i.review))
const ok = working >= 2
if (ok) data.lastCheck = new Date().toISOString()
await writeFile(FILE, 'window.HOLIDAYS = ' + JSON.stringify(data, null, 2) + '\n')
for (const i of data.items) console.log(`LIST ${i.date} ${i.review ? 'review:' + i.why : 'counted'} [${i.sources.map(x => x.name + (x.national ? '' : '*')).join(' | ')}]`)
if (!ok) { console.log(`::error::Only ${working} up-to-date source(s) could be read. At least 2 are needed.`); process.exitCode = 1 }
