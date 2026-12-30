# TRACE: six features before launch

Six additions, in four stages, with a stop after each one. Talk to me in Spanish and show me screenshots. I judge results visually.

## Rules for everything

1. **My data is untouchable.** Existing trades, accounts, notes, settings and payouts must load exactly as before. You may add *optional* fields to `Trade` and `PropFirmAccount`, and create new persisted stores. Never rename, remove or reinterpret an existing field, change a persist key, or bump a version without asking me.
2. Work on a new branch, `feature/pre-launch`, created from `redesign/noche`. Never commit to or push `main`. Don't push any branch until I say so.
3. Follow the Noche system that is already built: tokens, `components/noche/*`, `Reveal`, `CountUp`, `PageTransition`, `Modal`. No new visual style.
4. Everything must read well in **the three looks** (Noche, Niebla, Cristal), in Spanish and English, at 1440px and 390px. No green. Money positive is blue, negative is red.
5. Every feature needs its empty state and must hold up with 0, 1 and several hundred trades.
6. No fake data. If something can't be calculated, say what is missing instead of showing a guess.
7. The only new dependency allowed is the video muxer in Stage 2.
8. Don't put anything behind Pro. I'll decide that later. The free plan's monthly trade limit still applies to Quick Log.

Before starting, read `src/store/propFirmStore.ts`, `tradeStore.ts`, `dailyFlowStore.ts`, `settingsStore.ts`, `src/layouts/AppLayout.tsx`, `src/layouts/sections.ts`, `src/components/noche/*`, `src/components/PnLCard/*`, `src/components/Modals/PnLCardModal.tsx`, `AddTradeModal.tsx` and `src/utils/domImage.ts`. If the code contradicts this document, tell me before improvising.

---

# Stage 1: Payout ready and Hide PnL

## 1A. Payout ready

Each **funded** account answers one question at a glance: can I ask for a payout, and if not, what is missing?

**Rules, entered by the user.** Firms change payout rules often and they vary by plan, so TRACE must never invent them. Add an optional `payoutRules` object to `PropFirmAccount`. Every field is optional and a missing one is simply not checked:

- `minWinningDays` and `minWinningDayProfit` (a day only counts if it made at least this much)
- `minTradingDays`
- `consistencyPct` (best day as a maximum share of the profit in the cycle)
- `minCycleProfit`
- `minProfitToKeep` (cushion that must stay in the account)
- `minPayout`, `maxPayout`
- `maxPctOfProfit`

The form is short, in plain language, with one example under each field. It opens from the account card, the account detail page and the add or edit account modals. If another account from the same firm already has rules, offer "Copiar reglas de…". Existing fields `consistencyRule` and `minDays` belong to the evaluation: you may offer them as a suggestion, but never apply them silently.

**Calculation.** One pure function, `computePayoutStatus(account, trades, today)`, next to `computeAccountStatus`:

- Uses only trades from the account's **current funded phase**, through the existing `effectivePhaseId`.
- A cycle starts when the account was funded, or on the day after the last recorded payout. Winning days, trading days and consistency count within the cycle.
- Group by `trade.date` and sum the day's net PnL before deciding if the day counts.
- Profit still in the account = PnL of the funded phase minus the **gross** amount of payouts recorded in that phase.
- Estimated amount = that profit minus the cushion, limited by `maxPctOfProfit` and `maxPayout`, never negative. If it is below `minPayout`, the account isn't ready.
- Consistency: if the best day is too big, also return how much more profit is needed for it to fit (`bestDay / pct − cycleProfit`). With a cycle profit of zero or less, consistency isn't met.
- Returns `no_rules`, `not_yet` or `ready`, plus each requirement with what I have, what I need and whether it is met.

`computeAccountStatus` doesn't subtract payouts, so the drawdown room may be wrong after one. Don't change it now. Check it, then explain to me in Spanish with a numeric example what happens and how you would fix it.

**Where it shows:**

- **Account card in Prop Firms and on the Dashboard:** one line. "Listo para cobrar · unos €1,240", "Te faltan 2 días ganadores", "Te faltan €310 para cumplir la consistencia", or "Añade las reglas de payout". Show the most important missing thing, and "y 1 más" if there are others.
- **Account detail:** a "Próximo payout" card with every requirement as a row and progress bar, the estimate, and the "Registrar payout" button that already exists.
- **Prop Firms, top:** "Puedes pedir payout en 2 cuentas", only when it is true.
- When an account becomes ready, highlight it **once**, using the existing `celebrate`. Not on every load.

