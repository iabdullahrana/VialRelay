# VialRelay: Screen Redesign Prompts for Google Stitch

> Design-only document. No application code was changed.
> How to use it: paste **Section 1 (Global Design System Preamble)** at the top of every Stitch prompt, then paste the **single screen prompt** you want. Generate one screen per prompt.

---

## 0. Product Context

**VialRelay** is an inter-hospital emergency biologic borrowing and IOU clearinghouse. Hospital ER pharmacists borrow high-cost, life-saving vials (snakebite antivenom, rabies immunoglobulin, botulinum antitoxin) from nearby hospitals. They return a lot with a later expiry date afterwards. Every action is written to a tamper-evident chain-of-custody audit ledger.

**Roles**

- `PHARMACIST`: scoped to one hospital. Manages that hospital's batches, requests loans, and accepts or settles them.
- `NETWORK_ADMIN`: regional regulator. Sees all hospitals, the audit ledger, and user and hospital management.

**Domain vocabulary (use real-looking content, never lorem ipsum)**

- Biologics: Polyvalent Snake Antivenom (Equine), Human Rabies Immunoglobulin 300 IU/2mL, Botulinum Antitoxin Heptavalent, Diphtheria Antitoxin, Tetanus Immunoglobulin, Anti-D (Rho) Immunoglobulin, Digoxin Immune Fab, Scorpion Venom Antiserum.
- Hospitals: Mayo Teaching Hospital (Lahore), Services Institute Medical Center (Lahore), PIMS Tertiary Care Center (Islamabad), Holy Family Hospital (Rawalpindi), Allied Teaching Hospital (Faisalabad), Nishtar Medical Hospital (Multan).
- Lot numbers look like `VR-ASV-26101`. Loan reference codes look like `VR-2026-A3F9C1`.
- Loan statuses: `REQUESTED → ACCEPTED → IN_TRANSIT → OUTSTANDING → SETTLED`, plus `REJECTED`, `CANCELLED`, and the computed `OVERDUE`.
- Expiry statuses: `OK` (>60d), `WARNING` (≤60d), `CRITICAL` (≤14d), `EXPIRED`.

---

## 1. Global Design System Preamble (paste at the top of EVERY Stitch prompt)

```text
DESIGN SYSTEM: "APOTHECARY LEDGER 2.0"
Concept: a modern Swiss pharmaceutical label crossed with a financial ledger and a
precision medical instrument. Calm, exact, trustworthy, editorial. It must NOT look like a
generic AI SaaS template. No purple gradients, no glassmorphism blur cards, no emoji icons,
no rounded-2xl pill soup, no stock hero illustrations, no neon.

PLATFORM: responsive web app. Desktop-first at 1440px, with tablet and mobile variants.

COLOR TOKENS (Day Shift, default):
- Paper background: #F3F0E8 (warm bone). Elevated surface: #FAF8F3. Sunken surface: #EAE5D9.
- Ink (primary text): #121417. Soft ink: #2E3137. Graphite (secondary text): #5C6068.
- Hairline rules: #D8D2C4. Strong hairline: #B8B09E.
- Action color (the ONLY interactive accent): Cobalt #1E3FD8, hover #1733B2,
  tint rgba(30,63,216,0.08), glow rgba(30,63,216,0.28).
- Urgency ONLY: Vermilion #E2462A with tint rgba(226,70,42,0.09).
- Success and settled ONLY: Sage #3F7D5C with tint rgba(63,125,92,0.10).
- Caution and in-transit ONLY: Amber #9B6B18 with tint rgba(155,107,24,0.10).
- NEW subtle enhancers: a 3% paper-grain noise texture over the page background,
  a faint warm vignette at the viewport edges (#EDE7D8), and a "brass" micro-accent #B08D3C
  used only for hairline ornaments, barcode caps, and seal borders.
- Rule: about 90% of every screen is paper and ink. Color always carries meaning,
  and is never decorative.

COLOR TOKENS (Night Shift, toggled by user):
- Paper #0D0E10, elevated #14161A, sunken #1A1D22, ink #ECE8DF, graphite #8D9096,
  hairline #24262A, cobalt #6D86FF, vermilion #FF6A4D, sage #6FBF94, amber #E2B159,
  brass #C9A24D. Same layout, with soft cobalt glows instead of shadows.

TYPOGRAPHY:
- Display and headings: "Instrument Serif", large, tight letter-spacing (-0.02em),
  regular weight, italic used for emphasis words.
- UI and body: "Geist" 14px base, dense, professional-instrument feel.
- Data (lot numbers, ref codes, timestamps, units, distances): "Geist Mono",
  tabular numerals, uppercase micro-labels at 10.5px with 0.1em letter-spacing.

GEOMETRY AND LAYOUT:
- 12-column grid, generous outer margins, dense content inside.
- Border radius is 2 to 4px at most. Hierarchy comes from 1px hairline rules and
  whitespace, not boxes and heavy shadows.
- Section headers are small mono eyebrow labels above large serif titles.
- Tables: a heavy 1px ink top rule, hairline row dividers, uppercase mono column headers.

SIGNATURE COMPONENTS (reuse everywhere):
1. Status Stamp: small bordered mono uppercase tag with a leading dot, tinted by meaning.
2. Expiry Ribbon: a thin 3px bar under an expiry date that drains with time, and turns
   vermilion with a gentle pulse in the last 14 days.
3. Lot Barcode: a crisp deterministic SVG barcode with a mono caption.
4. Perforated IOU Ticket: a ticket with a dashed perforation and a tear-off counterfoil stub.
5. Custody Timeline: a vertical hairline with stamped round nodes.
6. Command Palette (Ctrl+K): a centered 560px sheet with a search input and grouped results.

MOTION PRINCIPLES (important, make it feel alive and premium):
- All easing is cubic-bezier(0.22, 1, 0.36, 1). Durations 150 to 450ms. Never bouncy or cartoonish.
- Staggered reveal on load: elements fade up 12px with 60ms stagger.
- Numbers count up on first view. Bars grow from 0. Table rows slide in.
- Hover states: hairline darkens to ink, a 2px cobalt underline slides in from the left,
  and cards lift 2px with a faint cobalt glow.
- Respect prefers-reduced-motion by disabling non-essential motion.
- Describe motion with small annotations beside the design (e.g. "on hover: ...").

APP SHELL (authenticated screens only): a 244px fixed left rail with the "VialRelay" serif
wordmark and a "BIOLOGIC CLEARINGHOUSE" mono sub-label, grouped nav
(OPERATIONS: Dashboard, Network Search, Inventory Lots, Loans & IOUs;
REGULATORY ADMIN, shown for admins only: Audit Ledger, Hospitals, Users),
the user's name and hospital at the bottom, a Day/Night toggle and a sign-out button.
The active link has a 2px cobalt left border and an elevated background.
A 52px sticky top bar holds a "Quick jump or emergency search… Ctrl+K" trigger on the
left and a mono scope label on the right ("FACILITY · LAHORE" or "SCOPE · ALL HOSPITALS").
On mobile the rail collapses to a slide-in drawer.
```

