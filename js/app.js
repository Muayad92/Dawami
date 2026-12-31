// The interface: draws the page from the rules and saves what the person changes.
const $ = id => document.getElementById(id)
const now = new Date(), TODAY = dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate())
let year = now.getFullYear(), month = now.getMonth() + 1
let tool = null         // the active leave type; none at first, so a click cannot record leave by accident
let pending = null      // the day waiting for the person to confirm
let selected = TODAY    // the day shown in the details panel
let employee = null     // read from the timesheet, never stored separately

/* ---------- small helpers ---------- */
function el(name, props = {}, ...children) {
  const { data, aria, ...rest } = props, e = Object.assign(document.createElement(name), rest)
  Object.assign(e.dataset, data)
  for (const k in aria) e.setAttribute(k === 'role' ? k : 'aria-' + k, aria[k])
  e.append(...children.filter(c => c !== null && c !== undefined && c !== false))
  return e
}
function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use')
  s.setAttribute('class', 'icon'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + name); s.append(u)
  return s
}
const warning = text => el('p', { className: 'warning' }, icon('warning'), el('span', { textContent: text }))
const comma = list => list.join(state.lang === 'ar' ? '، ' : ', ')
const monthKeys = () => Array.from({ length: daysIn(year, month) }, (_, i) => dateKey(year, month, i + 1))
const safeLink = u => /^https?:/.test(u || '') ? u : 'https://cabinet.iq/ar'
const sourceLink = i => el('a', { className: 'source', href: safeLink(i.source), target: '_blank', rel: 'noopener' }, t('open'), icon('arrow-square-out'))
const sourceNames = i => i.sources && i.sources.length ? t('src') + comma(i.sources.map(s => state.lang === 'en' ? SOURCE_NAMES[s.name] || s.name : s.name)) : ''
const arabicText = x => el('p', { className: 'quote', textContent: x, lang: 'ar', dir: 'rtl' })

let messageKey = '', messageTimer
function say(key) {
  messageKey = key
  $('message').textContent = key ? t(key) : ''
  clearTimeout(messageTimer)
  if (key) messageTimer = setTimeout(() => say(''), 7000)
}
function save() { try { localStorage.setItem('dawami', JSON.stringify(state)) } catch { say('noSave') } }

const THEMES = { auto: 'circle-half', light: 'sun', dark: 'moon' }

/* ---------- drawing ---------- */
function drawText() {
  const root = document.documentElement
  root.lang = state.lang; root.dir = state.lang === 'ar' ? 'rtl' : 'ltr'; document.title = t('app')
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t)
  for (const e of document.querySelectorAll('[data-label]')) { e.setAttribute('aria-label', t(e.dataset.label)); if (e.tagName === 'BUTTON') e.title = t(e.dataset.label) }
  const other = state.lang === 'ar' ? 'en' : 'ar'
  $('language').lang = other; $('language').title = t('switchTo'); $('languageName').textContent = t('other')
  if (!THEMES[state.theme]) state.theme = 'auto'
  $('theme').title = t('theme')[state.theme]; $('theme').setAttribute('aria-label', t('theme')[state.theme]); $('theme').replaceChildren(icon(THEMES[state.theme]))
  $('occasion').placeholder = t('occ')
  const [y, m, d] = parts(VERSION.date)
  $('version').textContent = `${t('version')} ${VERSION.number} (${d} ${t('months')[m - 1]} ${y})`
  if (messageKey) say(messageKey)
}

function drawEmployee() {
  const has = !!state.tpl, e = employee || { name: state.tplName }
  $('initials').textContent = has ? (e.name || '').split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() : ''
  $('avatar').classList.toggle('empty', !has)
  $('employeeName').textContent = has ? e.name : t('noFile')
  $('employeeTitle').textContent = has ? e.title || '' : t('noFileHelp')
  $('employeeFacts').replaceChildren(...(has ? [['empNo', e.number], ['igg', e.igg], ['project', e.project]] : []).filter(f => f[1])
    .map(([k, v]) => el('div', {}, el('dt', { textContent: t(k) }), el('dd', { textContent: v, dir: 'auto' }))))
  $('fileLabel').textContent = t(has ? 'change' : 'pick')
  $('fileButton').classList.toggle('primary', !has)
}

