/**
 * The app with a plausible nursery in it, so layout can be judged against
 * content rather than against empty states.
 *
 * Every design call so far was made against an empty store, which flatters a
 * layout: nothing wraps, no column is too narrow, no list is long enough to
 * need a scroll. Seeds LocalStore only — it never touches Dataverse.
 *
 *   VITE_DATAVERSE_URL= npx vite build --mode development
 *   node scripts/test/shotloaded.mjs <outdir>
 */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'

const PORT = 4172
const OUT = process.argv[2] ?? 'shots-loaded'
mkdirSync(OUT, { recursive: true })
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: process.cwd() })
const stop = () => { try { server.kill('SIGKILL') } catch { /* gone */ } }
process.on('exit', stop)
for (let i = 0; ; i++) {
  try { await fetch(`http://localhost:${PORT}/`); break } catch {
    if (i > 60) throw new Error('preview server did not start')
    await new Promise((r) => setTimeout(r, 500))
  }
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
page.setDefaultTimeout(12000)
const errs = []
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)) })

await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' })
await page.evaluate(() => {
  const day = (back) => new Date(Date.now() - back * 86400000).toISOString().slice(0, 10)
  const set = (k, v) => localStorage.setItem(`dni_${k}`, JSON.stringify(v))
  const VARIETIES = ['Pothos / Golden', 'Pothos / Marble Queen', 'Philodendron / Brasil',
                     'Syngonium / White Butterfly', 'Dieffenbachia / Camille', 'Aglaonema / Red Valentine']

  const fields = [['E3', 33], ['C3', 27], ['E1', 33], ['C1', 27]]
  const postLines = { E3: 9, C3: 10, E1: 9, C1: 10 }
  const beds = []
  for (const [f, rows] of fields)
    for (let r = 1; r <= rows; r++)
      beds.push({ id: `${f}-${String(r).padStart(2, '0')}`, name: `${f}-${String(r).padStart(2, '0')}`,
                  field: f, fieldName: f, row: r, level: 0, type: 'Ground', status: 'Active',
                  shade: f.startsWith('C') ? 'Single' : (r % 4 === 0 ? 'Double' : 'Single') })
  set('beds', beds)
  set('fields', fields.map(([n, rows]) => ({ id: n, name: n, fieldName: n, rows, postLines: postLines[n], shadehouse: 'SH-0001' })))
  set('plants', VARIETIES.map((v, i) => ({ id: `pl${i}`, name: v, plantName: v, active: true })))
  set('seasons', [{ id: 's1', name: '2026-S2', startDate: day(120), endDate: day(-60) }])

  // Two thirds of the house carrying a crop, planted over the last five months.
  const plantings = beds.filter((_, i) => i % 3 !== 0).map((b, i) => ({
    id: `p${i}`, bed: b.id, plant: VARIETIES[i % VARIETIES.length], date: day(30 + (i * 3) % 140),
    qty: 3800 + (i % 9) * 260, season: '2026-S2', position: 'Whole bed', purpose: 'Production',
  }))
  set('plantings', plantings)

  // Six months of cutting, heavier lately.
  const harvest = []
  for (let d = 175; d >= 1; d -= 4) {
    const p = plantings[(d * 7) % plantings.length]
    harvest.push({ id: `h${d}`, bed: p.bed, plant: p.plant, date: day(d),
                   qty: 900 + ((d * 37) % 1400) + (d < 60 ? 700 : 0),
                   quality: ['A', 'A', 'A', 'B'][d % 4], worker: ['M. Cruz', 'J. Ramos', 'A. Flores'][d % 3] })
  }
  set('harvest', harvest)

  set('customers', [
    { id: 'c1', name: 'Groene Handel BV', country: 'Netherlands', taxId: 'NL8412', city: 'Aalsmeer' },
    { id: 'c2', name: 'Florida Foliage Inc', country: 'United States', taxId: 'US5521', city: 'Apopka' },
    { id: 'c3', name: 'Vivai Toscana Srl', country: 'Italy', taxId: 'IT9033', city: 'Pistoia' },
    { id: 'c4', name: 'Jardines del Norte', country: 'Costa Rica', taxId: 'CR2210', city: 'Alajuela' },
  ])
  set('materials', [
    { id: 'm1', code: 'DRIP-16', name: 'Drip line 16 mm', category: 'Irrigation', unit: 'm', reorderLevel: 500, lastUnitCost: 8.4, active: true },
    { id: 'm2', code: 'BOX-URC', name: 'Export box, URC', category: 'Packaging', unit: 'unit', reorderLevel: 400, lastUnitCost: 21.5, active: true },
    { id: 'm3', code: 'BSKT-25', name: 'Hanging basket 25 cm', category: 'Containers', unit: 'unit', reorderLevel: 300, lastUnitCost: 14.2, active: true },
    { id: 'm4', code: 'SHADE-65', name: 'Shade cloth 65%', category: 'Structure', unit: 'm2', reorderLevel: 200, lastUnitCost: 46.0, active: true },
    { id: 'm5', code: 'NPK-202020', name: 'NPK 20-20-20', category: 'Nutrition', unit: 'kg', reorderLevel: 60, lastUnitCost: 39.9, active: true },
  ])
  set('stockMovements', [
    { id: 'sm1', code: 'MOV-0001', date: day(38), type: 'Received', quantity: 2000, unitCost: 8.4, material: 'Drip line 16 mm' },
    { id: 'sm2', code: 'MOV-0002', date: day(30), type: 'Issued', quantity: 320, issuedTo: 'E1 replant', material: 'Drip line 16 mm' },
    { id: 'sm3', code: 'MOV-0003', date: day(21), type: 'Received', quantity: 1200, unitCost: 21.5, material: 'Export box, URC' },
    { id: 'sm4', code: 'MOV-0004', date: day(9), type: 'Issued', quantity: 260, issuedTo: 'SHP-2026-002', material: 'Export box, URC' },
    { id: 'sm5', code: 'MOV-0005', date: day(4), type: 'Received', quantity: 80, unitCost: 39.9, material: 'NPK 20-20-20' },
  ])
  set('workers', [
    { id: 'w1', name: 'M. Cruz', role: 'Cutter', hourlyRate: 48, active: true },
    { id: 'w2', name: 'J. Ramos', role: 'Crop care', hourlyRate: 52, active: true },
    { id: 'w3', name: 'A. Flores', role: 'Packing', hourlyRate: 46, active: true },
  ])
  set('tasks', [
    { id: 't1', title: 'Prune E1-04 to 8 leaves', bed: 'E1-04', type: 'Pruning', due: day(-2), assigned: 'M. Cruz', priority: 'High', status: 'Open' },
    { id: 't2', title: 'Replace drip line, C3-11', bed: 'C3-11', type: 'Maintenance', due: day(-5), assigned: 'J. Ramos', priority: 'Medium', status: 'Open' },
    { id: 't3', title: 'Foliar feed, E3 block', bed: 'E3-01', type: 'Nutrition', due: day(1), assigned: 'J. Ramos', priority: 'Medium', status: 'Done' },
    { id: 't4', title: 'Count C1 for week 37', bed: 'C1-02', type: 'Counting', due: day(-1), assigned: 'A. Flores', priority: 'High', status: 'Open' },
  ])
  set('suppliers', [
    { id: 'sp1', name: 'AgroPlásticos HN', category: 'Packaging', country: 'Honduras', active: true },
    { id: 'sp2', name: 'Riego Total', category: 'Irrigation', country: 'Honduras', active: true },
    { id: 'sp3', name: 'Nutrientes del Valle', category: 'Nutrition', country: 'Honduras', active: true },
  ])
})

await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(2600)
const labels = await page.evaluate(() =>
  [...document.querySelectorAll('nav button')].map((b) => b.textContent.trim()).filter(Boolean))
let n = 0
for (const label of labels) {
  try {
    await page.getByRole('button', { name: label, exact: true }).first().click()
    await page.waitForTimeout(1700)
    const slug = String(++n).padStart(2, '0') + '-' + label.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    await page.screenshot({ path: `${OUT}/${slug}.png` })
  } catch (e) { console.log('skip', label, String(e).slice(0, 70)) }
}
console.log('errors:', errs.length ? errs.slice(0, 5) : 'none')
await browser.close(); stop()
