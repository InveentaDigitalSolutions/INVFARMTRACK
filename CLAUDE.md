# INV FarmTrack — how to work on this repo

Digital Nursery Intelligence for **Broton Verde**, an ornamental plant nursery
in El Olvido, Santa Cruz de Yojoa, Honduras. They export unrooted cuttings,
today entirely by air.

This is a **Power Apps code app** — React 19 + Vite + Tailwind + TypeScript,
deployed with the `@microsoft/power-apps` SDK. It is **not** a canvas app:
never reach for the canvas-authoring MCP here.

---

## The one trap that has already broken production

`hostingMode()` reads `VITE_DATAVERSE_URL` **at build time**. Unset, the app
silently falls back to the browser's local storage: every screen renders and
every table is empty. A demo-mode build was deployed once and the nursery lost
sight of all its data until it was noticed.

The screenshot harnesses build in demo mode **on purpose**
(`VITE_DATAVERSE_URL= npx vite build --mode development`), so `dist/` is
frequently not shippable. Never push what happens to be lying there.

```
npm run deploy      # build → check the target → check the sandbox → push
```

Use that, not `npx power-apps push` on its own. `npm run check-build` alone
tells you what the current `dist/` would talk to. The running app prints
`[build] BUILD_TARGET:dataverse` in the console for the same reason.

## Before shipping anything

```
npm test                        # ~25 plain tsx scripts, no framework
npm run test:smoke              # opens all 11 modules in a browser, fails on console errors
npm run test:rows               # deleting a row deletes THAT row (browser)
npm run test:sandbox            # nothing in the bundle reaches an external host
npm run dataverse:check-reads   # every table the app reads is mapped and enabled
npm run dataverse:check-columns # every displayed column exists in its binding
npm run dataverse:check-writes  # every save handler reaches a store
```

Tests are ordinary scripts under `scripts/test/`. They print what they checked
in the nursery's language, not `expect().toBe()`. New behaviour gets one.

## Looking at the 3D view

A layout is visual; unit tests pass on visibly wrong scenes. The harnesses take
real screenshots:

```
VITE_DATAVERSE_URL= npx vite build --mode development   # required first
NOSHADE=1 CLIP=1 node scripts/test/shot3d.mjs out.png
```

Flags: `TERRAIN SUN SUNHOUR ZOOM ZOOMOUT ORBIT TILT PICK DARK NOSHADE CLIP FULL PLAN`.
Turn **Shade off** before judging lighting — the cloth is on by default and its
panels look exactly like missing shadows. Rebuild for production afterwards.

## Dataverse

Schema source of truth is `dataverse/farmtrack.dataverse.schema.json`.

```
node scripts/dataverse/apply-schema.mjs --dry-run   # then without --dry-run
npm run dataverse:rowtypes && npm run dataverse:choices && npm run dataverse:docs
```

Re-run the dry run afterwards and confirm it reports nothing outstanding —
grepping the apply output has hidden a missed column before.

Three ways it will mislead you:

- **`$top` and paging are mutually exclusive.** `$top=5000` returns 5,000 rows
  and no next link, which reads as the whole table. Page with
  `Prefer: odata.maxpagesize` and follow `@odata.nextLink`.
- **A failed read is not an empty table.** `page.value ?? []` turns a 404 into
  "nothing there yet". Check `res.ok` and throw.
- **Entity set names are guessed by Dataverse and cannot be changed later**
  (`bv_Holiday` → `bv_holidaies`). Set `entitySetName` in the schema up front.

A new table must also be registered with the code app:

```
npx power-apps add-data-source --non-interactive -a dataverse -t bv_<logicalname> -u <org url>
```

— the **logical** name, not the entity set.

## The design system

Navy and lime, Inter over Playfair, on sand. Four rules hold it together, and
each replaced a version of the same drift — a component styled in isolation
that quietly disagreed with the rest of the app.