function drawMonthPicker() {
  $('month').replaceChildren(...t('months').map((n, i) => el('option', { value: i + 1, textContent: n })))
  const first = Math.min(year, now.getFullYear() - 2), last = Math.max(year, now.getFullYear() + 2)
  $('year').replaceChildren(...Array.from({ length: last - first + 1 }, (_, i) => el('option', { value: first + i, textContent: first + i })))
  $('month').value = month; $('year').value = year
  $('monthTitle').textContent = `${t('months')[month - 1]} ${year}`
}

function drawTypes(keys) {
  $('types').replaceChildren(...PICK.map(c => {
    const count = keys.filter(k => dayType(k) === c).length
    return el('button', { type: 'button', className: `type ${c}`, data: { type: c }, aria: { pressed: tool === c } },
      el('span', { className: 'type-icon' }, icon(TYPES[c][0])), el('span', { className: 'type-name', textContent: t(c)[0] }),
      count > 0 && el('span', { className: 'type-count', textContent: count }))
  }))
  $('hint').textContent = t(tool ? 'hint' : 'hintNone')
  $('hint').classList.toggle('optional', !!tool) // computers show it only when no type is chosen
  $('types').title = t('hint')
}

function drawCalendar(keys) {
  const head = t('short').map((d, i) => el('div', { className: 'weekday', textContent: d, title: t('days')[i] }))
  const cells = keys.map((k, i) => {
    const type = dayType(k), code = dayCode(k), hol = holiday(k), waiting = !hol && !state.no[k] && !isWeekend(k) && announced(k)
    const label = !type && hol && code === 'H' ? hol : t(type || code)[1]
    const ask = k === pending ? (state.lang === 'ar' ? '؟' : '?') : '' // not recorded yet
    const cell = el('button', {
      type: 'button', className: ['day', type || code, k === TODAY && 'today', k === selected && 'selected', k === pending && `pending ${tool}`, waiting && 'waiting'].filter(Boolean).join(' '),
      data: { day: k }, title: !type && hol ? hol : '',
      aria: { label: comma([longDate(k), type ? t(type)[0] : hol || t('weekend'), code]), pressed: k === selected },
    }, el('span', { className: 'number', textContent: i + 1 }), el('span', { className: 'code', textContent: ask ? TYPES[tool][2] + ask : code }), el('span', { className: 'label', textContent: ask ? t(tool)[1] + ask : label }))
    if (k === TODAY) cell.setAttribute('aria-current', 'date')
    if (i === 0) cell.style.gridColumnStart = weekday(k) + 1
    return cell
  })
  $('calendar').replaceChildren(...head, ...cells)
}

