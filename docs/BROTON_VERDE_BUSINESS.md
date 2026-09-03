# Broton Verde — the business

A description of what the nursery does and how it works, written as the
reference behind Digital Nursery Intelligence.

Everything here is drawn from the app's data model, the topographic survey it
was built against, and the decisions recorded in `BACKLOG.md`. Where a figure
is measured it says so; where something is not yet known, it says that instead
of guessing. Commercial figures — volumes, prices, customer names — are
deliberately absent: they live in the nursery's own records, not in a
description of the trade.

---

## In one paragraph

Broton Verde is an ornamental plant nursery in El Olvido, Santa Cruz de Yojoa,
Honduras. It grows tropical foliage under shade cloth and sells **cuttings**,
not finished plants — material that leaves the nursery unrooted and is rooted
on by the buyer. Its customers are propagators and growers abroad, so
everything it produces is an export, and today every consignment goes by air.
The business is therefore a continuous one: beds are planted in waves, cut
repeatedly over a productive life, and the cut material is graded, boxed and
flown out against orders placed weeks ahead.

---

## The site

| | |
|---|---|
| Location | El Olvido, Santa Cruz de Yojoa, Honduras |
| Position | 14.9786° N, 87.9531° W |
| Elevation | 564 m above sea level |
| Time zone | UTC−6 year-round — Honduras keeps no summer time |

The position is converted from the control monument printed on the topographic
survey, not taken from a map search. It matters because the growing model is
driven by light, and light depends on exactly where the sun is.

**The beds do not run north–south.** They run **N17.8° W**, resolved from the
bed grid on the survey sheet. At this latitude that is enough to shift the
morning and afternoon shade pattern across a bed, which is why the orientation
is recorded rather than assumed.

Being inside the tropics has one consequence worth stating: from late April to
mid-August the midday sun passes **north** of overhead, so shadows swing right
through the compass twice a year. Day length varies only between about 11.1 and
12.9 hours.

---

## The growing structure

One shadehouse, divided into four fields by two roads that cross at its centre.

| Field | Position | Ground beds | Bed width | Bed length | Post lines |
|---|---|---|---|---|---|
| E3 | north-west | 33 | 1.20 m | 37.20 m | 9 |
| C3 | north-east | 27 | 1.80 m | 37.20 m | 10 |
| E1 | south-west | 33 | 1.20 m | 37.20 m | 9 |
| C1 | south-east | 27 | 1.80 m | 37.20 m | 10 |

**120 ground beds** in total. The E fields carry narrower beds than the C
fields, which is why bed count and bed area are different questions.

Above the ground beds run **19 lines of posts**, each carrying cables that hold
**hanging baskets** — a second, much coarser grid, since one cable spans three
or four beds. Baskets sit at **level 1 and level 2**. Level 3 is the irrigation
line and never holds a bed, which is a rule the app enforces rather than a
convention it hopes for.

So a bed identifier means one of two things:

- `E3-01` — a **ground** bed: field, then row number.
- `E1-05-02` — a **basket** row: field, post line, level. This is *not* near
  ground bed `E1-05`; the two grids are unrelated.

### Shade

The house is covered in **65 % shade netting**, and layers multiply rather than
add:

| Cover | Light transmitted | Clear-day light at the equinox |
|---|---|---|
| Open sky | 100 % | ≈ 52 mol/m²/day |
| Single | 35 % | ≈ 18 mol/m²/day |
| Double | 12.25 % | ≈ 6.4 mol/m²/day |
| Triple | 4.29 % | ≈ 2.2 mol/m²/day |

That is a factor of **eight** between the lightest and darkest beds in the same
house — far larger than the seasonal swing (about 30 %) or the terrain (1–4 %).
Which cloth a bed sits under is the single biggest thing separating two beds of
the same variety.

---

## What is grown and sold

The catalogue holds tropical foliage varieties — the genera a cuttings exporter
works in, grown for leaf rather than flower.

A **product** is not simply a variety. It is a variety at a size, in a form:

