import { dateText, periodBounds, shiftPeriod, summarize } from './calculations.mjs?v=20261205-correcoes';
import { dayReviewStatus } from './day-review.mjs?v=20261205-correcoes';

function reportIntervals(period, bounds) {
  if (period === 'day') {
    return [{ ...bounds, label: dateText(bounds.start, { day: 'numeric', month: 'short' }) }];
  }
  if (period === 'week') {
    return Array.from({ length: 7 }, (_, offset) => {
      const day = shiftPeriod('day', bounds.start, offset);
      return { start: day, end: day, label: dateText(day, { weekday: 'short', day: 'numeric' }) };
    });
  }
  if (period === 'year') {
    return Array.from({ length: 12 }, (_, offset) => {
      const month = shiftPeriod('month', bounds.start, offset);
      return { ...periodBounds('month', month), label: dateText(month, { month: 'short' }) };
    });
  }

  const weeks = [];
  for (let start = bounds.start; start <= bounds.end;) {
    const weekEnd = periodBounds('week', start).end;
    const end = weekEnd < bounds.end ? weekEnd : bounds.end;
    const firstDay = Number(start.slice(-2));
    const lastDay = Number(end.slice(-2));
    weeks.push({ start, end, label: start === end ? 'Dia ' + firstDay : 'Dias ' + firstDay + ' a ' + lastDay });
    start = shiftPeriod('day', end, 1);
  }
  return weeks;
}

export function visualSummary(entries, reviews, period, date, today) {
  const bounds = periodBounds(period, date);
  return reportIntervals(period, bounds).map(interval => {
    const { start, end } = interval;
    const totals = summarize(entries, start, end);
    const noSales = !totals.salesCount && start === end && start <= today &&
      dayReviewStatus(reviews, entries, start) === 'noSales';
    return {
      ...interval,
      upcoming: start > today,
      noSales,
      sales: totals.salesCount || noSales ? totals.sales : null,
      received: totals.receivedGross ? totals.received : null,
      paid: totals.paid || null
    };
  });
}