---

## 2. Screen Prompts

### Screen 1: Landing Page (`/`)

**How it works today:** Public page. A top nav has the wordmark, a Day/Night toggle, and a "Pharmacist Sign In" button (it becomes "Open Ledger" when signed in). The hero has an editorial headline, a lede, and two CTAs, next to a live "Network Telemetry" panel showing the estimated dollar value of biologics saved. This panel is fetched from `GET /public/impact`. Below it sit a 4-cell stats strip (partner hospitals, biologics tracked, units relayed, IOUs settled) and a "Protocol Preview" section with status stamps, a barcode, and 3 numbered steps.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE]

Design the PUBLIC LANDING PAGE for VialRelay at 1440px. It is an editorial, magazine-grade
hero, not a typical SaaS landing page.

LAYOUT (top to bottom):
1. Sticky slim nav (64px): serif wordmark "VialRelay" with a mono eyebrow "EMERGENCY BIOLOGIC
   CLEARINGHOUSE". On the right, a "Night Shift" toggle (sun/moon line icon + label) and a
   cobalt primary button "Pharmacist Sign In →". A hairline sits underneath.
2. HERO (two columns, 60/40, with a 1px ink rule under the whole section):
   LEFT: mono eyebrow "INTER-HOSPITAL CUSTODY & IOU PROTOCOL". Giant serif headline
   "Borrow life-saving vials tonight. *Settle lot-for-lot* tomorrow." (the italic phrase in
   cobalt, about 76px, line-height 0.98). Below it a 15.5px graphite lede paragraph (3 lines)
   about antivenom, rabies immunoglobulin and botulinum antitoxin expiring idle while an ER runs
   dry. Two buttons: primary cobalt "Enter Clearinghouse →" and an outlined "Inspect Inventory Ledger".
   RIGHT: a "LIVE NETWORK TELEMETRY" panel with a 1px ink top rule. A huge serif number
   "$26,400" (mono tabular, counts up from 0 on load) with the caption "Estimated value of
   critical biologics actively relayed instead of expiring idle". Below it a live Expiry
   Ribbon at about 70% drained in amber, and a tiny pulsing sage dot labelled "SYNCED · UTC".
3. A background hero visual: an extremely subtle monochrome network-topology line drawing
   (6 hospital nodes joined by dashed cobalt arcs) fading into the paper. It sits behind the
   right column at 6% opacity. Dashes flow slowly along the arcs.
4. STATS STRIP (4 equal cells separated by vertical hairlines, ink rule on top):
   "6 PARTNER HOSPITALS", "8 BIOLOGICS TRACKED", "22 EMERGENCY UNITS RELAYED",
   "3 IOUS SETTLED LOT-FOR-LOT". Large serif numerals with mono eyebrow labels.
5. PROTOCOL SECTION (two columns): LEFT: eyebrow "PROTOCOL PREVIEW", serif title "Every vial
   leaves a tamper-evident custody trail.", a short graphite paragraph, three Status Stamps
   (REQUESTED, IN_TRANSIT, SETTLED) and a lot barcode "VR-2026-00106".
   RIGHT: three numbered steps with mono "01 02 03" markers separated by hairlines:
   "Locate nearest expiring lot", "Reserve with PostgreSQL row locks",
   "Settle strictly with fresher stock", each with a 2-line description.
