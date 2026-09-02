/** Screenshot every module so the design can actually be looked at. */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const PORT = 4199
const OUT = process.argv[2] ?? 'shots'
mkdirSync(OUT, { recursive: true })
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: process.cwd() })
const stop = () => { try { server.kill('SIGKILL') } catch {} }
process.on('exit', stop)
for (let i = 0; ; i++) { try { await fetch(`http://localhost:${PORT}/`); break } catch { if (i>40) throw new Error('no server'); await new Promise(r=>setTimeout(r,400)) } }
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 })
page.setDefaultTimeout(12000)
const errs = []
page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0,140)) })
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
// Enumerate the nav buttons the sidebar actually rendered.
const labels = await page.evaluate(() =>
  [...document.querySelectorAll('nav button')].map(b => b.textContent.trim()).filter(Boolean))
console.log('nav:', labels)
let n = 0
for (const label of labels) {
  try {
    await page.getByRole('button', { name: label, exact: true }).first().click()
    await page.waitForTimeout(1600)
    const slug = String(++n).padStart(2,'0') + '-' + label.toLowerCase().replace(/[^a-z0-9]+/g,'-')
    await page.screenshot({ path: `${OUT}/${slug}.png` })
  } catch (e) { console.log('skip', label, String(e).slice(0,80)) }
}
console.log('errors:', errs.length ? errs.slice(0,5) : 'none')
await browser.close(); stop()
