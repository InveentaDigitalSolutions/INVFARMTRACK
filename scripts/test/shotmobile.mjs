/** The app at phone width, so mobile can be judged rather than assumed. */
import { chromium, devices } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const PORT = 4198
const OUT = process.argv[2] ?? 'shots-mobile'
mkdirSync(OUT, { recursive: true })
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: process.cwd() })
const stop = () => { try { server.kill('SIGKILL') } catch {} }
process.on('exit', stop)
for (let i = 0; ; i++) { try { await fetch(`http://localhost:${PORT}/`); break } catch { if (i>40) throw new Error('no server'); await new Promise(r=>setTimeout(r,400)) } }
const browser = await chromium.launch()
const ctx = await browser.newContext({ ...devices['iPhone 13'] })
const page = await ctx.newPage()
page.setDefaultTimeout(12000)
const errs = []
page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0,120)) })
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
// Does the page scroll sideways? That is the first thing mobile gets wrong.
/**
 * Which elements run past the right edge — and, of those, which are a real
 * problem. Content inside something with `overflow-x: auto` is reachable by
 * scrolling and is fine; content clipped by an `overflow: hidden` ancestor, or
 * spilling out of the page itself, is not.
 */
const overflow = await page.evaluate(() => {
  const scrollable = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const ox = getComputedStyle(p).overflowX
      if (ox === 'auto' || ox === 'scroll') return true
      if (ox === 'hidden') return false
    }
    return false
  }
  // Shapes inside an <svg> are governed by its viewBox, and every <svg> has
  // `overflow: hidden` by default — so walking up from a <rect> stopped at the
  // svg and called it stranded. That reported the whole shadehouse plan as
  // broken when its container scrolls perfectly well. Judge the <svg>, not its
  // contents.
  const past = [...document.querySelectorAll('body *')]
    .filter((el) => !el.ownerSVGElement)
    .filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.right > window.innerWidth + 2
    })
  const describe = (el) =>
    `${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).split(' ').filter(Boolean).slice(0, 3).join('.')}` +
    ` → ${Math.round(el.getBoundingClientRect().right)}px`
  return {
    docWidth: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    stranded: past.filter((el) => !scrollable(el)).slice(0, 12).map(describe),
    reachableByScrolling: past.filter(scrollable).length,
  }
})
console.log(JSON.stringify(overflow, null, 2))
await page.screenshot({ path: `${OUT}/01-dashboard.png`, fullPage: false })
for (const label of ['Production', 'Accounting']) {
  try {
    await page.getByRole('button', { name: label, exact: true }).first().click({ timeout: 5000 })
    await page.waitForTimeout(1400)
    await page.screenshot({ path: `${OUT}/${label.toLowerCase()}.png` })
  } catch (e) { console.log('could not reach', label, String(e).slice(0,120)) }
}
console.log('errors:', errs.length ? errs.slice(0,4) : 'none')
await browser.close(); stop()