6. NEW: a horizontal marquee ticker strip between sections listing live-looking custody events
   in mono type ("LOAN_REQUESTED · Services → Mayo · 4 vials · Antivenom", "LOAN_SETTLED · PIMS ←
   Holy Family"). It scrolls slowly and pauses on hover.
7. Footer: two mono eyebrow lines, left and right.

ANIMATIONS (annotate on the design):
- Headline reveals word by word (80ms stagger), and the italic phrase gets a cobalt underline
  that draws left to right.
- The telemetry number counts up with an ease-out. The ribbon drains on first view.
- Stat numerals count up when scrolled into view. Steps fade up with stagger.
- Hero network arcs animate dashes continuously. Nodes pulse softly in turn.
- Buttons: on hover the arrow nudges 4px right and the background deepens to cobalt-hover.
- Night Shift toggle cross-fades the whole palette over 300ms with a radial wipe from the toggle.
Include both a Day Shift and a Night Shift version, plus a 390px mobile layout.
```

---

### Screen 2: Login Page (`/login`)

**How it works today:** A split screen. On the left are the wordmark and a form (email and password, validated with Zod). It shows an inline error banner and 4 "Quick Demo Autofill" chips (Network Admin, Mayo, Services, PIMS). A security footnote sits at the bottom. On the right is a hospital relay map SVG with animated dashed arcs.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE]

Design the LOGIN screen at 1440px as a split-screen, 500px / fluid.

LEFT PANEL (paper, hairline right border):
- Top row: serif "VialRelay" wordmark on the left, mono eyebrow "CLEARINGHOUSE ACCESS" on the right.
- Center column (max 380px): mono eyebrow "AUTHORIZED PERSONNEL ONLY", serif title
  "Sign in to the ledger" (about 42px), a one-line graphite subtitle about access being scoped
  to the user's hospital or regulator role.
- Form: field "WORK EMAIL" (placeholder pharma.mayo@vialrelay.org) and field "PASSWORD" with a
  show/hide eye toggle. Inputs are 38px tall, 2px radius, hairline border, and a cobalt border
  with a faint glow on focus. A full-width cobalt button "Sign in →". Include an ERROR state
  design: a vermilion-tinted banner "Invalid email or password" in mono type, and field-level
  mono vermilion error text.
- Below the form, a divider and the eyebrow "QUICK DEMO AUTOFILL (SEEDED ACCOUNTS)" with 4
  outlined chips: "Network Admin", "Mayo (Lahore)", "Services (Lahore)", "PIMS (Islamabad)".
- Footer line in mono: a shield line icon + "bcrypt cost-12 · HttpOnly refresh rotation · rate limited".

RIGHT PANEL (sunken paper #EAE5D9 with a faint grid pattern):
- Eyebrow "LIVE RELAY TOPOLOGY" and serif heading "Six tertiary hospitals linked on one
  real-time custody ledger."
- Large central illustration: an elegant monochrome SVG map of the Punjab and Islamabad region.
  Hospital nodes are ink dots with a paper center, each with a mono label ("PIMS · Islamabad",
  "Holy Family · RWP", "Allied · FSD", "Mayo / Services · LHR", "Nishtar · Multan"). Dashed cobalt
  relay arcs connect them, one vermilion arc marks an urgent transfer, and expanding cobalt
  radius rings surround Lahore.
- Bottom mono row: "ACTIVE REGION · PUNJAB & ICT" and "SYNCHRONIZED · UTC".

ANIMATIONS (annotate):
- On load the left column fades up in stagger (eyebrow, title, fields, button).
- Relay arcs continuously "flow" (marching dashes). A small glowing cobalt packet travels along
  each arc from lender to borrower every 4 seconds. Radius rings pulse outward and fade.
- Nodes scale in sequentially with 90ms stagger when the page loads.
- Clicking a demo chip: the chip flashes cobalt, then the email and password fields type
  themselves in character by character.
- Focus on an input: the label shifts to cobalt and a 2px underline sweeps in.
- Submit: the button text swaps to "Verifying credentials…" with a thin looping progress line
  along the button bottom. On error the form shakes 6px horizontally, once.
Provide Day Shift and Night Shift versions. On mobile, hide the right panel and show a slim
network-line strip above the form.
```

---

### Screen 3: Dashboard (`/dashboard`)

**How it works today:** An authenticated landing view scoped by role (`HOSPITAL` or `NETWORK`). A header shows the scope eyebrow plus "Emergency Search" and "Log Batch" buttons. A 5-cell KPI strip shows Incoming Requests, In Transit, Outstanding IOUs, Overdue IOUs, and Expiring ≤14d. The left column is a "Needs your action" table (ref code, biologic, units, status, "Ticket" button). The right column is an Expiry Heat Strip with 4 buckets (0–14d, 15–30d, 31–60d, >60d) showing units and lots. Admins also get a "Latest Custody Entries" feed.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL]

Design the DASHBOARD screen, shown for a PHARMACIST at Mayo Teaching Hospital, at 1440px.

HEADER: eyebrow "FACILITY OVERVIEW · MAYO TEACHING HOSPITAL", serif title "Clearinghouse
Dashboard" (about 46px), a subtitle line. On the right, a ghost button "Emergency Search" with a radar
line icon and a cobalt primary button "+ Log Batch".

KPI STRIP (5 cells, ink top rule, vertical hairlines between cells):
1. "INCOMING REQUESTS" 3, caption "Awaiting lender review"
2. "IN TRANSIT" 1, "Cold courier en route"
3. "OUTSTANDING IOUS" 4, "3 settled all-time"
4. "OVERDUE IOUS" 1 in vermilion, "Past replacement due date"
5. "EXPIRING ≤ 14D" 2 in vermilion, "7 unit(s) critical"
Each cell: mono eyebrow, giant serif numeral, mono caption. Add a tiny sparkline (7-day trend)
under each numeral in hairline strokes. Overdue and Expiring cells get a soft vermilion tint
and a pulsing 6px dot.

MAIN SPLIT (60/40):
LEFT, "NEEDS YOUR ACTION": serif subhead "Needs your action" and a ghost link "All loans →".
A ledger table with columns REF CODE (mono), BIOLOGIC (bold name, plus a mono sub-line
"Services ← Mayo"), UNITS (mono), STATUS (Status Stamp), and an "Ticket" outlined small button.
Show 5 rows with mixed statuses (REQUESTED cobalt, IN_TRANSIT amber, OVERDUE vermilion). Include
an empty state design ("All clear. No pending loan actions" with a sage check-in-circle line icon).
RIGHT, "EXPIRY HEAT STRIP": eyebrow, serif "457 active units", a graphite caption "Distribution
across 43 cold-chain batch lots". Four horizontal bars (labels 0–14d, 15–30d, 31–60d, >60d) coloured
vermilion, amber, cobalt, sage, with the mono value "34 u / 5 lot" at the right of each bar.
NEW: a small donut or radial gauge for "Cold-chain health %" in sage with a mono caption.
For admins, below it, "LATEST CUSTODY ENTRIES": a compact feed of 6 events
(mono action name, actor email, UTC time).

ANIMATIONS (annotate):
- KPI numerals count up from 0 with an ease-out over 900ms, staggered by 80ms. Sparklines
  draw their stroke left to right.
- Heat-strip bars grow from 0 width, staggered, with a subtle shimmer pass on completion.
- Table rows slide in from the left with 50ms stagger. Row hover: background lifts to
  elevated paper and a 2px cobalt bar slides in at the row's left edge.
- Overdue and Critical dots pulse at 1.6s. Auto-refresh indicator: a thin cobalt line sweeps along
  the top of the content area every 30s.
