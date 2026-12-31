// What each day counts as. No interface code here.
const HOLIDAYS = window.HOLIDAYS || { items: [], unread: [] }
const DAY_MS = 864e5

// icon, timesheet row, SGC payroll code
const TYPES = {
  N: ['island', 22, 'N'], S: ['thermometer', 22, 'S'], L: ['graduation-cap', 14, 'L'], P: ['mosque', 17, 'P'], C: ['car-profile', 17, 'C'],
  WH: ['house-line', 15, 'WH'], T5: ['briefcase', 14, 'T5'],
}
const PICK = ['N', 'S', 'L', 'P', 'C'] // chosen by the person; WH and T5 are filled in automatically
const TRIP = { P: 1, C: 1 } // missions also cover weekends and holidays
const WH_FROM = '2026-12-03' // Wednesday work-from-home decision

const state = { marks: {}, ok: {}, no: {}, manual: {}, tpl: null, tplName: '', lang: 'ar', theme: 'auto' }
try { Object.assign(state, JSON.parse(localStorage.getItem('dawami') || '{}')) } catch { /* start fresh */ }
if (!TEXT[state.lang]) state.lang = 'ar'

const t = k => TEXT[state.lang][k]
const pad = n => String(n).padStart(2, '0')
const dateKey = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`
const parts = k => k.split('-').map(Number)
const weekday = k => { const [y, m, d] = parts(k); return new Date(y, m - 1, d).getDay() }
const daysIn = (y, m) => new Date(y, m, 0).getDate()
const isWeekend = k => weekday(k) === 5 || weekday(k) === 6
const longDate = k => { const [y, m, d] = parts(k); return `${t('days')[weekday(k)]} ${d} ${t('months')[m - 1]} ${y}` }

const announced = k => HOLIDAYS.items.find(i => i.date === k)
const checkIsStale = () => !HOLIDAYS.lastCheck || Date.now() - Date.parse(HOLIDAYS.lastCheck) > 3 * DAY_MS

function holidayName(k) {
  const english = state.lang === 'en', fixed = FIXED[k.slice(5)], own = state.manual[k]
  if (own) return own === TEXT.ar.manual ? t('manual') : own
  if (fixed) return fixed[english ? 1 : 0]
  const i = announced(k)
  if (!i) return t('hol')
  if (english) return (OCCASIONS.find(o => o[0].test(`${i.name || ''} ${i.text}`)) || [0, t('hol')])[1]
  const m = i.text.match(/(?:بمناسبة|لمناسبة|تزامن[اًا]* مع)\s+(?:إحياء\s+)?([^،.,؛(]{3,70})/)
  return i.name || (m ? m[1].trim() : t('hol'))
}

// National announcements count by themselves. Limited ones (review) wait for the monthly review.
function holiday(k) {
  if (state.no[k]) return null
  const i = announced(k)
  return state.manual[k] || FIXED[k.slice(5)] || (i && (!i.review || state.ok[k])) ? holidayName(k) : null
}

// The type that applies to a day, or null for a weekend or holiday
function dayType(k) {
  const mark = PICK.includes(state.marks[k]) ? state.marks[k] : null
  if (TRIP[mark]) return mark
  if (isWeekend(k) || holiday(k)) return null
  return mark || (weekday(k) === 3 && k >= WH_FROM ? 'WH' : 'T5')
}
const dayCode = k => { const x = dayType(k); return x ? TYPES[x][2] : weekday(k) === 5 ? 'F' : weekday(k) === 6 ? 'Y' : 'H' }
const dayRow = k => { const x = dayType(k); return x ? TYPES[x][1] : 21 }
const isService = k => dayRow(k) < 20
