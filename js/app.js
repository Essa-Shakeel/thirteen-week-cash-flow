// UI wiring for the 13-week cash forecast.
import { $, money, num, kpis, table, rowEditor, readForm, writeForm, onInput, store, ready, toCSV, download } from './ui.js';
import { lineChart } from './chart.js';
import { forecast } from './calc.js';

const saved = store('thirteen-week-cash-flow');
const DEFAULTS = {
  form: { start: '2026-12-07', opening: 8240.65, minCash: 12000 },
  items: [
    { name: 'Wholesale café accounts', type: 'receipt', amount: 6315.4, schedule: 'biweekly', week: 2, day: 1 },
    { name: 'Shopify payouts', type: 'receipt', amount: 1870.25, schedule: 'weekly', week: 1, day: 1 },
    { name: 'Roasting staff payroll', type: 'disbursement', amount: 2980.45, schedule: 'biweekly', week: 1, day: 1 },
    { name: 'Green coffee importer', type: 'disbursement', amount: 9850, schedule: 'oneoff', week: 3, day: 1 },
    { name: 'Packaging and labels', type: 'disbursement', amount: 640, schedule: 'weekly', week: 1, day: 1 },
    { name: 'HST remittance (CRA)', type: 'disbursement', amount: 3940.12, schedule: 'oneoff', week: 7, day: 1 },
    { name: 'Ottawa St. unit rent', type: 'disbursement', amount: 2150, schedule: 'monthly', week: 1, day: 1 },
    { name: 'EnWin Utilities', type: 'disbursement', amount: 412.36, schedule: 'monthly', week: 1, day: 20 },
    { name: 'Rogers business internet', type: 'disbursement', amount: 189.99, schedule: 'monthly', week: 1, day: 15 },
    { name: 'TD equipment loan', type: 'disbursement', amount: 645.3, schedule: 'monthly', week: 1, day: 28 },
  ],
};

const SCHEDULES = [['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['monthly', 'Monthly'], ['oneoff', 'One-off']];
const editor = rowEditor($('#items'), {
  columns: [
    { key: 'name', label: 'Item', type: 'text', placeholder: 'e.g. Payroll' },
    { key: 'type', label: 'Type', type: 'select', options: [['receipt', 'Receipt'], ['disbursement', 'Payment']] },
    { key: 'amount', label: 'Amount ($)', type: 'number', min: 0 },
    { key: 'schedule', label: 'When', type: 'select', options: SCHEDULES },
    { key: 'week', label: 'From or in week', type: 'number', min: 1 },
    { key: 'day', label: 'Day of month', type: 'number', min: 1 },
  ],
  rows: saved.get(DEFAULTS).items,
  blank: { name: '', type: 'disbursement', amount: 0, schedule: 'monthly', week: 1, day: 1 },
  addLabel: '+ Add item',
  onChange: () => render(),
});

writeForm($('#inputs'), saved.get(DEFAULTS).form);

// One place that reads the page, so render and CSV export always agree.
function current() {
  const form = readForm($('#inputs'));
  const items = editor.get();
  const f = forecast({ start: form.start, opening: form.opening, minCash: form.minCash, items });
  return { form, items, f };
}

function render() {
  const { form, items, f } = current();
  saved.set({ form: { start: form.start, opening: form.opening, minCash: form.minCash }, items });
  const low = f.lowest;
  const floor = form.minCash;

  kpis($('#kpis'), [
    { label: 'Cash at end of week 13', value: money(f.endingCash), tone: f.endingCash < floor ? 'bad' : 'good' },
    { label: 'Tightest week', value: `Week ${low.week}: ${money(low.ending)}`, tone: low.ending < floor ? 'bad' : '' },
    { label: 'Weeks below minimum', value: num(f.below.length), tone: f.below.length ? 'warn' : 'good' },
    { label: 'Net flow over 13 weeks', value: money(f.totalReceipts - f.totalDisbursements), tone: f.totalReceipts >= f.totalDisbursements ? '' : 'bad' },
  ]);

  $('#verdict').textContent = !f.below.length
    ? `Cash stays at or above ${money(floor, 0)} in all 13 weeks. The tightest point is week ${low.week} at ${money(low.ending)}.`
    : `Cash falls below ${money(floor, 0)} in ${num(f.below.length)} of 13 weeks, starting in week ${f.below[0]} (week of ${f.weeks[f.below[0] - 1].start}). The tightest point is week ${low.week} at ${money(low.ending)}.`;

  table($('#table'), ['Week', 'Starts', 'Receipts', 'Payments', 'Net', 'Ending cash'],
    f.weeks.map((w) => [w.week, w.start, money(w.receipts), money(w.disbursements), money(w.net), money(w.ending)]),
    { num: [0, 2, 3, 4, 5], highlight: f.weeks.filter((w) => w.ending < floor).map((w) => w.week - 1), tall: true });

  lineChart($('#chart'), {
    labels: f.weeks.map((w) => 'W' + w.week),
    series: [
      { name: 'Ending cash', data: f.weeks.map((w) => w.ending) },
      { name: 'Minimum cash', data: f.weeks.map(() => floor), color: '#ef4444' },
    ],
    y: (v) => money(v, 0),
  });
}

onInput($('#inputs'), render);

$('#export').addEventListener('click', () => {
  const { f } = current();
  download('13-week-cash-flow.csv', toCSV([
    ['Week', 'Starts', 'Receipts', 'Payments', 'Net', 'Ending cash'],
    ...f.weeks.map((w) => [w.week, w.start, w.receipts.toFixed(2), w.disbursements.toFixed(2), w.net.toFixed(2), w.ending.toFixed(2)]),
  ]));
});

render();
ready();