- Custody feed: new entries slide down from the top with a brief cobalt highlight that fades.
Provide Day Shift, Night Shift, and a 390px mobile layout (KPIs become a 2-column grid).
```

---

### Screen 4: Regional Biologic Search (`/network`)

**How it works today:** The user picks a biologic and a minimum unit count, then runs a Haversine-ranked search. A left card shows a monochrome SVG map with the origin, a radius ring, and the matched hospitals. A right list shows ranked lenders: rank number, hospital name, expiry stamp, city, distance in km, lot, units available, expiry ribbon, and a "Request Loan" button. That button opens a modal asking for units, urgency (CRITICAL, HIGH, ROUTINE) and a clinical note, plus a borrower selector for admins.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL]

Design the REGIONAL BIOLOGIC SEARCH screen, the emergency hero feature, at 1440px.

HEADER: eyebrow "EMERGENCY LOOKUP · HAVERSINE RANKING", serif title "Regional Biologic Search".

SEARCH BAR (a single row on a sunken panel with a hairline border):
select "BIOLOGIC NEEDED" (showing "Polyvalent Snake Antivenom (ASV-POLY-10ML)"), number input
"MIN UNITS" (2), and a cobalt button with a radar line icon, "Search Network".

TWO-COLUMN BODY (380px / fluid):
LEFT, a MAP CARD (elevated paper, hairline border), eyebrow "GRAYSCALE TOPOLOGY · HAVERSINE RADII":
an elegant grayscale SVG map of the region, with a subtle grid. The origin hospital is a cobalt
pin with a white center. Two concentric dashed cobalt radius rings surround it (about 40 and 85 km).
Result hospitals are ink dots, each with a mono label "Islamabad · 267.4km" and a dashed
cobalt connector line to the origin. The currently hovered lender's dot enlarges and glows.
RIGHT, the RESULTS LIST: eyebrow "4 MATCHING LOT(S) RANKED BY DISTANCE → SOONEST EXPIRY". Each row
(ink hairline above the first) holds: mono rank "#01", bold hospital name, a Status Stamp
(CRITICAL vermilion, WARNING amber, OK sage), mono meta "Lahore · 4.2 km away · LOT VR-ASV-26101 ·
**12 units avail**", a small Expiry Ribbon (about 260px wide), and at the far right a cobalt
button "Request Loan ✈". Show 4 rows. Also design the EMPTY state (a radar-sweep line illustration,
"No partner hospital holds enough stock") and the INITIAL state ("Ready to scan").

MODAL (design as a second frame): "REQUEST EMERGENCY LOAN" sheet, 500px, ink 1px border:
eyebrow "ONE-TAP IOU REQUEST", serif hospital name "Services Institute Medical Center", mono line
"LOT VR-ASV-26101 · 12 available · Exp 2027-03-14", fields UNITS REQUESTED, CLINICAL URGENCY (a
segmented control: CRITICAL ER ACTIVE in vermilion / HIGH SAME DAY in amber / ROUTINE BUFFER in
graphite), a CLINICAL JUSTIFICATION textarea with the helper text "No patient names or PII", and a
cobalt "Issue Emergency Request" button.

ANIMATIONS (annotate):
- Pressing Search: a radar sweep (a conic cobalt gradient wedge at 12% opacity) rotates once
  around the origin pin over 1.2s. Rings expand outward. Result dots then pop in
  sequentially by increasing distance, with connector lines drawing outward at the same time.
- List rows slide up in stagger. Hovering a row highlights its map dot, its connector line turns
  solid cobalt, and its distance label slides out.
- The CRITICAL stamp has a slow pulsing vermilion halo.
- The modal rises 16px with a backdrop fade. The segmented control has a sliding highlight pill.
- Submit: the button turns into a progress bar, then a sage "Ticket VR-2026-A3F9C1 issued" check
  morphs into the loan ticket page.
Provide Day Shift and Night Shift, plus a mobile layout where the map collapses into a
horizontally scrollable distance chip bar above the list.
```

---

### Screen 5: Inventory Batch Ledger (`/inventory`)

**How it works today:** A filterable, server-paginated table of biologic lots. The header has "Emergency Search" and "Log Biologic Batch". The filter bar has a debounced search, a biologic select, and a sort select. Expiry chips ("All lots", "≤14d Critical", "≤30d", "≤60d") and a reset chip follow. The table columns are Biologic (with category and storage temperature), Lot, Hospital, Available/Reserved, Expiry Ribbon, Status stamp, and an "Inspect" button. It also shows skeleton, empty, and error states plus pagination.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL]

Design the INVENTORY BATCH LEDGER screen at 1440px.

HEADER: eyebrow "INVENTORY · BIOLOGIC BATCHES", serif title "Batch Ledger", subtitle about monitoring
expiration horizons, cold-chain units, and reserved allocations. Right: an outlined "Emergency
Search" button and a cobalt "+ Log Biologic Batch" button.

SUMMARY MINI-STRIP (new): 4 compact mono stats above the filters: "43 LOTS", "457 UNITS",
"7 EXPIRING ≤14D" (vermilion), "58 RESERVED".

FILTER BAR: a search input with a magnifier icon ("Search lot number, biologic, or hospital…"), a
"All biologics" select, and a "Soonest expiry first" sort select. Below it, a row of chips:
"ALL LOTS" (active = solid ink fill), "≤ 14D CRITICAL" (active = solid vermilion), "≤ 30D", "≤ 60D",
and a ghost "Reset filters" chip.