Always include a small line: "Según las reglas que has puesto. Confírmalo con tu firma." Evaluation, blown and expired accounts never show payout status.

**Test the function with at least these cases:** no rules, day exactly at the minimum, winning and losing trades on the same day adding up to a losing day, one huge day breaking consistency, a payout in the middle, trades from the evaluation, negative PnL, and several accounts sharing one grouped trade.

## 1B. Hide PnL

An eye button in the top bar, also in the command palette and with the key `P` when nobody is typing. It hides all money in the app so I can record content.

- Replace amounts with `••••`, keeping currency symbol and width reasonably stable. Don't use blur: it can be read or reversed in a video.
- Hide: PnL, balances, costs, payouts, drawdown room, chart axis labels and tooltips, calendar cells, embedded notebook tables, insight sentences containing money, toasts, document titles and `aria-label`s.
- Keep visible: win rate, profit factor, R, percentages, streaks, TRACE Score, trade counts and the colours.
- The TRACE Score and percentages must not have the account's money next to them in a tooltip.
- Do it **centrally**: one persisted store (`trace-privacy`) read by the shared formatters and `CountUp`. Then search for every place that formats money on its own (`fmtMoney`, `fmtCompact`, `currencySymbol`, `toLocaleString`, Recharts formatters, `insightEngine`, `recapImage`) and route it through. Components must update instantly when toggled.
- Text the user wrote (notes) isn't altered. Inputs being edited show their value, but the amount is hidden in lists.
- PnL Cards and exports aren't masked, because those are made on purpose. The card preview shows only after a tap while hiding is on.
- The state applies **before the first paint**. If I reload while recording, no number can flash.

Check it by turning it on and searching the text of every route, in both languages, for a currency symbol next to a digit.

**Stop.** Show me Prop Firms, an account in each state, and the Dashboard with money visible and hidden.

---

# Stage 2: PnL Card as video

Today cards export as PNG only. Add "Vídeo" beside "Imagen" in the PnL Card window.

**What it looks like.** Five seconds, 30 fps, no sound, for both existing formats at native size. The card appears calmly, the PnL counts up to its value with the same ease as `CountUp`, the remaining details come in one after another, and everything holds still for at least the last two seconds. **The last frame must match the PNG** of that same card. All six designs work, for wins and losses, and the designs themselves don't change.

**Optional curve.** A switch, "Mostrar mi curva del mes", draws the real cumulative PnL of that month up to this trade, with no amounts on it. Available only with five or more trades that month. It needs a well-placed spot in each design; if a design has no good spot, don't offer it there. Never draw an invented price line for a trade.

**How to build it:**

- Don't rasterise the whole DOM on every frame; it is far too slow. Use the existing `nodeToPngBlob` to produce a few transparent layers once (background, hero number area, details), and compose them on a canvas. Draw the changing number on the canvas with the same font, size, weight, spacing, colour and position measured from the real card. Wait for `document.fonts.load` first.
- Every frame is a pure function of its time, `drawFrame(ctx, t)`. The live preview and the export use the same function.
- Encode with WebCodecs to **MP4, H.264**, which is what Instagram and TikTok accept, using a maintained MP4 muxer. Check which one is current and its licence before installing it, and load it only when the user exports.
- Check support with `VideoEncoder.isConfigSupported`. If H.264 isn't available, try `MediaRecorder` with MP4. If that isn't either, say so clearly and offer the image. Never hand over a WebM pretending it will work on Instagram.
- Dimensions must be even. Show real progress and allow cancelling. Release frames, bitmaps and object URLs.
- On phones use the system share sheet with the file. If the browser needs a fresh tap to share, show a "Compartir" button once the video is ready.

With reduced motion the preview shows the final frame, but exporting still works.

**Check:** export the six designs in both formats, open each file, confirm duration, size and codec with `ffprobe` if available, and extract frames at 0, 1, 2 and 5 seconds. Compare the last one with the PNG. Tell me how long an export takes and on which browsers you could really test it.

**Stop.** Show me the frames and leave me two example videos that I can open.

---

# Stage 3: Quick Log and the day panel

## 3A. Quick Log

Log a trade in under five seconds and finish it later.

