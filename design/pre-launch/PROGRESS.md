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

## Stage 2 — done, waiting for approval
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
- Terminal, Bold and Editorial draw a decorative price line with made-up axis numbers, and Dossier decorative candles. The real curve takes their place when it is on.
- The first frame is dark, which matters if a network uses it as the cover.
- With `MediaRecorder` the video is recorded in real time and lasts about 5.2 s.

## Pending
- Stages 3 and 4: not started.