LEDGER TABLE (heavy 1px ink top rule). Columns:
BIOLOGIC (bold name plus mono sub-line "ANTIVENOM · 2°C to 8°C"), LOT NUMBER (mono),
HOSPITAL (name plus mono city), AVAILABLE / RESERVED (bold "12" plus muted "/ 4 res"), EXPIRY HORIZON
(an Expiry Ribbon with the date and "9d left" in vermilion), STATUS (Status Stamp), LABEL (an outlined
"Inspect" button). Show 10 dense rows with a mix of statuses. The last column shows a tiny vial
glyph that fills proportionally to stock. Rows under 14 days have a faint vermilion-tint left edge.
Include: a loading SKELETON state (shimmering rows), an EMPTY state ("No biologic batches match
these filters" plus a "Clear filters" button), an ERROR state with "Retry request", and a pagination
bar "SHOWING 1–12 OF 43 RECORDS · PAGE 1 / 4" with Prev and Next buttons.

ANIMATIONS (annotate):
- Rows stagger-slide in (40ms each). Expiry ribbons drain from full to their value.
- Chip toggle: the active fill wipes in from the left. Changing a filter cross-fades the table
  body with a 2px cobalt top-line loader sweeping across the table.
- Row hover: the background lifts, the "Inspect" button turns solid ink, and a barcode sliver
  slides out from the right edge of the row.
- Critical ribbons breathe (opacity 0.7 to 1) every 1.8s.
- The search input expands its width by 40px on focus with a cobalt underline.
Provide Day Shift, Night Shift, and a mobile card-list variant (each row becomes a stacked label card).
```

---

### Screen 6: Add / Edit Biologic Batch (`/inventory/new` and `/inventory/:id/edit`)

**How it works today:** A validated form (React Hook Form + Zod). Fields are Biologic Product (disabled when editing), Hospital Facility (admins only, create only), Manufacturer Lot Number, Expiration Date, Units Available, and Cold-Chain Storage Bay. Duplicate-lot `409` errors map onto the lot field. The page has a back link plus Save and Cancel buttons.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL]

Design the LOG NEW BIOLOGIC BATCH form screen at 1440px, plus the EDIT variant. It should feel like
filling in a real pharmaceutical intake label.

LAYOUT: two columns. Left (about 640px) is the form. Right (about 360px) is a sticky LIVE LABEL PREVIEW
card.

LEFT:
- Back link "← Back to inventory ledger". Eyebrow "INVENTORY · INTAKE", serif title "Log new biologic
  batch", and the subtitle "Every creation and stock adjustment is committed inside a PostgreSQL
  transaction with an atomic audit record."
- Form fields, 38px, mono uppercase labels:
  BIOLOGIC PRODUCT (select, "Polyvalent Snake Antivenom (ASV-POLY-10ML)"),
  HOSPITAL FACILITY (admin only select), MANUFACTURER LOT NUMBER (mono input, placeholder VR-ASV-26901),
  EXPIRATION DATE (a mono date input with a calendar icon), UNITS AVAILABLE (a number stepper with
  − and + buttons), COLD-CHAIN STORAGE BAY (mono, placeholder COLD-A2).
- Show a validation state: the lot number in vermilion with "Lot VR-ASV-26901 already exists for this
  biologic at the selected hospital" (the server 409 case), and the units field showing "Units cannot be
  negative".
- Actions: cobalt "Save / Create batch" with a save icon, and a ghost "Cancel".
RIGHT, LIVE LABEL PREVIEW: a miniature Swiss vial label that updates as the user types: the biologic
name in serif, the lot in mono, a mini Expiry Ribbon, the units count, a storage bay chip and a
generated barcode. A warning-state variant: if the expiry is within 14 days, show a vermilion "CRITICAL
EXPIRY" stamp.

ANIMATIONS (annotate):
- Fields cascade in. Focusing a field draws a cobalt underline from left to right and lifts its mono
  label by 2px.
- Typing in the lot field regenerates the barcode bar by bar with a quick wipe. The date field
  recalculates the Expiry Ribbon live, which slides to the new fill.
- The units stepper bounces its digit (a 120ms slide up or down) on each change.
- Validation errors fade down with a 120ms shake on the field border.
- Save button: it becomes a progress state, then a sage checkmark draws itself (stroke animation),
  and the screen cross-fades into the label detail card.
Provide the Create and Edit variants (the Edit variant has the biologic field locked with a small
lock icon), in Day and Night Shift, plus a mobile layout (the preview becomes a collapsible card
at the top).
```

---

### Screen 7: Batch Label Card / Details (`/inventory/:id`)

**How it works today:** A hairline-framed Swiss vial label. The header shows the drug code and category, the generic name in serif, a description, and an expiry stamp. A 3×2 grid holds Lot Number, Storage Temp, Storage Bay, Available Units, Reserved (Loans), and Custodian Facility. Below sit an Expiry Horizon ribbon and a footer with a barcode plus role-aware actions: "Request Emergency Loan" (for other hospitals' lots), "Edit Lot", and "Delete" (with inline confirm).

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL]

Design the BATCH LABEL CARD detail screen at 1440px. It is a hero object: a beautiful pharmaceutical
vial label, as if photographed on a lab bench.

TOP: ghost "← Back to inventory ledger".

THE LABEL CARD (max width 820px, 1px ink border, elevated paper, 2px radius, a faint paper-grain
texture and a subtle brass micro-border inset 6px):
- HEADER: mono eyebrow "ASV-POLY-10ML · ANTIVENOM", a big serif title "Polyvalent Snake Antivenom
  (Equine)", a graphite description line. At the top right, a Status Stamp "CRITICAL" (vermilion).
- SPEC GRID, 3 columns × 2 rows with hairline dividers: LOT NUMBER "VR-ASV-26101", STORAGE TEMP "2°C to
  8°C", STORAGE BAY "COLD-A2", AVAILABLE UNITS "12 vial(s)", RESERVED (LOANS) "4 vial(s)",
  CUSTODIAN FACILITY "Mayo Teaching Hospital".
- EXPIRY HORIZON band: a wide Expiry Ribbon with the dates "2027-01-03" and "9d left".
- NEW: a stock gauge, a row of 16 tiny vial glyphs where 12 are filled in ink, 4 are hatched (reserved),
  and the rest outlined (capacity).
- FOOTER: a left-aligned lot barcode (220px) with a caption, and on the right the buttons:
  cobalt "Request Emergency Loan →" (shown to other hospitals), outlined "✎ Edit Lot", and a red-outlined
  "Delete". Design the DELETE CONFIRM state where the button swaps inline to "Confirm Delete" plus "Cancel".
- Add an ownership variant: when the viewer owns the lot, the primary button is "Edit Lot".
- Below the card: a small "AUDIT TRAIL FOR THIS LOT" list with 3 mono entries (BATCH_CREATED,
  BATCH_UPDATED with a before/after diff chip "units 14 → 12").

ANIMATIONS (annotate):
- On enter the card "settles" onto the page: it rises 16px with a very slight 1.5° tilt that
  straightens, and a soft shadow grows under it.
- The spec grid cells reveal left to right with a typewriter-style mono value fill-in.
- The Expiry Ribbon drains. The vial glyphs fill one by one with a liquid-rise effect (50ms stagger).
- The barcode draws in from left to right. A subtle holographic brass sheen sweeps diagonally across
  the label once.
- A critical stamp gets a slow vermilion halo pulse. Hovering the card tilts it by up to 2° in 3D
  following the cursor (with a subtle glare).
Provide Day and Night Shift, and a 390px mobile version (the grid becomes 2 columns).
```

---

### Screen 8: Emergency Loans & IOUs Board (`/loans`)

**How it works today:** A page with direction chips (All, Incoming "We Lend", Outgoing "We Borrow") and a view toggle between a Kanban board and a Ledger table. The Kanban has 5 columns (REQUESTED, ACCEPTED, IN TRANSIT, OUTSTANDING, SETTLED). Cards show the ref code, a status stamp, the drug name, and the units and cities. The table shows Ref, Biologic, Borrower ← Lender, Units, Due Date, Status, and an Open button.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL]

Design the LOANS & IOUs BOARD screen at 1440px, in the Kanban view, plus a table view.

HEADER: eyebrow "WORKFLOW · CUSTODY & SETTLEMENT", serif title "Emergency Loans & IOUs". Right:
a segmented toggle [ Kanban | Ledger ] and a cobalt "New Loan Request" button with a radar icon.

DIRECTION CHIPS: "ALL LOANS" (active), "INCOMING (WE LEND)", "OUTGOING (WE BORROW)". At the
right, a mono counter "12 ACTIVE · 3 SETTLED".

KANBAN BOARD: 5 columns on a horizontally scrollable grid, each with a 2px ink top rule: REQUESTED,
ACCEPTED, IN TRANSIT, OUTSTANDING, SETTLED. Column header: mono eyebrow plus a count badge.
Cards (elevated paper, hairline border, 2px radius): top row mono ref "VR-2026-A3F9C1" plus a Status
Stamp, a bold biologic name, a mono sub-line "4 unit(s) · Lahore ← Islamabad", and a tiny urgency
bar on the left edge (CRITICAL vermilion, HIGH amber, ROUTINE graphite). Overdue cards get a
vermilion "OVERDUE" stamp and a clock icon. Empty columns show a dashed outline "— Empty —".
Add a thin "flow arrows" connector between column headers.

LEDGER TABLE VIEW (second frame): columns REF CODE, BIOLOGIC, BORROWER ← LENDER, UNITS, DUE DATE, STATUS,
TICKET (Open button). Add pagination.

ANIMATIONS (annotate):
- Switching Kanban and Ledger: a shared-element transition where cards morph into table rows.
- Cards enter column by column (cascade), each rising 10px. Hover: the card lifts 3px, shows a cobalt
  edge and reveals a quick-peek strip (lot, due date).
- Status progress: a micro progress dots row on each card (● ● ● ○ ○) with the current step pulsing.
- A card whose status changes animates sliding to the next column with a cobalt trail.
- Direction chip change: cards not matching fade to 30% then collapse out.
Provide Day and Night Shift, and a mobile version with a column picker (swipe between columns).
```

---

### Screen 9: Loan Detail, Perforated IOU Ticket (`/loans/:id`)

**How it works today:** A signature ticket. The main panel shows the "Emergency Biologic Promissory Ticket" eyebrow, the drug name, the source lot and expiry, a status stamp, a 2×2 detail grid (borrowing hospital, lending hospital, clinical urgency, clinical note), and an optional rejection banner and settlement confirmation block. Lifecycle buttons depend on role and state: Accept & Reserve, Reject (reason input), Mark Dispatched, Confirm Cold-Chain Receipt, Settle with Replacement Lot (a form with lot, expiry, units returned, and notes), and Cancel Request. A right "counterfoil stub" shows the ref code, units owed, due date, and a barcode. It tears away and shows a SETTLED seal when settled. Below the ticket is a vertical Chain-of-Custody Timeline with action names, UTC times, roles, and metadata JSON.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL]

