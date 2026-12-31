// Reads the person's timesheet and fills a copy of it. Everything happens in the browser.
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', SHEET = 'xl/worksheets/sheet1.xml'
const SERVICE_ROWS = [13, 14, 15, 16, 17, 18], OTHER_ROWS = [21, 22, 23]
const columnLetter = n => (n > 26 ? 'A' : '') + String.fromCharCode(65 + (n - 1) % 26)
const tags = (node, name) => [...node.getElementsByTagNameNS(NS, name)]

async function openTimesheet(base64) {
  const zip = await JSZip.loadAsync(base64, { base64: true })
  const xml = async path => new DOMParser().parseFromString(await zip.file(path).async('string'), 'application/xml')
  const doc = await xml(SHEET)
  const strings = tags(await xml('xl/sharedStrings.xml'), 'si').map(s => tags(s, 't').map(x => x.textContent).join(''))
  const cells = {}
  for (const c of tags(doc, 'c')) cells[c.getAttribute('r')] = c
  const get = ref => {
    const c = cells[ref], v = c && tags(c, 'v')[0]
    if (!v) return c ? c.textContent : ''
    return c.getAttribute('t') === 's' ? strings[+v.textContent] : v.textContent
  }
  return { zip, doc, cells, get, xml }
}

const isKnownLayout = w => /Basrah/.test(w.get('A14')) && /Work from home/i.test(w.get('A15')) && /SGC coding/.test(w.get('A26'))
const employeeOf = w => ({ name: w.get('C9').trim(), title: w.get('G9').trim(), igg: w.get('L9').trim(), number: w.get('S9').trim(), project: w.get('C5').trim() })

// Adds "S / Sick Leave" to the SGC codes table, under "N", when the template lacks it. Returns true if a row was added.
function addSickLeaveCode({ doc, cells, get }, put) {
  let n = 0
  for (let r = 28; r <= 37; r++) {
    const code = get('A' + r).trim()
    if (code === 'S') return false
    if (code === 'N' && !n) n = r
  }
  if (!n) return false
  const down = q => q.replace(/([A-Z]+)(\d+)/g, (_, c, r) => c + (+r > n ? +r + 1 : r))
  const rows = tags(doc, 'row'), source = rows.find(r => +r.getAttribute('r') === n), copy = source.cloneNode(true)
  for (const r of rows) {
    const i = +r.getAttribute('r')
    if (i <= n) continue
    r.setAttribute('r', i + 1)
    for (const c of r.children) c.setAttribute('r', down(c.getAttribute('r')))
  }
  copy.setAttribute('r', n + 1)
  for (const c of copy.children) { c.setAttribute('r', c.getAttribute('r').replace(/\d+/, n + 1)); cells['new' + c.getAttribute('r')] = c }
  source.after(copy)
  put('newA' + (n + 1), 'S'); put('newC' + (n + 1), 'Sick Leave')
  const merges = tags(doc, 'mergeCells')[0]
  for (const m of [...merges.children]) {
    const q = m.getAttribute('ref')
    m.setAttribute('ref', down(q))
    if (q === `A${n}:B${n}` || q === `C${n}:H${n}`) { const x = m.cloneNode(); x.setAttribute('ref', q.replaceAll(n, n + 1)); merges.append(x) }
  }
  merges.setAttribute('count', merges.children.length)
  const dimension = tags(doc, 'dimension')[0]
  if (dimension) dimension.setAttribute('ref', down(dimension.getAttribute('ref')))
  return true
}

// days: one { code, row } for each day of the month
async function buildTimesheet(template, { month, year, days }) {
  const w = await openTimesheet(template), { zip, doc, cells } = w
  const put = (ref, value) => {
    const c = cells[ref]
    if (!c) { if (value === '') return; throw Error('missing ' + ref) }
    for (const x of [...c.children]) if (x.localName !== 'f') x.remove() // keep formulas
    if (![...c.children].length) c.replaceChildren()
    c.removeAttribute('t')
    if (value === '') return
    const make = (name, text) => Object.assign(doc.createElementNS(NS, name), text === undefined ? {} : { textContent: text })
    if (typeof value === 'number') return c.append(make('v', value))
    c.setAttribute('t', 'inlineStr')
    const is = make('is'); is.append(make('t', value)); c.append(is)
  }
  put('AB5', MONTHS_EN[month - 1]); put('AB7', year)
  const total = {}
  for (const r of [...SERVICE_ROWS, ...OTHER_ROWS]) total[r] = 0
  for (let d = 1; d <= 31; d++) {
    const L = columnLetter(d + 2), day = days[d - 1]
    put(L + 11, day ? d : '')
    for (const r of [...SERVICE_ROWS, ...OTHER_ROWS]) put(L + r, day && r === day.row ? 1 : '')
    if (day) total[day.row]++
    put(L + 19, day && day.row < 20 ? 1 : 0); put(L + 24, day && day.row > 20 ? 1 : 0); put(L + 26, day ? day.code : '')
  }
  const sum = rows => rows.reduce((n, r) => { put('AH' + r, total[r]); return n + total[r] }, 0)
  const service = sum(SERVICE_ROWS), other = sum(OTHER_ROWS)
  put('AH19', service); put('AH24', other); put('AH25', service + other)
  if (service + other !== days.length) throw Error('totals do not add up')

  const added = addSickLeaveCode(w, put)
  zip.file(SHEET, new XMLSerializer().serializeToString(doc))
  const book = await w.xml('xl/workbook.xml'), calc = tags(book, 'calcPr')[0]
  if (calc) calc.setAttribute('fullCalcOnLoad', '1')
  if (added) for (const d of tags(book, 'definedName')) if (d.getAttribute('name') === '_xlnm.Print_Area') d.textContent = d.textContent.replace(/\$(\d+)$/, (_, r) => '$' + (+r + 1))
  zip.file('xl/workbook.xml', new XMLSerializer().serializeToString(book))
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}
