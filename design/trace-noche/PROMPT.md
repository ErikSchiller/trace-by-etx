# TRACE: "Noche" redesign

You are restyling TRACE by ETX, my existing trading journal app (React 18, TypeScript, Vite, Zustand + localStorage, React Router, vanilla CSS variables, lucide-react, Recharts, @dnd-kit, react-i18next). I approved a design called **Noche**. Rebuild the look and motion of the whole app to match it, keeping every feature and all user data working as today.

This is a visual and motion redesign. It is not a rewrite.

Talk to me in Spanish. I read results visually, so show me screenshots.

## 1. The reference is the source of truth

`design/trace-noche/reference/` holds a working prototype of the approved design:

- `index.html`: all CSS, tokens, layout
- `app.js`: transitions, count-up, chart drawing, interactions
- `noche.webp`: the background scene (original artwork, free to use in production)
- `onest.woff2`: UI typeface (Onest variable, OFL)
- `syne.woff2`: used in the logo only

Before writing any code, read both source files in full and open the prototype in a browser. Screenshot all six screens at 1440x900 and 390x844. Take values from the source; don't estimate them from screenshots.

The prototype's code style (one file, innerHTML, short class names) is NOT a model to follow. Port the design into clean typed components that fit this codebase. Its numbers are sample data: never ship them.

Where this document and the prototype disagree, this document wins. Where the real app has more content than the prototype, keep the app's content and apply the prototype's style.

## 2. Hard rules

1. **Never lose user data.** Don't change Zustand store shapes, persist keys, versions or migrations. If you think you must, stop and ask me.
2. **Never remove a feature**, field, button, filter or route. If something has no obvious home in the new layout, list it and propose one.
3. **No green anywhere.** Blue means positive, long and accent. Red means negative and short. Indigo `#7861ff` is only for TRACE IA and Pro AI.
4. **Work on a branch** named `redesign/noche`. Pushing to `main` deploys to production, so never commit to or push `main`. Don't push any branch until I say so.
5. **Every visible string goes through react-i18next**, in both Spanish and English.
6. **Real data only** in the app. Every screen needs a designed empty state and must look right with zero trades, one trade and hundreds.
7. Calculations stay where they are. Reuse existing selectors and formatters for PnL, win rate, currency and dates.
8. The only new runtime dependency allowed is `motion` (import from `motion/react`). Ask before adding anything else.

## 3. Visual system

Put tokens in the existing global CSS variables file. Remap the old variable names to the new values where that is safe, so untouched components improve automatically.

```css
--ink:#f4f7fd;                      /* primary text */
--mut:#b4c0d8;                      /* secondary text on the scene */
--mut-card:#aab6ce;                 /* secondary text on glass */
--glass:rgba(11,17,34,.56);
--glass-inner:rgba(150,180,255,.09);/* controls and tiles inside a card */
--line:rgba(160,190,255,.13);       /* row separators inside cards */
--edge:rgba(190,212,255,.16);       /* 1px top highlight */
--blue-text:#6ea3ff;  --blue:#4f8fff;  --on-blue:#04112b;
--red-text:#ff7b7b;   --red:#ef4444;
--active:#f4f7fd;     --on-active:#0a1020;   /* selected pill: white with dark text */
--win-tile:rgba(79,143,255,.30);  --loss-tile:rgba(239,68,68,.26);
--radius:22px;
--shadow:0 24px 60px -20px rgba(0,4,20,.6);
--ease:cubic-bezier(.16,1,.3,1);
```

**Glass card:** `--glass` background, `backdrop-filter: blur(26px) saturate(1.35)`, radius 22px, padding 22px, `box-shadow: inset 0 1px 0 var(--edge), var(--shadow)`. No visible grey border. Never nest one glass card in another: use `--glass-inner` inside cards. Modals and popovers use `rgba(15,22,42,.95)`.

**Type:** Onest, self-hosted with `font-display: swap`, tabular numerals globally. Page title 28px/600/-0.025em. Card title 16px/600. Body 15px. Hero PnL `clamp(52px, 8.6vw, 112px)`/500/-0.05em. Never below 12px. Replace Syne and Space Grotesk everywhere except the logo, and keep the existing logo component unchanged. Sentence case; no all-caps labels.

