/**
 * One way to write money. Run: npm run test:money
 */
import { money, moneyShort, count } from '../../src/services/money.ts'

let failures = 0
const eq = (label: string, got: unknown, want: unknown) => {
  const pass = JSON.stringify(got) === JSON.stringify(want)
  if (!pass) failures++
  console.log(`  ${pass ? 'ok  ' : 'FAIL'} ${label.padEnd(58)} ${JSON.stringify(got)}${pass ? '' : ` want ${JSON.stringify(want)}`}`)
}

eq('dollars carry their cents', money(4210, 'USD'), '$4,210.00')
eq('lempira carry theirs too', money(31420, 'HNL'), 'L 31,420.00')
// The bug this replaces: `L ${n.toLocaleString()}` dropped the cents on four
// of the five Accounting tiles, so the row disagreed with itself.
eq('a fractional amount is not rounded away', money(1284.5, 'HNL'), 'L 1,284.50')
eq('zero is still written in full', money(0, 'USD'), '$0.00')
eq('a debt reads as negative, not as a bracket', money(-90.25, 'USD'), '-$90.25')
eq('USD is the default', money(12), '$12.00')

// A figure the app could not work out is not a figure of zero.
eq('an unknown amount is a dash', money(NaN, 'USD'), '—')
eq('so is an infinite one', money(Infinity, 'HNL'), '—')
eq('and an unknown count', count(NaN), '—')

eq('a tile drops the cents', moneyShort(4210.44, 'USD'), '$4,210')
eq('and shortens the millions', moneyShort(1_240_000, 'HNL'), 'L 1.2M')
eq('just under a million stays long', moneyShort(999_400, 'USD'), '$999,400')
eq('counts are grouped, never rounded', count(12480), '12,480')

console.log(failures ? `\n${failures} failed` : '\nall good — money reads the same everywhere')
process.exit(failures ? 1 : 0)