Design the LOAN DETAIL screen, the "Perforated IOU Ticket", at 1440px. This is the product's
showpiece. Design 3 frames: (A) an OUTSTANDING loan, (B) a REQUESTED loan with the lender's action
buttons, (C) a SETTLED loan with the stub torn away.

TOP: ghost "← Back to loans board".

THE TICKET (a two-part object, max width 960px; the main body is about 700px and the stub about 240px):
- A dashed vertical perforation separates the parts, with semicircular "bite" notches cut out at the
  top and bottom of the perforation line.
- MAIN BODY (elevated paper, 1px ink border, a subtle brass inner border, paper grain):
  mono eyebrow "EMERGENCY BIOLOGIC PROMISSORY TICKET", serif title "Polyvalent Snake Antivenom (Equine)",
  mono line "SOURCE LOT VR-ASV-26101 · EXP 2027-03-14", a Status Stamp at the top right.
  A 2×2 detail grid: BORROWING HOSPITAL "Services Institute Medical Center / Lahore", LENDING HOSPITAL
  "Mayo Teaching Hospital / Lahore", CLINICAL URGENCY "CRITICAL" (vermilion), CLINICAL NOTE (graphite).
  Add a LIFECYCLE PROGRESS RAIL above the grid: 5 nodes (Requested → Accepted → In Transit →
  Outstanding → Settled), completed nodes filled in cobalt, the current node pulsing.
  The ACTION ROW depends on the frame:
  (A) a sage-outlined "Settle with Replacement Lot", and an expanded settle form with REPLACEMENT LOT #,
      REPLACEMENT EXPIRY (helper "Must expire strictly after 2027-03-14"), UNITS RETURNED (≥ 4),
      INSPECTION NOTES, then "Confirm Settlement".
  (B) cobalt "✔ Accept & Reserve", vermilion-outlined "✖ Reject" (with an expandable reason input),
      and a ghost "Cancel request".
  (C) a sage confirmation block "REPLACEMENT SETTLEMENT CONFIRMED · LOT VR-REPL-901 · 4 unit(s) · EXP 2028-09-01".
- STUB (sunken paper): eyebrow "COUNTERFOIL STUB", mono ref "VR-2026-A3F9C1", an enormous serif "4",
  a mono caption "vial(s) owed", DUE DATE "2027-01-03", and a barcode at the bottom.
  In frame (C) the stub is physically torn away: shifted 12px down-right, rotated 2°, with a jagged
  torn edge, and a green rotated "SETTLED" rubber-stamp seal over it.

CHAIN-OF-CUSTODY TIMELINE below (eyebrow "TAMPER-EVIDENT AUDIT LEDGER", serif title "Chain-of-custody
timeline"): a vertical hairline with round nodes (cobalt, sage for settled, vermilion for rejected or
cancelled). Each entry shows a mono action "LOAN_ACCEPTED", a UTC timestamp, "ROLE · PHARMACIST", and a
collapsible sanitized metadata JSON block in a sunken mono panel.

ANIMATIONS (annotate, make these special):
- On enter, the ticket unfolds like a paper slip: it scales from 0.96 and rotateX(-8deg) to 0 with a
  soft shadow.
- The lifecycle rail fills progressively with a cobalt line travelling between nodes.
- Accept: a "lock" glyph animates over the units number, with the label "Reserving stock… row locked".
- Dispatch: a tiny courier icon travels along the rail from node 2 to node 3.
- SETTLE (hero animation): the perforation line glows cobalt, the stub tears away along the dashed line
  (it detaches with a 400ms rotate and slide), and a sage SETTLED seal stamps down with a quick scale
  from 1.6 to 1 plus a tiny shake and ink-splatter micro-particles. A confetti-free, elegant moment.