function drawDetails() {
  const box = $('details'), k = selected
  box.parentElement.classList.remove('special', 'asking')
  if (!k || !k.startsWith(dateKey(year, month, 1).slice(0, 7))) return box.replaceChildren(el('p', { className: 'muted', textContent: t('pickDay') }))
  box.parentElement.classList.toggle('asking', !!pending)
  if (pending) {
    box.parentElement.classList.add('special')
    const question = t(state.marks[k] === tool ? 'askRemove' : 'askAdd').replace('{type}', t(tool)[0])
    return box.replaceChildren(
      el('span', { className: `type-icon ${tool}` }, icon(TYPES[tool][0])),
      el('div', { className: 'details-main' }, el('strong', { textContent: question }), el('span', { className: 'muted', textContent: longDate(k) })),
      el('div', { className: 'answers' }, el('button', { type: 'button', className: 'button primary', data: { answer: 'yes' }, textContent: t('confirm') }), el('button', { type: 'button', className: 'button', data: { answer: 'no' }, textContent: t('cancel') })))
  }
  const type = dayType(k), code = dayCode(k), hol = holiday(k), item = announced(k)
  box.parentElement.classList.toggle('special', PICK.includes(type) || !!hol || !!item)
  const name = type ? t(type)[0] : hol || t(code)[0]
  const picked = type ? TYPES[type][0] : code === 'H' ? 'calendar-star' : 'armchair'
  box.replaceChildren(...[
    el('span', { className: `type-icon ${type || code}` }, icon(picked)),
    el('div', { className: 'details-main' }, el('strong', { textContent: name }), el('span', { className: 'muted', textContent: longDate(k) })),
    el('dl', {}, el('div', {}, el('dt', { textContent: t('code') }), el('dd', { textContent: code })), el('div', {}, el('dt', { textContent: t('row') }), el('dd', { textContent: t('rows')[dayRow(k)] }))),
    PICK.includes(type) && el('button', { type: 'button', className: 'button', data: { remove: k } }, icon('trash'), t('remove')),
    ...(item && !state.manual[k] ? [el('div', { className: 'details-more' }, !hol && !isWeekend(k) && warning(t('notCounted')), Object.assign(arabicText(item.text), { title: item.text }), el('p', { className: 'muted sources', textContent: sourceNames(item) }), sourceLink(item))] : []),
  ].filter(Boolean))
}

function drawStatistics(keys) {
  const group = { T5: 'work', WH: 'home', L: 'course', P: 'mission', C: 'mission', N: 'leave', S: 'leave', F: 'weekend', Y: 'weekend', H: 'holiday' }
  // the invisible marks keep each "number + code" together in Arabic
  const note = service => {
    const n = {}
    for (const k of keys) if (isService(k) === service) { const g = group[dayType(k) || dayCode(k)]; n[g] = (n[g] || 0) + 1 }
    return comma(Object.entries(n).map(([g, x]) => `\u2068${x} ${t('count')[g]}\u2069`))
  }
  const worked = keys.filter(isService).length
  $('statistics').replaceChildren(...[
    ['briefcase', 'work', worked, note(true)], ['armchair', 'off', keys.length - worked, note(false)], ['calendar-dots', 'all', keys.length, t('allNote')],
  ].map(([i, k, n, text]) => el('div', { className: `stat stat-${k}` }, el('span', { className: 'stat-icon' }, icon(i)),
    el('div', {}, el('span', { className: 'stat-name', textContent: t(k) }), el('strong', { textContent: n }), el('span', { className: 'muted', textContent: text })))))
}

function drawLegend() {
  const names = [['T5', t('T5')[0], 'T5'], ['WH', t('WH')[0], 'WH'], ['F', t('weekend'), 'F, Y'], ['H', t('H')[0], 'H'], ...PICK.map(c => [c, t(c)[0], TYPES[c][2]])]
  $('legend').replaceChildren(...names.map(([c, name, code]) => el('li', {}, el('i', { className: `swatch ${c}` }), el('span', { className: 'full', textContent: name }), el('span', { className: 'brief', textContent: t(c)[1] || name }), el('b', { textContent: code }))))
}

