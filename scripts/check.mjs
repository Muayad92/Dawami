// Reads official announcements and adds new holidays to holidays.js.
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { parseAnnouncement } from './parse.mjs'

const SITE = process.env.SITE_URL || 'https://cabinet.iq/ar'
const TELEGRAM = process.env.TELEGRAM_URL || 'https://t.me/s/cabinetmedia'
const FILE = new URL('../holidays.js', import.meta.url)
const today = new Date().toISOString().slice(0, 10)

async function fromSite(browser) {
  const page = await browser.newPage({ locale: 'ar-IQ', timezoneId: 'Asia/Baghdad' })
  const res = await page.goto(SITE, { waitUntil: 'domcontentloaded', timeout: 60000 })
  try {
    // News cards are links that contain a date
    await page.waitForFunction(() => [...document.querySelectorAll('a[href*="/category/"]')]
      .some(a => /\d{4}-\d{2}-\d{2}/.test(a.textContent)), null, { timeout: 60000 })
  } catch (e) {
    const seen = await page.evaluate(() => ({ title: document.title, links: document.querySelectorAll('a').length,
      news: document.querySelectorAll('a[href*="/category/"]').length, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) }))
    throw new Error(`no news cards, HTTP ${res?.status()}, ${JSON.stringify(seen)}`)
  }
  await page.waitForTimeout(2000)
  const list = await page.$$eval('a[href*="/category/"]', as => as.map(a => ({ text: a.innerText.trim() || a.textContent, url: a.href })))
  return list.map(x => ({ ...x, published: x.text.match(/\d{4}-\d{2}-\d{2}/)?.[0] }))
    .filter(x => x.published)
    .map(x => ({ ...x, text: x.text.replace(x.published, ' ') }))
}

async function fromTelegram(browser) {
  const page = await browser.newPage()
  await page.goto(TELEGRAM, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('.tgme_widget_message', { timeout: 30000 })
  return page.$$eval('.tgme_widget_message', ms => ms.map(m => ({
    text: m.querySelector('.tgme_widget_message_text')?.innerText || '',
    published: m.querySelector('time[datetime]')?.getAttribute('datetime')?.slice(0, 10),
    url: m.querySelector('a.tgme_widget_message_date')?.href,
  }))).then(l => l.filter(x => x.text && x.published))
}

const browser = await chromium.launch()
const posts = []
let working = 0
for (const [name, read] of [['cabinet.iq', fromSite], ['Telegram', fromTelegram]]) {
  try {
    const got = await read(browser)
    if (!got.length) throw new Error('no announcements on the page')
    const newest = got.map(p => p.published).sort().at(-1)
    // A channel that stopped posting must not count as a successful check
    if (Date.parse(today) - Date.parse(newest) > 14 * 864e5) { posts.push(...got); throw new Error(`out of date, newest post ${newest}`) }
    console.log(`${name}: read ${got.length} posts, newest ${got.map(p => p.published).sort().at(-1)}`)
    posts.push(...got); working++
  } catch (e) { console.log(`::warning::${name} could not be read: ${e.message.split('\n')[0]}`) }
}
await browser.close()
if (!working) { console.log('::error::No official source could be read.'); process.exit(1) }

const data = JSON.parse((await readFile(FILE, 'utf8')).replace(/^\s*window\.HOLIDAYS\s*=\s*/, ''))
const unread = []
for (const p of posts) {
  const r = parseAnnouncement(p.text, p.published)
  if (!r) continue
  const text = p.text.replace(/اكمل القراءة/g, '').replace(/\s+/g, ' ').trim().slice(0, 400)
  const recent = Date.parse(today) - Date.parse(p.published) < 14 * 864e5
  if (!r.dates.length && recent && !unread.some(u => u.url === p.url)) unread.push({ text, source: p.url, published: p.published })
  for (const date of r.dates) {
    const known = data.items.find(i => i.date === date)
    if (known) {
      if (r.cancel && known.text !== text) Object.assign(known, { text, source: p.url, review: true })
      continue
    }
    data.items.push({ date, text, source: p.url, review: r.review })
    console.log(`NEW ${date}${r.review ? ' (needs a close look)' : ''}: ${text.slice(0, 90)}`)
  }
}
// The news card can appear without its body text: skip it if the same link was understood elsewhere
data.unread = unread.filter(u => !data.items.some(i => i.source === u.source))
data.items.sort((a, b) => a.date.localeCompare(b.date))
data.lastCheck = new Date().toISOString()
await writeFile(FILE, 'window.HOLIDAYS = ' + JSON.stringify(data, null, 2) + '\n')