- Timeline nodes pop in sequentially as the page loads, and the connecting line draws downward.
- Buttons have a press state (scale 0.98). Destructive confirm has a 2-step slide-to-confirm affordance.
Provide Day and Night Shift, and a mobile layout where the stub stacks below the body with a horizontal
perforation.
```

---

### Screen 10: Chain-of-Custody Audit Ledger (`/admin/audit`, admin only)

**How it works today:** Admin only. It has an actor search, an action select (LOAN_* and BATCH_* events), an entity-type select (EmergencyLoan, BiologicBatch), and a reset button. The table shows a chevron, a UTC timestamp, the action, the actor (name and role), the entity type, and a truncated record ID. Clicking a row expands a sanitized metadata JSON block with the IP address. It paginates 20 rows per page.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL, ADMIN NAV VISIBLE]

Design the AUDIT LEDGER screen, for the NETWORK_ADMIN regulator, at 1440px. It should read like a
forensic, regulator-grade ledger.

HEADER: eyebrow "REGULATORY ADMIN · APPEND-ONLY", serif title "Chain-of-Custody Audit Ledger", subtitle
about the immutable server-side record where credentials, tokens and unauthorized rejections are
excluded by design. Add a right-aligned lock badge "WRITE-ONCE · NO UPDATE / DELETE API".

INTEGRITY STRIP (new): 4 mono stats: "1,284 ENTRIES", "7 ACTORS (24H)", "0 TAMPER FLAGS" in sage with a
shield-check icon, "LAST ENTRY 00:41:07 UTC".

FILTER BAR: an actor search ("Filter by actor email or name…"), an action select (All actions,
LOAN_REQUESTED, LOAN_ACCEPTED, LOAN_REJECTED, LOAN_DISPATCHED, LOAN_RECEIVED, LOAN_CANCELLED, LOAN_SETTLED,
BATCH_CREATED, BATCH_UPDATED, BATCH_DELETED), an entity select, a date-range picker, and a "Reset" button.
Under the filters, small colour-coded action chips act as quick filters.

LEDGER TABLE (dense, mono-heavy): chevron, TIMESTAMP (UTC) like "2026-12-24 22:41:07", ACTION (mono bold
with a coloured left tick: cobalt for requests, amber for transit, sage for settled, vermilion for
reject or cancel or delete), ACTOR (name plus mono role chip), ENTITY (mono), RECORD ID (mono "3f9a21c8…"
with a copy icon). Design the EXPANDED ROW: a sunken panel with the eyebrow "SANITIZED METADATA &
BEFORE/AFTER DIFF · IP 41.0.x.x" and a syntax-highlighted JSON block with a side-by-side BEFORE (vermilion
tint) and AFTER (sage tint) diff for BATCH_UPDATED. Include a "View full custody chain →" link, and also
design an entity chain-of-custody side drawer that slides in from the right with a vertical timeline.
Include pagination plus empty and loading states.

ANIMATIONS (annotate):
- The "write-once" lock icon does a tiny latch-click animation on load. Integrity numbers count up.
- New entries stream in live: they drop in at the top with a cobalt highlight that fades over 2s and
  a "NEW" micro-tag.
- Row expand: the height animates smoothly, JSON tokens fade in line by line, and the diff highlights
  sweep in. The chevron rotates 90°.
- The drawer slides over with a backdrop dim and its timeline draws downward.
- Hovering an action cell shows a tooltip with a plain-English description.
Provide Day and Night Shift (Night Shift looks great as a terminal-like ledger).
```

---

### Screen 11: Partner Hospitals Directory (`/admin/hospitals`, admin only)

**How it works today:** An admin table of hospitals with a search box, a "+ Add Hospital" button, and a "Register hospital" modal. The modal fields are name, license, city, address, lat, lng, and phone. Columns are Hospital (name plus phone), License #, City, Coordinates, Status, and a Deactivate button. Deactivation is blocked with a `409` if open loans exist.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL, ADMIN NAV VISIBLE]

Design the PARTNER HOSPITALS DIRECTORY screen, for the NETWORK_ADMIN, at 1440px.

HEADER: eyebrow "REGULATORY ADMIN · FACILITIES", serif title "Partner Hospitals", subtitle about
registering verified tertiary-care pharmacies and the rule that deactivation is blocked while open
emergency loans exist. A cobalt "+ Add Hospital" button.

SPLIT VIEW (60/40):
LEFT: a search input ("Search hospital name, city, or license…") and a dense ledger table:
HOSPITAL (bold name and mono phone), LICENSE # (mono "PK-PB-LHR-001"), CITY, COORDINATES (mono
"31.571, 74.317"), STATUS (a sage ACTIVE or grey INACTIVE stamp), ACTION (a vermilion-outlined
"Deactivate" button). Show 6 rows.
RIGHT: a sticky MAP + DETAIL card. A grayscale map with all six hospital pins; the selected row is
highlighted, with a cobalt ring. A summary panel for the selected hospital shows "Active loans 2",
"Lots held 9", "Pharmacists 1", and a distance matrix mini-list ("→ Islamabad 267 km").

MODAL (second frame) "Register hospital": fields FACILITY NAME, LICENSE NUMBER, CITY, ADDRESS, LATITUDE,
LONGITUDE (with a "pick on map" button), EMERGENCY DESK PHONE, plus Cancel and a cobalt "Register".
Add a third frame showing the 409 DEACTIVATION BLOCKED toast: a vermilion-edged toast "Cannot
deactivate hospital while it has 2 open emergency loan(s)" and a link "View open loans".

ANIMATIONS (annotate):
- Table rows stagger in. Selecting a row pans the map smoothly, the pin drops with a bounce-free
  ease, and a radius ring ripples outward.
- The modal rises with a backdrop fade. Latitude and longitude fields update a live pin preview on a
  mini map.
- Deactivate: a 2-step inline confirm. On success the row's status stamp morphs from sage to grey and
  the row dims. On a 409 block the button shakes and the toast slides in from the bottom right.
