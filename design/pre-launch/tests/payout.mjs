// node design/pre-launch/tests/payout.mjs   (checks computePayoutStatus, no browser and no user data)
import { createServer } from 'vite';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
globalThis.window = { localStorage, addEventListener() {}, removeEventListener() {} };
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { computePayoutStatus, computeAccountStatus } = await vite.ssrLoadModule('/src/store/propFirmStore.ts');

const TODAY = '2026-12-30';
const acc = (over = {}) => ({
  id: 'A', userId: 'u', firm: 'TopStep', accountSize: 50000, phase: 'funded', purchaseDate: '2026-10-01', fundedDate: '2026-12-01',
  profitTarget: 3000, maxDrawdown: 2000, drawdownType: 'trailing', evalFee: 0, activationFee: 0, resets: [], payouts: [], createdAt: '',
  phases: [{ id: 'ev', type: 'eval_p1', startDate: '2026-10-01' }, { id: 'fu', type: 'funded', startDate: '2026-12-01' }], currentPhaseId: 'fu', ...over,
});
const tr = (date, pnl, over = {}) => ({ date, pnl, time: '10:00', accountId: 'A', accountPhaseId: 'fu', ...over });
const pay = (date, grossAmount) => ({ id: date, date, grossAmount, profitSplit: 90, netAmount: grossAmount * 0.9, method: 'Wise' });
const run = (a, trades) => computePayoutStatus(a, trades, TODAY);
const req = (s, kind) => s.requirements.find(r => r.kind === kind);