- **Product type** — `URC` (unrooted cutting) or `RC` (rooted cutting).
- **Cutting type** — `L&E` (leaf and eye), `E` (eye), `Bulbs`, `Tips`.

Only **L&E** is sold today. The others exist in the model so the range can grow
without the data having to be rebuilt.

A size is not cosmetic: a Large and a Petit cutting of the same variety differ
by roughly two and a half times in how many fit a box, so size belongs to the
product definition rather than to the packing note.

### Growth

Each variety carries its own **phenology** — plants per bed, weeks to first
harvest, and how many productive weeks follow. Most varieties are grown to
**8 leaves**; some to 3. This is a property of the variety, not of the season.

Growth is counted in **light, not calendar days**. The entered weeks are
converted into the light they imply, and then back into a date using the light
that actually fell — so a planting made into the darker half of the year takes
longer on its own, without anybody having to say so.

---

## How the year runs

1. **Plant.** Beds are planted in waves through a season, named by year and half
   (`2026-S2`). A bed carries one variety at a time.
2. **Grow and tend.** Irrigation, fertilisation and treatments are recorded
   against the bed, so the history of a crop is the history of its bed.
3. **Prune and cut.** A productive bed is cut repeatedly, not harvested once.
   Every cut is attributed to the bed it came from, which is how output is
   traced back to variety, field and shade level.
4. **Count.** Beds are counted week by week — ISO weeks — to give the honest
   number of what is actually standing, against a pruning estimate that is a
   forecast.
5. **Pack.** Cuttings are graded and boxed. Each box records the bed it was cut
   from, so a consignment can be traced to the ground.
6. **Ship.** Consignments move against an air waybill to an airport of
   destination. Sea freight exists in the model; nothing has moved that way yet.
7. **Invoice and collect.** See below.

---

## Selling and getting paid

**Customers** are propagators and growers abroad. Orders are placed ahead of
the cut, which is why supply and demand are compared *per variety, per week* —
a shortfall in week 40 cannot be covered by a surplus in week 44.

**Pricing** is per plant, and resolves from the most specific row that applies:
variety, customer, port and product — and, in future, size. Where no price
applies, the correct answer is that there is no price, not a default.

**Two currencies.** Prices are quoted in **US dollars**; costs are incurred in
**lempira**. The reference rate is Banco Central de Honduras's, held with its
history so that a receivable raised in March can be valued at the rate of its
own date rather than today's.

**Tax.** Honduran ISV is **15 %**. Exports are normally zero-rated, and the
invoice layout carries a line for an exonerated subtotal.

**Fiscal numbering.** Honduran invoicing runs on a **CAI** — an authorisation
issued by SAR carrying a fixed correlative range and an expiry date. Numbers
must be issued strictly in order, and an invoice raised against an exhausted or
expired range is not valid. The app allocates every number as a record of which
number, when, and against which document.

**Customs.** Cuttings fall under HS heading **0602** (live plants, cuttings and
slips); bulbs, tubers and corms fall under **0601**, whether rooted or not.

---

## What makes this business unusual to model

Four things, each of which shaped the software:

1. **A bed is the unit of everything.** Production, cost, light, history and
   traceability all hang off the bed. A box that cannot name its bed has lost
   the thread.
2. **Two grids in one house.** Ground beds and basket rows are numbered on
   unrelated systems that happen to share field names.
3. **Light, not time, drives growth.** Two beds planted the same day under
   different cloth are not the same crop, and the difference is a factor of
   eight, not a rounding.
4. **The cut is repeated, not final.** A bed is an asset that yields for a
   defined productive life, so "how much is standing" and "how much was cut" are
   different questions, both of which have to be answerable weekly.

---

## What this document does not claim

Customer names, volumes, prices, cost structure and headcount are the nursery's
own commercial information and are not recorded here. The variety list, the
fiscal authorisation and the phenology figures live in Dataverse and are the
authority on themselves — this document describes the shape of the business,
not its current numbers.
