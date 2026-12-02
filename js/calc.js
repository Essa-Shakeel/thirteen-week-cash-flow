// Pure math for the 13-week cash forecast. No DOM access: unit-tested in Node.
import { parseDate, addDays, fmtDate, round2, sum } from './fin.js';

export const WEEKS = 13;
export const DEFAULT_START = '2026-12-07';

const daysInMonth = (dt) => new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();

/**
 * Amount of one line in each of the 13 weeks. Week 1 starts on `start` (a Monday).
 * weekly: every week. biweekly: every other week from `week`. oneoff: only in `week`.
 * monthly: on `day`; day 31 falls on the last day of shorter months.
 */
export function lineByWeek(line, start) {
  const amt = Math.max(0, Number(line.amount) || 0);
  const wk = Math.round(Number(line.week)) || 1;
  const out = Array(WEEKS).fill(0);
  if (line.schedule === 'weekly') out.fill(amt);
  else if (line.schedule === 'biweekly') { for (let w = wk; w <= WEEKS; w += 2) if (w >= 1) out[w - 1] = amt; }
  else if (line.schedule === 'oneoff') { if (wk >= 1 && wk <= WEEKS) out[wk - 1] = amt; }
  else if (line.schedule === 'monthly') {
    const d = Math.min(31, Math.max(1, Math.round(Number(line.day)) || 1));
    for (let i = 0; i < WEEKS * 7; i++) {
      const day = addDays(start, i);
      if (day.getUTCDate() === Math.min(d, daysInMonth(day))) out[Math.floor(i / 7)] += amt;
    }
  }
  return out;
}

/**
 * 13-week forecast. items: {name, type: 'receipt'|'disbursement', amount, schedule, week, day}.
 * Returns the weekly rows, the lowest-cash week (earliest on a tie) and the weeks below minCash.
 */
export function forecast({ start, opening = 0, minCash = 0, items = [] }) {
  // parseDate('') does not throw, it returns 1900-01-01, so check the text shape first.
  const first = /^\d{4}-\d{2}-\d{2}$/.test(start) ? parseDate(start) : parseDate(DEFAULT_START);
  const floor = Number(minCash) || 0;
  const lines = (items || []).filter((it) => Number(it.amount) > 0)
    .map((it) => ({ receipt: it.type === 'receipt', by: lineByWeek(it, first) }));
  let cash = round2(Number(opening) || 0);
  const rows = [];
  for (let i = 0; i < WEEKS; i++) {
    let receipts = 0, disbursements = 0;
    for (const l of lines) { if (l.receipt) receipts += l.by[i]; else disbursements += l.by[i]; }
    const net = round2(receipts - disbursements);
    cash = round2(cash + net);
    rows.push({ week: i + 1, start: fmtDate(addDays(first, 7 * i)), receipts: round2(receipts), disbursements: round2(disbursements), net, ending: cash });
  }
  let lowest = rows[0];
  for (const r of rows) if (r.ending < lowest.ending) lowest = r;
  return {
    weeks: rows,
    endingCash: cash,
    lowest,
    below: rows.filter((r) => r.ending < floor).map((r) => r.week),
    totalReceipts: round2(sum(rows.map((r) => r.receipts))),
    totalDisbursements: round2(sum(rows.map((r) => r.disbursements))),
  };
}