const tests = {
  'no rules (undefined, empty, zero)': () => {
    for (const payoutRules of [undefined, {}, { minWinningDays: 0 }]) assert.equal(run(acc({ payoutRules }), [tr('2026-12-02', 900)]).state, 'no_rules');
  },
  'a day exactly at the minimum counts, one cent less does not': () => {
    const a = acc({ payoutRules: { minWinningDays: 2, minWinningDayProfit: 150 } });
    assert.equal(run(a, [tr('2026-12-02', 150), tr('2026-12-03', 150)]).state, 'ready');
    const s = run(a, [tr('2026-12-02', 150), tr('2026-12-03', 149.99)]);
    assert.equal(s.state, 'not_yet'); assert.equal(req(s, 'winningDays').have, 1); assert.equal(req(s, 'winningDays').missing, 1);
    // 0.1 + 0.2 style sums must not lose the day
    assert.equal(run(a, [tr('2026-12-02', 149.9), tr('2026-12-02', 0.1), tr('2026-12-03', 100.1), tr('2026-12-03', 49.9)]).state, 'ready');
  },
  'wins and losses that add up to a losing day': () => {
    const s = run(acc({ payoutRules: { minWinningDays: 2, minTradingDays: 2 } }), [tr('2026-12-02', 500), tr('2026-12-03', 300), tr('2026-12-03', 200), tr('2026-12-03', -600)]);
    assert.equal(req(s, 'winningDays').have, 1); assert.equal(req(s, 'tradingDays').have, 2); assert.equal(req(s, 'tradingDays').met, true); assert.equal(s.cycleProfit, 400);
  },
  'one huge day breaks consistency, and says how much more is needed': () => {
    const s = run(acc({ payoutRules: { consistencyPct: 40 } }), [tr('2026-12-02', 1000), tr('2026-12-03', 200), tr('2026-12-04', 300)]);
    assert.equal(s.state, 'not_yet'); assert.equal(req(s, 'consistency').missing, 1000); // 1000 / 0.4 − 1500
    const ok = run(acc({ payoutRules: { consistencyPct: 40 } }), [400, 300, 300].map((p, i) => tr(`2026-12-0${i + 2}`, p)));
    assert.equal(ok.state, 'ready'); // exactly 40 %
  },
  'a payout in the middle starts a new cycle and is subtracted': () => {
    const a = acc({ payoutRules: { minWinningDays: 2 }, payouts: [pay('2026-12-10', 1000)] });
    const s = run(a, [tr('2026-12-02', 800), tr('2026-12-03', 900), tr('2026-12-10', 100), tr('2026-12-11', 300)]);
    assert.equal(s.cycleStart, '2026-12-11'); assert.equal(req(s, 'winningDays').have, 1); assert.equal(s.cycleProfit, 300); assert.equal(s.profitLeft, 1100);
    assert.equal(run(a, [tr('2026-12-02', 1700), tr('2026-12-11', 300), tr('2026-12-12', 50)]).amount, 1050);
  },
  'evaluation trades, by phase and by date, are left out': () => {
    const s = run(acc({ payoutRules: { minTradingDays: 1 } }), [tr('2026-11-02', 3000, { accountPhaseId: 'ev' }), tr('2026-11-05', 500, { accountPhaseId: undefined }), tr('2026-12-02', 200)]);
    assert.equal(s.profitLeft, 200); assert.equal(req(s, 'tradingDays').have, 1);
    // older account: one single phase, from the purchase on
    const old = acc({ phases: [{ id: 'one', type: 'funded', startDate: '2026-10-01' }], currentPhaseId: 'one', payoutRules: { minTradingDays: 1 } });
    assert.equal(run(old, [tr('2026-11-02', 3000, { accountPhaseId: undefined }), tr('2026-12-02', 200, { accountPhaseId: undefined })]).profitLeft, 200);
  },
  'negative PnL': () => {
    const s = run(acc({ payoutRules: { consistencyPct: 40, minWinningDays: 1, minPayout: 100 } }), [tr('2026-12-02', 200), tr('2026-12-03', -500)]);
    assert.equal(s.state, 'not_yet'); assert.equal(s.amount, 0); assert.equal(req(s, 'consistency').met, false); assert.equal(s.pending[0].kind, 'profit');
  },
  'several accounts sharing one grouped trade': () => {
    const g = { groupId: 'g1', isMultiAccount: true }, payoutRules = { minWinningDays: 1 };
    const list = [tr('2026-12-02', 200, g), tr('2026-12-02', 200, { ...g, accountId: 'B' }), tr('2026-12-02', 200, { ...g, accountId: 'C' })];
    for (const id of ['A', 'B']) { const s = run(acc({ id, payoutRules }), list); assert.equal(s.profitLeft, 200); assert.equal(s.state, 'ready'); }
  },
  'cushion, share, maximum and minimum payout': () => {
    const t = [tr('2026-12-02', 3000)];
    assert.equal(run(acc({ payoutRules: { minProfitToKeep: 2000 } }), t).amount, 1000);
    assert.equal(run(acc({ payoutRules: { maxPctOfProfit: 50 } }), t).amount, 1500);
    assert.equal(run(acc({ payoutRules: { maxPayout: 700, minProfitToKeep: 2000 } }), t).amount, 700);
    assert.equal(run(acc({ payoutRules: { minProfitToKeep: 4000 } }), t).amount, 0);
    const s = run(acc({ payoutRules: { minPayout: 1500, minProfitToKeep: 2000 } }), t);
    assert.equal(s.state, 'not_yet'); assert.equal(req(s, 'minPayout').missing, 500);
  },
  'no trades, future trades, other phases, unknown funding date': () => {
    const payoutRules = { minWinningDays: 1 };
    assert.equal(run(acc({ payoutRules }), []).state, 'not_yet');
    assert.equal(run(acc({ payoutRules }), [tr('2027-01-02', 500)]).profitLeft, 0);
    for (const phase of ['eval_p1', 'eval_p2', 'passed_pending', 'blown', 'expired']) assert.equal(run(acc({ payoutRules, phase }), []), null);
    const s = run(acc({ payoutRules, fundedDate: undefined, currentPhaseId: 'ev' }), [tr('2026-12-02', 500)]);
    assert.equal(s.pending[0].kind, 'fundedDate');
  },
};
const room = (over, list) => computeAccountStatus(acc(over), list).ddBuffer;
const list = [tr('2026-12-02', 3000), tr('2026-12-11', -200)], payouts = [pay('2026-12-10', 1500)];
Object.assign(tests, {
  'drawdown room without payouts is what it was': () => {
    assert.equal(room({}, list), 1800); assert.equal(room({ drawdownType: 'static' }, list), 4800);
    assert.equal(room({}, []), 2000); assert.equal(room({}, [tr('2026-12-02', -500)]), 1500);
  },
  'drawdown room after a payout, in the three cases': () => {
    assert.equal(room({ payouts }, list), 300); assert.equal(room({ payouts, drawdownType: 'static' }, list), 3300);
    assert.equal(room({ payouts, ddAfterPayout: 'moves' }, list), 1800); assert.equal(room({ payouts, ddAfterPayout: 'moves', drawdownType: 'static' }, list), 4800);
    for (const drawdownType of ['trailing', 'static']) assert.equal(room({ payouts, ddAfterPayout: 'start', drawdownType }, list), 1300);
  },
  'trailing limit goes up again only above the old best balance': () => {
    assert.equal(room({ payouts }, [tr('2026-12-02', 3000), tr('2026-12-11', 1000)]), 1500);
    assert.equal(room({ payouts }, [tr('2026-12-02', 3000), tr('2026-12-11', 2000)]), 2000);
    assert.equal(room({ payouts, ddAfterPayout: 'start' }, [tr('2026-12-02', 3000), tr('2026-12-11', 2000)]), 3500);
  },
  'payout the same day as a trade, payout with no trade after it, evaluation payouts': () => {
    assert.equal(room({ payouts: [pay('2026-12-02', 1500)] }, list), 300);
    assert.equal(room({ payouts }, [tr('2026-12-02', 3000)]), 500);
    assert.equal(room({ payouts: [pay('2026-11-10', 1500)] }, list), 1800);
    assert.equal(computeAccountStatus(acc({ payouts }), list).pnl, 2800);
  },
});
let bad = 0;
for (const [name, fn] of Object.entries(tests)) { try { fn(); console.log('ok  ', name); } catch (e) { bad++; console.log('FAIL', name, '\n', e.message); } }

await vite.close();
process.exit(bad ? 1 : 0);