function drawHolidays(keys) {
  const rows = keys.filter(holiday).map(k => el('li', {},
    el('span', { className: 'date-chip' }, el('b', { textContent: parts(k)[2] }), el('span', { textContent: t('short')[weekday(k)] })),
    el('span', { className: 'holiday-name', textContent: holidayName(k) }),
    state.manual[k] && el('button', { type: 'button', className: 'icon-button', data: { delete: k }, title: t('del'), aria: { label: `${t('del')}: ${holidayName(k)}` } }, icon('trash'))))
  $('holidays').replaceChildren(...(rows.length ? rows : [el('li', { className: 'muted', textContent: t('none') })]))
  const at = HOLIDAYS.lastCheck && new Date(HOLIDAYS.lastCheck).toLocaleString(state.lang === 'ar' ? 'ar-IQ-u-nu-latn' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  $('check').replaceChildren(...[checkIsStale() && warning(t(at ? 'stopped' : 'never')), at && el('p', { className: 'checked' }, icon('check-circle'), el('span', { textContent: t('last') + at }))].filter(Boolean))
}

function draw() {
  const keys = monthKeys()
  drawText(); drawEmployee(); drawMonthPicker(); drawTypes(keys); drawCalendar(keys); drawDetails(); drawStatistics(keys); drawLegend(); drawHolidays(keys)
}

/* ---------- actions ---------- */
function goTo(y, m) {
  if (m < 1) { m = 12; y-- }
  if (m > 12) { m = 1; y++ }
  year = y; month = m
  pending = null
  selected = TODAY.startsWith(dateKey(y, m, 1).slice(0, 7)) ? TODAY : null
  say(''); draw()
}
$('previous').onclick = () => goTo(year, month - 1)
$('next').onclick = () => goTo(year, month + 1)
$('today').onclick = () => goTo(now.getFullYear(), now.getMonth() + 1)
$('month').onchange = e => goTo(year, +e.target.value)
$('year').onchange = e => goTo(+e.target.value, month)
$('language').onclick = () => { state.lang = state.lang === 'ar' ? 'en' : 'ar'; save(); draw() }

$('theme').onclick = () => {
  const order = Object.keys(THEMES)
  state.theme = order[(order.indexOf(state.theme) + 1) % order.length]
  applyTheme(state.theme); save(); drawText()
}
nightMode.onchange = () => applyTheme(state.theme)

$('types').onclick = e => {
  const b = e.target.closest('[data-type]')
  if (!b) return
  tool = tool === b.dataset.type ? null : b.dataset.type
  pending = null; say(''); draw(); $('types').querySelector(`[data-type="${b.dataset.type}"]`).focus()
}

// The first click only asks. A second click on the same day (a double-click), or the Confirm button, records it.
function clickDay(k) {
  selected = k
  if (pending === k) return answer(true)
  const blocked = tool && !TRIP[tool] && state.marks[k] !== tool && (isWeekend(k) || holiday(k))
  pending = tool && !blocked ? k : null
  say(blocked ? 'blocked' : ''); draw(); focusDay(k)
}
function answer(yes) {
  const k = pending
  if (yes) { if (state.marks[k] === tool) delete state.marks[k]; else state.marks[k] = tool; save() }
  pending = null
  draw(); focusDay(k)
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && pending) answer(false) })
const focusDay = k => { const b = $('calendar').querySelector(`[data-day="${k}"]`); if (b) b.focus({ preventScroll: true }) }
$('calendar').onclick = e => { const b = e.target.closest('[data-day]'); if (b) clickDay(b.dataset.day) }
$('calendar').onkeydown = e => {
  const b = e.target.closest('[data-day]'), side = state.lang === 'ar' ? -1 : 1
  const move = { ArrowRight: side, ArrowLeft: -side, ArrowDown: 7, ArrowUp: -7 }[e.key]
  if (!b || !move) return
  e.preventDefault()
  focusDay(dateKey(year, month, parts(b.dataset.day)[2] + move))
}
$('details').onclick = e => { const a = e.target.closest('[data-answer]'); if (a) return answer(a.dataset.answer === 'yes'); const b = e.target.closest('[data-remove]'); if (b) { delete state.marks[b.dataset.remove]; save(); draw(); focusDay(b.dataset.remove) } }

$('holidays').onclick = e => { const b = e.target.closest('[data-delete]'); if (b) { delete state.manual[b.dataset.delete]; save(); draw() } }
$('addHoliday').onsubmit = e => {
  e.preventDefault()
  const k = $('holidayDate').value
  state.manual[k] = $('occasion').value.trim() || TEXT.ar.manual
  delete state.no[k]; [year, month] = parts(k); selected = k
  save(); e.target.reset(); draw()
}