**Controls:** pill shaped, at least 44px high for primary actions. Primary is blue with dark text; secondary is the white pill. Segmented controls are a glass capsule with a white selected pill.

**Layout:** content max-width 1240px, 32px gutters (16px on phones), 12-column grid, 14px gap. The top bar spans the full width: logo left, dock centred, "+ Trade" right.

## 4. The background

A fixed layer behind the whole app showing `noche.webp`, with a gradient overlay on the Dashboard and a flat `rgba(3,6,16,.46)` overlay on every other screen. The scene zooms and pans gently to a different offset for each section (see `CAM`, `--px`, `--py`, `--pz`), over 1.8s.

Previous attempts to change this app's background failed because opaque layers sat on top of it. So first find **every** opaque background between `<html>` and the cards (html, body, `#root`, layout wrapper, main, page containers, inline styles) and make them transparent, keeping only a dark fallback colour on `<html>`. Then prove it worked with a screenshot.

Use a `position: fixed` element, not `background-attachment: fixed`, which breaks on iOS. Preload the image. Render it once in the root layout so it never remounts on navigation.

## 5. Motion

This is what I love most about the design, so get it exactly right. Create shared pieces and use them everywhere, rather than animating each page by hand:

- **`<PageTransition>`**: the old screen fades out and moves up 8px in 200ms, then the new one enters and scroll goes to the top. Navigation must feel instant and never block a click; fast repeated tab changes must always end on the last tab clicked.
- **`<Reveal index>`**: each card enters from `opacity 0, translateY(22px), scale(.985)` over 850ms with `--ease`, staggered 60ms per card and capped at 12 steps.
- **`<CountUp value format>`**: numbers count up over 1.5s with an exponential ease-out, starting with their card's stagger. On first view they start from 0. When a value changes in place, they go from the old value to the new one. Use `requestAnimationFrame` and write to the DOM through a ref, so there is no React re-render per frame. Always finish on the exact formatted value.
- **Dock pill**: the white pill slides and resizes between items over 600ms (`layoutId` or measured position).
- **Charts**: the line draws itself over 1.7s, then its area fades in. Bars grow from their base, staggered 80ms. Rings and gauges sweep to their value. The Daily Flow radar morphs as I tap ratings.
- **Micro-interactions**: buttons lift 1px on hover and press to .97. Checkmarks draw themselves.

Known traps:

- With `AnimatePresence`, the exiting route must keep rendering the **old** page. Pass the captured `location` to `<Routes location={location} key={...}>`, or freeze the outlet. Key by section, so changing a query param or opening a note doesn't replay the page.
- Opacity, filter or transform on a wrapper breaks `backdrop-filter` and `position: fixed` in its children. Animate the cards themselves and render modals in a portal.
- Entry animations run on navigation only. They must not replay on store updates, typing, filtering or React StrictMode double effects.
- With @dnd-kit, put `Reveal` outside the sortable element so the two transforms don't fight.
- In long lists (trades, notes) animate only the first 12 rows.
- With `prefers-reduced-motion: reduce`, show final values and layouts immediately, with no movement.

## 6. Navigation

Replace the sidebar with the floating dock. On desktop, each item is an icon and the selected one also shows its label; give the others a tooltip and an `aria-label`. On phones the dock sits fixed at the bottom, respecting `env(safe-area-inset-bottom)`.

The app has more sections than the prototype. Keep every existing route and URL, and group them like this:

| Dock item | Sections, switched with a segmented control under the page title |
|---|---|
| Dashboard | Dashboard |
| Daily Flow | Daily Flow |
| Diario | Calendar, Trades, Daily Journal |
| Prop Firms | Prop Firms |
| Reportes | Reports, Progress Tracker, Simulator |
| Notebook | Notebook |
| Más (popover) | Trade Replay, PnL Cards, Brokers, TRACE IA, Settings |

The command palette (Ctrl/Cmd + K), account filter, date filter, language switch and user menu must stay reachable from the top bar or "Más". Check the router for any section I missed and tell me where you put it.

## 7. Screens

