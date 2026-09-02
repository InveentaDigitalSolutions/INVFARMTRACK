/**
 * The app owns the theme, not the laptop.
 *
 * App.tsx paints `.dark` on <html> and the sidebar has a toggle, but Tailwind
 * v4's stock `dark:` variant compiles to `@media (prefers-color-scheme: dark)`.
 * With no `@custom-variant dark` registered the two disagreed: on a Mac set to
 * dark appearance, the app in LIGHT mode still drew the 3D view's weather chip,
 * compass and layer chips in night colours over a daylight scene. Santiago saw
 * it as "the colours don't work in light mode", and it survived a design pass,
 * a smoke test and 33 unit tests because none of them read the built CSS.
 *
 * So read the built CSS. A `prefers-color-scheme` rule in this app's bundle
 * means a `dark:` utility has gone back to following the OS.
 *
 *   npm run check-theme        (after a build)
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = 'dist/assets'
let sheets
try {
  sheets = readdirSync(dir).filter((f) => f.endsWith('.css'))
} catch {
  console.error('\n  No dist/assets — run a build first.\n')
  process.exit(1)
}
if (sheets.length === 0) {
  console.error('\n  No stylesheet in dist/assets — did the build succeed?\n')
  process.exit(1)
}

let offenders = 0
for (const sheet of sheets) {
  const css = readFileSync(join(dir, sheet), 'utf8')
  const hits = css.match(/@media\s*\([^)]*prefers-color-scheme[^)]*\)/g) ?? []
  if (hits.length) {
    offenders += hits.length
    console.error(`  ${sheet}: ${hits.length} rule(s) keyed to the OS — ${hits[0]}`)
  }
}

if (offenders) {
  console.error(`
  ${offenders} rule(s) follow prefers-color-scheme.

  Register the class variant in src/index.css so \`dark:\` follows the app:
    @custom-variant dark (&:where(.dark, .dark *));
`)
  process.exit(1)
}

console.log(`\n  ${sheets.length} stylesheet(s); the theme follows the app, not the OS.\n`)