$('file').onchange = async e => {
  const file = e.target.files[0]
  if (!file) return
  try {
    const base64 = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result.split(',')[1]); r.onerror = reject; r.readAsDataURL(file) })
    const w = await openTimesheet(base64)
    if (!isKnownLayout(w)) throw Error('layout')
    employee = employeeOf(w); state.tpl = base64; state.tplName = employee.name || file.name
    save(); say(''); draw()
  } catch { say('badFile') }
  e.target.value = ''
}

/* ---------- monthly review and export ---------- */
function openReview() {
  const keys = monthKeys()
  const rows = keys.filter(k => !isWeekend(k) && (holiday(k) || state.no[k] || announced(k))).map(k => {
    const i = announced(k), details = i && !state.manual[k] && !FIXED[k.slice(5)]
    return el('div', { className: 'review-row' },
      el('label', {}, el('input', { type: 'checkbox', checked: !!holiday(k), data: { day: k } }), el('span', {}, el('b', { textContent: holidayName(k) }), el('span', { className: 'muted', textContent: longDate(k) }))),
      i && i.review && warning(t(i.why) || t('limited')),
      ...(details ? [arabicText(i.text), el('p', { className: 'muted', textContent: sourceNames(i) }), sourceLink(i)] : []))
  })
  for (const u of HOLIDAYS.unread || []) if (u.published >= keys[0] && u.published <= keys.at(-1)) rows.push(el('div', { className: 'review-row' }, warning(t('unread')), arabicText(u.text)))
  const leave = keys.filter(k => PICK.includes(dayType(k))).map(k => el('label', { className: 'leave-row' },
    el('input', { type: 'checkbox', checked: true, data: { leave: k } }), el('span', { className: `type-icon ${dayType(k)}` }, icon(TYPES[dayType(k)][0])),
    el('span', {}, el('b', { textContent: t(dayType(k))[0] }), el('span', { className: 'muted', textContent: longDate(k) }))))
  $('reviewLeave').replaceChildren(el('h3', { textContent: t('revLeave') }), el('p', { className: 'muted', textContent: t(leave.length ? 'revLeaveHelp' : 'revLeaveNone') }), ...leave, el('h3', { textContent: t('revHol') }))
  $('reviewTitle').textContent = `${t('rev')}${t('months')[month - 1]} ${year}`
  $('reviewWarnings').replaceChildren(...[TODAY < keys.at(-1) && warning(t('early')), checkIsStale() && warning(t('stopped'))].filter(Boolean))
  $('reviewList').replaceChildren(...(rows.length ? rows : [el('p', { textContent: t('none') })]))
  $('review').showModal(); $('reviewBody').scrollTop = 0
}
function acceptReview() {
  for (const c of $('reviewLeave').querySelectorAll('input')) if (!c.checked) delete state.marks[c.dataset.leave]
  for (const c of $('reviewList').querySelectorAll('input')) {
    const k = c.dataset.day, i = announced(k)
    if (c.checked) { delete state.no[k]; if (i && i.review) state.ok[k] = 1 } else if (holiday(k)) { state.no[k] = 1; delete state.ok[k] }
  }
  save(); draw()
}
$('export').onclick = () => state.tpl ? openReview() : say('needFile')
$('reviewBack').onclick = () => $('review').close()
$('reviewAccept').onclick = async () => {
  acceptReview(); $('review').close()
  try {
    const days = monthKeys().map(k => ({ code: dayCode(k), row: dayRow(k) }))
    const url = URL.createObjectURL(await buildTimesheet(state.tpl, { month, year, days }))
    el('a', { href: url, download: `${state.tplName.replace(/[^\p{L}\d ._-]/gu, '')} Timesheet ${MONTHS_EN[month - 1]} ${year}.xlsx` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 6e4)
    say('done')
  } catch (error) { console.error(error); say('fail') }
}

draw()
// The employee's details come from the file saved earlier in this browser
if (state.tpl) openTimesheet(state.tpl).then(w => { employee = employeeOf(w); drawEmployee() }).catch(() => {})