**Dashboard.** Hero: greeting, giant centred net PnL, Hoy / Semana / Mes control, one-line trade summary, with the mountain peak visible below it. Then a row of KPI cards with all current KPIs. Then, in this order: monthly calendar with Daily Flow beside it, prop firm accounts grouped by firm, then cumulative PnL, TRACE Score, progress heatmap, streaks and the rest. Keep the TRACE Score as its existing hexagonal radar, restyled, with the number counting up; don't use the prototype's arc. Global filters must affect the hero as they do today.

**Daily Flow.** Match the prototype: four-step progress, 1 to 5 ratings with live radar, animated checklist, execution grade per trade, and signing the day, which raises the streak with a count-up. Keep every current step, field and grade (A to F).

**Calendar, Trades, Journal.** Calendar tiles as in the prototype, blue for winning days and red for losing days, with weekly totals and a detail panel for the selected day. Trades keeps its filters, sorting and columns as clean rows with thin separators. Trade images still open enlarged.

**Prop Firms.** Four large totals (invested, payouts, real profit, ROI) sitting directly on the scene, then account cards with phase stepper, target bar and drawdown room. The drawdown bar turns red below 30% remaining. Keep phases, PnL reset on funding, resets, payouts, activation costs, affiliate codes and account deletion.

**Reports.** Keep all tabs and widgets. Clicking a bar or point selects it and updates the insight panel beside it with a count-up.

**Notebook.** Note list on the left, cover image and a calm writing column (max 640px) on the right. Text sits on a more solid surface, around `rgba(11,17,34,.78)`, for long reading. Keep folders, templates, properties, goals, trade tables, drag and drop and scrolling of long notes.

**Everything else** (Progress Tracker, Simulator, Trade Replay, PnL Cards page, Brokers, TRACE IA, Settings, auth and onboarding if they exist): there is no mockup for these, so apply the same system. Don't alter the designs of the six exportable PnL cards, only the page around them.

**Add trade modal.** Keep both entry modes, multi-account selection, session, emotional state, plan, errors and images. Put the result first as a very large number, then the essentials, then the rest in collapsible groups. It opens rising 40px with a slight scale over a blurred backdrop. After saving, the numbers behind it animate to their new values.

## 8. Quality bar

- Text contrast at least 4.5:1, including over the brightest snow. Darken the overlay locally if needed, without a visible box.
- Visible focus ring, full keyboard use, correct `aria-current`, `aria-pressed` and labels.
- Smooth on a normal laptop: animate only transform and opacity, lazy-load heavy routes, and avoid more than about 12 `backdrop-filter` elements on screen at once. Rows and tiles never have their own blur.
- No horizontal scroll at 390px. Touch targets at least 44px.
- No leftovers: search for old hardcoded colours, greens, old fonts and dead CSS, and clean them up.

## 9. How to work

**Phase 0, plan.** Read the codebase and the reference. Write `design/trace-noche/PLAN.md` with the routes and where each one goes, opaque layers found, components to create or reuse, and risks. Take "before" screenshots. Continue without waiting for me, unless you hit one of the "stop and ask" cases.

**Phase 1, foundation and Dashboard.** Tokens, fonts, background, dock, motion components, shared UI (Card, Button, Segmented, Modal, Input, Select, EmptyState), then the complete Dashboard. **Then stop**, show me desktop and phone screenshots next to the reference, and wait for my approval.

**Phase 2.** Daily Flow, Calendar, Trades, Journal, Add trade modal.
**Phase 3.** Prop Firms, Reports, Notebook.
**Phase 4.** All remaining screens, then a full cleanup.

At the end of every phase:

1. Run the type check, the build and any existing tests. All must pass.
2. Drive the real app with Playwright at 1440x900 and 390x844, using realistic seeded trades in a separate browser profile, never my own data. Capture screenshots, plus frames about 100, 400 and 900ms into a tab change to confirm the motion.
3. Look at the screenshots yourself, compare them with the reference, and fix what differs before showing me.
4. Test for real: add, edit and delete a trade, reload, and confirm it persists.
5. Commit with a clear message and update `PLAN.md` with what is done and what is next, so a new session can continue.

If something isn't working, say so plainly. Don't tell me a screen is finished unless you have seen it rendered.

Start with Phase 0 now.
