# Pre-launch progress

Branch `feature/pre-launch`, from `redesign/noche` (4b9faf4). Not pushed.

## Stage 1 — approved

### 1A Payout ready
- `PropFirmAccount.payoutRules` (optional, every field optional). A missing rule is not checked.
- `computePayoutStatus(account, trades, today)` in `src/store/propFirmStore.ts`. Checks: `node design/pre-launch/tests/payout.mjs`.
- Rules form: account card (line and menu), account page, add and edit account. Copy from another account of the same firm; evaluation rules are offered, never applied.
- Shown on the Prop Firms cards, the top of Prop Firms, the account page ("Próximo payout") and the Dashboard account tiles. One celebration per account and cycle.

### 1B Hide PnL
- `src/store/privacyStore.ts` (new key `trace-privacy`), read by the formatters and `CountUp`. `useTranslation` in `src/i18n/i18n.ts` redraws everything when it changes.
- Eye button in the top bar, command palette, key `P`.
- PnL Cards are covered until a tap; downloads are never masked.

### Settings export
- The JSON now also has `propFirmAccounts` (with payout rules) and `settings.hideMoney`. Everything else is as before.

### Checked
- Type check, build, payout tests. Lint on touched files: 24 problems before, the same 24 after.
- Test data only: 1440 and 390 px, three looks, both languages (not every combination of the three), 0, 1 and ~700 trades.
- Hidden mode: text, labels and titles of every route searched for an amount, plus reload watched for a flash.
- Trade add, edit, delete, undo, reload. Data written by the previous version opens with identical trades and accounts and the same results.

### Known, not changed
- "Delete my data" in Settings covers trades and notes only, not prop firm accounts, goals or preferences.
- Text already written in notes and goal titles is not masked.

## Drawdown room after a payout — done
- `computeAccountStatus` takes payouts of the funded phase out of the balance. New optional field `PropFirmAccount.ddAfterPayout`: the limit stays, moves down with the payout, or goes to the starting balance. Without it, it stays (the most cautious) and the account page says so, with a link to change it.
- Dashboard account tiles and alerts use the current phase and no global filters, like Prop Firms.

## Stage 2 — approved
- "Imagen | Vídeo" in the PnL Card window. MP4 H.264, 30 fps, 5 s, no sound, 1080x1080 and 1080x1920. `src/components/PnLCard/cardVideo.ts` draws every frame from the time alone; the preview uses the same function.
- New dependency: `mediabunny` 1.66.8 (MPL-2.0), its own 204 kB file, loaded on export.
- WebCodecs, then `MediaRecorder` with MP4, then a message and the image. Progress, cancel, share button on phones.
- "Mostrar mi curva del mes" (real cumulative PnL, no amounts, 5 trades or more), in image and video. In the vertical format all six designs; in the square one Terminal, Bold and Editorial.
- The PNG now carries Syne and Space Grotesk, so it looks like the preview. Amounts and symbols that did not fit are made smaller.

### Checked
- In real Chrome, a new profile and test data: six designs in both formats, wins and losses (not every combination). Duration, size, codec and frame count read from each file with mediabunny and by playing it (no `ffprobe` here). Last frame against the PNG: mean difference 0.5 to 1.2 of 255. Edge: three square ones.
- Export takes 4 to 9 s on this computer.
- Cancel, closing half way, no H.264, `MediaRecorder`, reduced motion, hidden amounts, share on an emulated phone, production build.
- Type check, build, payout tests, trade add/edit/delete/undo. Data from the previous version opens the same, except the drawdown room of accounts with payouts.

### Not tested
- Safari, iPhone, Firefox and a real Android phone. The share sheet was only simulated.

### Known, not changed
- With `MediaRecorder` the video is recorded in real time and lasts about 5.2 s.

### After approval
- The invented charts are gone. Terminal, Bold, Editorial and Dossier draw the real PnL of the month, or of the last 20 trades when the month has fewer than 5, or nothing. `src/components/PnLCard/curve.ts`.
- The video starts with the background and the logo in place (Terminal has no logo in its design).

## Stage 3 — approved

### 3A Quick log
- `src/components/QuickLog/`, `src/utils/quickParse.ts`. Arrow beside "+ Trade", command palette, `Q`. Saves with `addTrade` through `useSaveTrades`, shared with the full form, as is `AccountPicker`.
- Session from the time (`sessionAt` in `src/utils/markets.ts`): New York 9:30 to 18:00, pre-market the 90 minutes before, London from 8:00 London time, Asia the rest.
- `Trade.needsDetails` (optional). `withDetails()` leaves these trades out of psychology, plan, setups, errors, exits and the discipline part of the score. New key `trace_quick_log`.
- "Completar" marks open the edit form; an entry in several accounts is completed for all of them.

### 3B Day panel
- `src/components/DayPanel/`, new key `trace_day_panel`. `D`, top bar button, and the More menu on phones.
- Daily Flow's unsaved pre-market draft was only in memory. It is now a store of its own (`trace_flow_draft`, today only) that the page and the panel share, so it also survives a reload. If the pre-market is already saved, a tick is saved at once.
- Filters and dates in the top bar show only their icon below 1600 px while they are not in use.

### Checked
- Text reading and session hours: `Intl` checks in winter, summer, the weeks when only one side has changed, weekends and new year.
- In the app with test data: save, sign question, undo, complete, several accounts, reload, keys, ticks both ways, limit notice, hidden money, docking, clock (own text only, once a second, stopped when closed or hidden).
- 40 quick trades with extreme placeholders leave setups, errors, discipline, streak and insights identical, while PnL, count and win rate change.
- 0, 1 and 700 trades, 320 to 1920 px, three looks and both languages (not every combination). Type check, build, no new lint problems. Data from the previous version opens the same.

### Not tested
- A real phone: the sheet above the on-screen keyboard was only built, not seen. Safari and Firefox.

### Known
- The edit form of a quick trade starts at mood 3 and "Sí" to the plan, like the full form. Saving it without changing them records those values.
- A quick trade shows R:R 0.00, like any trade logged by its result.

## Stage 4 — done, waiting for approval
- Routes `/strategies` and `/strategies/:id` (the id is the setup in lower case), "Notebook | Estrategias" control, command palette, titles. `src/pages/Strategies/`.
- New key `trace-strategies` (`src/store/strategyStore.ts`). Images in IndexedDB under `strategy:<id>`. A record exists only once something is written. In the JSON export and in "delete my data".
- `useStrategies()` joins Settings, trades and pages by trimmed text without capitals. All trades count, whatever the top bar filters; quick trades without details have no setup and stay out.
- `src/utils/renameSetup.ts`: trades, saved filter, Settings list, note tables, custom report widgets and the page change together. Undo puts back the exact text of each one.
- Comparisons use the average result per trade. Under 10 trades in total, or 5 in a group, nothing is concluded.
- Links from trade detail and Reports. In Reports the rest of the row still selects.

### Different from the brief
- The add trade window had no setup field at all (it only kept the old value). It now has an optional one, with the rules in a foldable list.

### Checked
- In the app with test data: write, images, examples, delete and undo, rename and undo (every stored key identical), "see all" gives the same count, names with `/ % ? #`, 0, 1, 3 and 700 trades, hidden money, export, erase all data.
- Three looks, both languages, 320 to 1920 px (not every combination). Type check, build, no new lint problems. Data from the previous version opens the same.

### Not tested
- A real phone, Safari and Firefox.

### Known
- Reports still lists two spellings of a setup as two rows. Renaming the strategy joins them.
- Undo lasts 6 seconds, like everywhere else in the app.

## Pending
- Approval of stage 4. Nothing has been pushed.
