import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forecast, lineByWeek } from '../js/calc.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);
const line = (over) => ({ name: 'Line', type: 'disbursement', amount: 0, schedule: 'weekly', week: 1, day: 1, ...over });

// Week 1 starts Monday 2026-12-07. Week n covers days 7(n-1) .. 7(n-1)+6 from that Monday.
const MON = '2026-12-07';

test('spec: opening 10,000 with 1,000 out every week leaves -3,000 in week 13', () => {
  const f = forecast({ start: MON, opening: 10000, items: [line({ amount: 1000 })] });
  near(f.weeks[0].ending, 9000);
  near(f.weeks[12].ending, -3000);
  assert.equal(f.lowest.week, 13);
});

test('monthly on day 1 hits weeks 4, 9 and 13 (Jan 1, Feb 1, Mar 1)', () => {
  const f = forecast({ start: MON, opening: 10000, items: [line({ amount: 500, schedule: 'monthly', day: 1 })] });
  assert.deepEqual(f.weeks.map((w) => w.disbursements), [0, 0, 0, 500, 0, 0, 0, 0, 500, 0, 0, 0, 500]);
  assert.equal(f.weeks[3].start, '2026-12-28'); // week 4 begins Monday Dec 28
  near(f.weeks[7].ending, 9500);
  near(f.weeks[11].ending, 9000);
  near(f.endingCash, 8500);
});

test('monthly day 31 lands on the last day of short months (Feb 28, Mar 31, Apr 30 in 2027)', () => {
  const f = forecast({ start: '2027-02-01', opening: 1000, items: [line({ amount: 100, schedule: 'monthly', day: 31 })] });
  assert.deepEqual(f.weeks.map((w) => w.disbursements), [0, 0, 0, 100, 0, 0, 0, 0, 100, 0, 0, 0, 100]);
  near(f.endingCash, 700);
});

test('biweekly receipt from week 2 pays in weeks 2, 4, 6, 8, 10, 12 only', () => {
  const f = forecast({ start: MON, opening: 0, items: [line({ type: 'receipt', amount: 1000, schedule: 'biweekly', week: 2 })] });
  assert.deepEqual(f.weeks.map((w) => w.receipts), [0, 1000, 0, 1000, 0, 1000, 0, 1000, 0, 1000, 0, 1000, 0]);
  near(f.totalReceipts, 6000);
  near(f.endingCash, 6000);
});

test('one-off in week 6 sets the lowest week and every week after it is below zero', () => {
  const f = forecast({ start: MON, opening: 2000, minCash: 0, items: [line({ amount: 2500, schedule: 'oneoff', week: 6 })] });
  near(f.weeks[4].ending, 2000);
  near(f.weeks[5].ending, -500);
  assert.equal(f.lowest.week, 6);
  assert.deepEqual(f.below, [6, 7, 8, 9, 10, 11, 12, 13]);
});

test('no items: cash stays flat, nothing below the floor, no NaN', () => {
  const f = forecast({ start: MON, opening: 5000, minCash: 1000, items: [] });
  near(f.endingCash, 5000);
  assert.deepEqual(f.below, []);
  assert.equal(f.lowest.week, 1);
  assert.equal(f.totalDisbursements, 0);
});

test('blank, zero and text amounts are ignored; a bad start date falls back to Dec 7, 2026', () => {
  const f = forecast({ start: '', opening: 300, items: [line({ amount: '' }), line({ amount: 'abc', schedule: 'weekly' })] });
  near(f.endingCash, 300);
  assert.equal(f.weeks[0].start, '2026-12-07');
});

test('lineByWeek: biweekly from week 13 pays once, one-off out of range pays nothing', () => {
  assert.deepEqual(lineByWeek(line({ amount: 10, schedule: 'biweekly', week: 13 }), new Date(Date.UTC(2026, 11, 7))).slice(10), [0, 0, 10]);
  assert.equal(lineByWeek(line({ amount: 10, schedule: 'oneoff', week: 14 }), new Date(Date.UTC(2026, 11, 7))).reduce((s, x) => s + x, 0), 0);
});
