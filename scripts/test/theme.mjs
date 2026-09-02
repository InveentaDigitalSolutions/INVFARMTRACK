/**
 * Does switching the theme actually repaint the 3D scene?
 *
 *   VITE_DATAVERSE_URL= npx vite build --mode development
 *   node scripts/test/theme.mjs
 *
 * Written after the sky dome kept the palette it was first built with: its
 * material was memoised on `[sunUp]` while the body read `dark`, so going
 * dark → light left a night sky over a day scene until something else forced
 * a rebuild. Santiago saw it as "the colours don't work in light mode".
 *
 * A unit test cannot see this and neither can a single screenshot — the first
 * frame of either theme is correct. What is wrong is the *transition*. So:
 * shoot light, toggle to dark, toggle back, and require that the two light
 * frames match. Any material memoised without `dark` in its deps fails here.
 */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { inflateSync } from 'node:zlib'

/**
 * Just enough PNG to compare two screenshots — Playwright writes 8-bit RGBA,
 * non-interlaced, so the five filter types are the whole job. Decoding here
 * rather than adding a dependency for one comparison.
 */
function decodePng(buf) {
  let pos = 8, width = 0, height = 0
  const idat = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.toString('ascii', pos + 4, pos + 8)
    const data = buf.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4)
      if (data[8] !== 8) throw new Error(`expected 8-bit, got ${data[8]}`)
      if (data[12] !== 0) throw new Error('interlaced PNG not supported')
    } else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    pos += 12 + len
  }
  const raw = inflateSync(Buffer.concat(idat))
  const bpp = 4, stride = width * bpp
  const out = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0
      const b = y > 0 ? out[(y - 1) * stride + x] : 0
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0
      let v = line[x]
      if (filter === 1) v += a
      else if (filter === 2) v += b
      else if (filter === 3) v += (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      out[y * stride + x] = v & 0xff
    }
  }
  return { width, height, data: out }
}

/*
 * The build has to be demo-mode. Built against Dataverse the preview has no
 * session, reads no beds, and the 3D tab never mounts a canvas — which used to
 * surface as an unexplained 15s locator timeout rather than as the setup
 * mistake it is. Same trap the deploy check exists for, from the other side.
 */
{
  const { readdirSync, readFileSync } = await import('node:fs')
  const { join } = await import('node:path')
  const js = readdirSync('dist/assets').filter((f) => f.endsWith('.js'))
  const dataverse = js.some((f) => /BUILD_TARGET:dataverse/.test(readFileSync(join('dist/assets', f), 'utf8')))
  if (dataverse) {
    console.error(`
  This dist/ talks to Dataverse, so the preview has no session and no beds.
  Rebuild in demo mode first:

    VITE_DATAVERSE_URL= npx vite build --mode development
`)
    process.exit(1)
  }
}

const PORT = 4177
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: process.cwd() })
const stop = () => { try { server.kill('SIGKILL') } catch { /* already gone */ } }
process.on('exit', stop)
process.on('uncaughtException', (e) => { stop(); console.error(String(e).slice(0, 400)); process.exit(1) })
for (let i = 0; ; i++) {
  try { await fetch(`http://localhost:${PORT}/`); break } catch {
    if (i > 60) throw new Error('preview server did not start')
    await new Promise((r) => setTimeout(r, 500))
  }
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1100, height: 720 } })
page.setDefaultTimeout(15000)
const errs = []
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)) })

// Enough beds that the scene has something in it to repaint.
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' })
await page.evaluate(() => {
  localStorage.setItem('dni_theme', 'light')
  const fields = [['E3', 33], ['C3', 27], ['E1', 33], ['C1', 27]]
  const beds = []
  for (const [f, rows] of fields)
    for (let r = 1; r <= rows; r++)
      beds.push({ id: `${f}-${String(r).padStart(2, '0')}`, name: `${f}-${String(r).padStart(2, '0')}`,
                  field: f, fieldName: f, row: r, level: 0, type: 'Ground', status: 'Active', shade: 'Single' })
  localStorage.setItem('dni_beds', JSON.stringify(beds))
  localStorage.setItem('dni_fields', JSON.stringify(
    fields.map(([n, rows]) => ({ id: n, name: n, fieldName: n, rows, postLines: 9, shadehouse: 'SH-0001' }))))
})
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: 'Infrastructure' }).first().click()
await page.waitForTimeout(900)
await page.getByRole('button', { name: '3D', exact: true }).click()
await page.waitForTimeout(2600)

const canvas = page.locator('canvas').first()
const toggle = (to) => page.getByRole('button', { name: `Switch to ${to} mode` }).first()

const shoot = async () => decodePng(await canvas.screenshot())

const lightA = await shoot()
await toggle('dark').click(); await page.waitForTimeout(1800)
const darkFrame = await shoot()
await toggle('light').click(); await page.waitForTimeout(1800)
const lightB = await shoot()

/** Mean per-channel distance, 0-255. Anti-aliasing gives a point or two. */
function distance(a, b) {
  if (a.width !== b.width || a.height !== b.height) return 255
  let sum = 0
  for (let i = 0; i < a.data.length; i += 4)
    sum += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2])
  return sum / (a.data.length / 4) / 3
}

let failures = 0
const check = (label, got, ok) => {
  if (!ok) failures++
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${label.padEnd(52)} ${got}`)
}

const themesDiffer = distance(lightA, darkFrame)
const returnsHome = distance(lightA, lightB)

// Dark has to actually look different, or the toggle did nothing at all.
check('going dark repaints the scene', `mean Δ ${themesDiffer.toFixed(1)}`, themesDiffer > 12)
// And coming back has to restore what was there — this is the real assertion.
check('coming back to light restores it', `mean Δ ${returnsHome.toFixed(1)}`, returnsHome < 3)
check('no console errors while toggling', errs.length ? errs[0] : 'none', errs.length === 0)

await browser.close(); stop()
console.log(failures
  ? `\n${failures} failed — a material is memoised without \`dark\` in its deps`
  : '\nThe scene repaints both ways.')
process.exit(failures ? 1 : 0)