- Toasts have a countdown line along the bottom edge.
Provide Day and Night Shift, and a mobile card list.
```

---

### Screen 12: Accounts & Roles (`/admin/users`, admin only)

**How it works today:** An admin table with search and a "Provision User" button. The columns are Name, Email, Role (stamp), Hospital (or "All facilities"), Status, and an Activate/Deactivate button. A modal creates an account (full name, email, password ≥8, role select, hospital select shown for pharmacists only).

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE + APP SHELL, ADMIN NAV VISIBLE]

Design the ACCOUNTS & ROLES screen, for the NETWORK_ADMIN, at 1440px.

HEADER: eyebrow "REGULATORY ADMIN · ACCESS CONTROL", serif title "Accounts & Roles", subtitle about
provisioning pharmacist accounts scoped to a partner hospital or granting NETWORK_ADMIN regulator
clearance. A cobalt "+ Provision User" button.

ROLE SUMMARY ROW (new): three compact cards, "NETWORK ADMINS 1", "PHARMACISTS 6", "INACTIVE 0", each with
a tiny distribution bar. Beside them, a legend explaining the permission matrix: a small mono table
with ✓ and – marks (Admin: all hospitals, audit ledger, user management; Pharmacist: own hospital
batches and loans only).

TABLE: a search input, and columns NAME (bold, with an avatar monogram circle in ink and paper), EMAIL (mono),
ROLE (a Status Stamp, NETWORK ADMIN in cobalt, PHARMACIST in sage), HOSPITAL (name, or the muted "All
facilities"), LAST LOGIN (mono relative time, "2h ago"), STATUS (ACTIVE or INACTIVE stamp), ACTION (a
red-outlined "Deactivate" or a sage-outlined "Activate" small button). Show 7 seeded rows
(admin@vialrelay.org and six pharmacists).

MODAL "Provision account" (second frame): FULL NAME, WORK EMAIL, INITIAL PASSWORD (min 8 characters,
with a strength meter in four segments and show/hide), ROLE (a segmented control PHARMACIST /
NETWORK_ADMIN), ASSIGNED HOSPITAL (appears only for PHARMACIST, a select with hospital and city). A helper
note: "Passwords are hashed with bcrypt (cost 12). Refresh sessions are revoked on deactivation".
Cancel and a cobalt "Create Account".

ANIMATIONS (annotate):
- Rows stagger in. Avatar monograms scale in with a 200ms delay. Summary bars grow.
- Role segmented control: a sliding highlight pill. Choosing PHARMACIST makes the hospital select
  expand down with a height and fade animation, and NETWORK_ADMIN collapses it.
- The password strength meter fills segment by segment as the user types, shifting from vermilion
  to amber to sage.
- Deactivate: the row's stamp flips like a split-flap (a 3D flip) from ACTIVE to INACTIVE, and a toast
  says "Refresh sessions revoked".
Provide Day and Night Shift, and a mobile card list.
```

---

### Screen 13: Global Command Palette (overlay, `Ctrl+K`)

**How it works today:** An overlay that opens on Ctrl/Cmd+K or by clicking the top-bar trigger. It has a search input, an ESC hint, and a grouped command list: Quick, Navigate, Action, and Admin (admin-only commands). Choosing a command navigates to its route.

**Stitch prompt:**

```text
[PASTE GLOBAL PREAMBLE HERE]

Design the COMMAND PALETTE overlay (Ctrl+K), shown over a dimmed, blurred-lightly dashboard at
1440px.

SHEET: centered, 560px wide, 14vh from the top, elevated paper, 1px ink border, 2px radius, a subtle large
soft shadow. A backdrop of ink at 45% opacity.
- Input row (48px): a magnifier icon, placeholder "Find antivenom, jump to loans, audit ledger…", and a
  mono "ESC" key cap on the right.
- Grouped results with sticky mono group eyebrows, QUICK ("Emergency network search (find antivenom
  near me)" with a radar icon), NAVIGATE (Dashboard overview, Biologic batch inventory, Emergency loans &
  IOUs), ACTION ("Log new biologic batch" with a plus icon), ADMIN (Chain-of-custody audit trail,
  Partner hospitals directory, Pharmacist & admin accounts). Each row has an icon, a label, a right-aligned
  group tag, and a keyboard shortcut chip (G then D, G then I, G then L). The highlighted row has an
  elevated background and a 2px cobalt left bar.
- NEW: a "Recent" group and a live inline result type, e.g. typing "VR-2026" shows matching loan
  refs with status stamps, and typing "antivenom" shows matching lots with expiry mini-ribbons and a
  preview pane on the right (a split palette).
- Footer hint row in mono: "↑↓ navigate · ↵ select · ESC close".
- Design an EMPTY state ("No matching ledger command") as well.

ANIMATIONS (annotate):
- Opens with a 180ms scale 0.97 → 1 and a fade, with the backdrop dimming at the same time.
  The input glows with a cobalt underline.
- Results filter live. Matching characters in labels are highlighted in cobalt. Rows re-flow with a
  60ms layout transition. The active row highlight slides smoothly between rows (a shared highlight
  element) instead of jumping.
- Selecting a command makes the sheet shrink and fade while the destination page transitions in.
Provide Day and Night Shift.
```

---

## 3. Cross-Screen Motion & Polish Checklist (apply to all Stitch exports)

| Area             | Enhancement                                                                             |
| :--------------- | :-------------------------------------------------------------------------------------- |
| Page transitions | A 220ms fade plus 8px rise. The sidebar stays fixed, and only the content swaps.        |
| Number counters  | All KPI and stat numerals count up once, on first view only.                            |
| Skeletons        | A paper-toned shimmer, with the skeleton's geometry matching the final layout.          |
| Toasts           | A bottom-right stack with a 3px left color bar, a countdown line, and swipe to dismiss. |
| Theme toggle     | A radial color-wipe from the toggle button over 300ms.                                  |
| Buttons          | Hover brightens one step. Active scales 0.98. Primary arrows nudge 4px.                 |
| Focus rings      | A 2px cobalt ring with a 2px offset on every interactive element (WCAG AA).             |
| Critical urgency | One shared "breathing" pulse (1.6s) on every vermilion dot, stamp, and ribbon.          |
| Reduced motion   | All motion collapses to simple opacity fades.                                           |
| Responsive       | Rail → drawer at ≤900px. Tables → stacked label cards. KPI strip → a 2-column grid.     |

## 4. Suggested Order to Generate in Stitch

1. Login → Landing (sets the brand feel)
2. Dashboard → Inventory Ledger → Batch Label Card (core look)
3. Network Search → Loans Board → **IOU Ticket** (the showpiece)
4. Audit Ledger → Hospitals → Users → Command Palette