- One line: asset, Long or Short, result, Enter. It remembers the last asset, direction and account. Date and time are now. Session is worked out from the time, in the same way the app already does it or, if it doesn't, from the market's own time zone.
- It also accepts text such as `NQ long 250` or `ES s -180`. Show how it was understood **before** saving. If it's unclear, ask; never guess the sign.
- Opens from an arrow beside "+ Trade", from the command palette and with the key `Q` when nobody is typing. On phones it is a bottom sheet with a numeric keyboard and a visible plus/minus button.
- Multi-account selection uses the same logic as the full modal. Reuse `addTrade`; don't create a second way of saving trades.
- Add an optional `needsDetails?: true` to `Trade`. These trades show a discreet "Completar" mark in lists and in Daily Flow's recap. Opening one goes to the existing edit form, and saving it removes the mark.
- **Important:** `emotionalState` and `isPlanBased` are mandatory today, so a quick trade would save values that I never gave. While `needsDetails` is set, exclude the trade from psychology, plan-followed, setup and error statistics, and from those parts of the TRACE Score. It does count for PnL, win rate, calendar, streaks and accounts. Find every place that reads those fields.
- After saving: a toast with "Deshacer" and "Completar".

## 3B. Day panel

A panel on the right, open from any screen, for keeping my plan in sight while I trade.

1. **Sessions:** Asia, London and New York, which is open now, and a countdown to the next open or close. Use `Asia/Tokyo` 9:00 to 15:30, `Europe/London` 8:00 to 16:30 and `America/New_York` 9:30 to 16:00 through `Intl` time zones, so summer time is always right even in the weeks when Europe and the US differ. Closed at weekends. Say that holidays aren't included.
2. **Today's plan:** pre-market notes, checklist and discipline rules from `dailyFlowStore`. Ticking something here is the same as ticking it in Daily Flow. No duplicated state.
3. **Today:** result, number of trades, and room to my daily loss limit. If I reach the limit, a calm red notice. It doesn't block anything.
4. **Latest five trades**, each opening its detail.

- Closed by default, remembers its state, toggles from a top-bar button and the key `D`.
- From 1600px it docks and the content makes room without jumping. Below that it opens over the content without darkening it. On phones it is a bottom sheet.
- One `backdrop-filter` for the whole panel. The clock updates only its own text, once per second, and stops when the panel is closed or the tab is hidden.
- Respects Hide PnL.

Add `P`, `Q` and `D` to the shortcuts help.

**Stop** and show me both.

---

# Stage 4: Strategy pages

A setup is only a label today. Give each one its own page.

**Route:** `/strategies`, plus `/strategies/:id`, beside Notebook with the segmented control "Notebook | Estrategias". Add it to `sections.ts`, the command palette and the title system.

**Data.** A new store, `trace-strategies`: `id`, `setup` (the exact text used in `Trade.setup`), description, rules, markets, sessions, images and up to six example trades. Images go through the existing `imageStore`, not localStorage.

- The strategies shown are the union of `settings.setups` and setups found in trades. One without a page still appears, with its numbers and "Escribir reglas". Don't create records until the user writes something.
- Match by trimmed text, ignoring capitals, and show the most used spelling. Don't rewrite existing trades to unify them.
- Renaming is a clear action: it says how many trades, filters and note tables will change, updates them all together, and can be undone.
- Deleting a strategy page never deletes or changes trades.

**List:** cards with name, net PnL, win rate, trades and a small real curve. Sort by result, use or name.

**Detail:**

1. Name, description and editable rules.
2. Net PnL, win rate, profit factor, average R and number of trades, using the existing calculation functions.
3. Cumulative curve for this setup.
4. When it works best: session, weekday and hour. With fewer than 10 trades in total, or fewer than 5 in a group, say "Aún hay pocas operaciones" and don't draw conclusions.
5. Following the plan against not following it, from `isPlanBased` and the Daily Flow recap grades.
6. Good and bad examples: pick trades, see their screenshots and notes.
7. All its trades, through the existing list with the filter applied.

The setup name becomes a link to its page in trade detail and in Reportes. In the add trade window, choosing a setup with rules shows them in a small foldable list for reference. They aren't required.

**Stop** and show me the list, a strategy with plenty of data, one with 3 trades and an empty one.

---

# At the end of every stage

1. Type check, lint for the files you touched, and build pass.
2. Test in the real app with Playwright, using seeded data in a separate profile, never mine. 1440 and 390, the three looks, both languages.
3. **Look at the screenshots yourself** and fix what is wrong before showing me.
4. Add, edit, delete and undo a trade, reload, and check that everything persists. Load a copy of data saved before your changes and confirm that nothing differs.
5. Add new keys to the export and "delete my data" functions in Settings, if those exist.
6. Commit with a clear message and note what is done and pending in `design/pre-launch/PROGRESS.md`.

If something doesn't work or you couldn't test it, say so plainly.

Start with Stage 1.