- **One face for figures: Inter with `tabular-nums`.** The same number used to
  be set three ways — Playfair on a hero tile, Inter on a standard one,
  monospace all through Accounting — and a KPI row put all three side by side.
  `font-display` (Playfair) is now for page titles and the insight headline
  only; it is a display face, and a figure that changes every refresh is not
  display copy. Monospace is for **identifiers** — box ids, barcodes, invoice
  and CAI numbers, bed names, account numbers — never for quantities.
- **Money goes through `services/money.ts`.** `money()` always writes two
  decimals; `moneyShort()` drops them for a tile. Never mix the two in one row:
  the Accounting KPI strip read `$0.00` beside `L 0` for exactly that reason.
  A figure the app could not work out renders as an em dash, not as zero.
- **Cards have three tiers** (`Card`'s `tier` prop): `raised` — one per page at
  most, the thing the page is about; `plain` — the default; `quiet` — grouped
  rows, a hairline and no box, because a list of things is not a stack of
  objects. Spending border, fill, radius and shadow uniformly flattens the page.
- **Lime marks state, never decoration.** The active nav rail, the active tab's
  underline, a hero sparkline's endpoint, a focus ring. Semantic colour is a
  separate system: green, amber and red mean something, and `StatCard`'s `tone`
  is the only way to reach them — never colour a card for variety.

Empty panels use `EmptyState`: a mark, what is missing, why, and the screen
that ends it. They used to be a grey sentence centred in a 180px box, and five
of them stacked made an un-entered nursery look broken rather than new.

## Themes and phones

- **The theme is the app's, not the machine's.** `src/index.css` registers
  `@custom-variant dark (&:where(.dark, .dark *))`. Without it Tailwind v4's
  stock `dark:` compiles to `@media (prefers-color-scheme: dark)` and every
  `dark:` utility silently follows the OS while `App.tsx` paints `.dark` on
  `<html>` — which is how the 3D view came to wear night colours in light mode.
  `npm run check-theme` reads the built CSS and fails on any
  `prefers-color-scheme` rule; it runs inside `npm run deploy`.
- **A material that reads `dark` needs `dark` in its deps.** `npm run test:theme`
  toggles dark and back and requires the two light frames to match. Nothing else
  catches this: the first frame of either theme is correct, and it is the
  *transition* that is wrong.
- **Look at it on a phone.** `node scripts/test/shotmobile.mjs <dir>` renders at
  390 px, screenshots, and lists every element running past the viewport. It
  ignores anything inside an `<svg>` — every svg has `overflow: hidden`, so
  walking up from a `<rect>` reports a scrollable diagram as stranded.
- **`useIsMobile` reads the viewport synchronously.** Starting at `false` and
  correcting in an effect gave a phone one desktop frame, and the sidebar's
  default was read during it — so the drawer opened over the content on launch.
- A page header reserves the drawer button's corner with `pl-12 md:pl-0`.
  `App.tsx` floats that button at top-left over whatever the page puts there.

## Rules learned the hard way

- **Act on rows by id, never by position.** A list can reload between the click
  and the confirmation, and Dataverse does not promise a stable order. See
  `withoutPending` / `withEdited` in `src/hooks/useFormModal.ts`.
- **Say when a write fails.** A row that leaves the screen and returns on the
  next read looks like a dead button. `useRecords` reports refusals and checks
  that deletes actually took.
- **Comments explain why, not what** — and especially what went wrong before,
  because the next person will otherwise undo the fix.
- The customer's own words beat any document. A shared PDF or spec is additive
  detail; it never overrides working code or what Santiago says on the phone.

## What is open

`BACKLOG.md`, grouped by whether an item needs a decision, a build, or data
entered. Keep it current; it is what the nursery reads.

## If you are running in the cloud

A cloud session has the code and nothing else: no `.env.local`, no Power
Platform auth, no `pac`, no BCH key. So you can read, edit, run `npm test` and
open a PR — you **cannot** build in Dataverse mode, deploy, or touch DEV data.
Do not try, and do not leave a demo-mode `dist/` behind. Say plainly in the PR
that it is unverified against the live app.
