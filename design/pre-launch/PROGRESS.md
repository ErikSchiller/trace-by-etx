# Pre-launch progress

Branch `feature/pre-launch`, from `redesign/noche` (4b9faf4). Not pushed.

## Stage 1 — done, waiting for approval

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
- `computeAccountStatus` ignores payouts, so the drawdown room is too high after one. Waiting for a decision.
- Dashboard account tiles count trades of every phase and follow the global filters; Prop Firms uses the current phase.
- The downloaded PnL Card image comes out with a fallback font and misplaced text in the test browser. Identical in the previous version.
- "Delete my data" in Settings covers trades and notes only, not prop firm accounts, goals or preferences.
- Text already written in notes and goal titles is not masked.

## Pending
- Stages 2, 3 and 4: not started.
