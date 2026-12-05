import {parseDate, periodBounds, shiftPeriod, todayISO} from './calculations.mjs?v=20261205-correcoes';
import {dayReviewStatus} from './day-review.mjs?v=20261205-correcoes';
import {saleRevenue} from './finance.mjs?v=20261204-validacao';

const dayNumber = iso => {
  const [year, month, day] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
};
const length = (start, end) => dayNumber(end) - dayNumber(start) + 1;
function plusDays(iso, days) {
  const date = parseDate(iso);
  date.setDate(date.getDate() + days);
  return todayISO(date);
}

// Zero em vários dias só é conhecido se cada dia do recorte foi conferido.
// Verifique primeiro se todos têm conferência para evitar reler os lançamentos
// quando ainda existe qualquer dia pendente.
function allDaysConfirmedWithoutSales(reviews,entries,start,end){
  const dates=[];
  for(let index=0,days=length(start,end);index<days;index++){
    const date=index===0?start:plusDays(start,index);
    if(reviews?.[date]?.status!=='noSales')return false;
    dates.push(date);
  }
  return dates.length>0&&dates.every(date=>dayReviewStatus(reviews,entries,date)==='noSales');
}

/** Compara apenas dias já passados, igualando a duração dos dois períodos. */
export function compareSales(entries, kind, anchor, reference = todayISO(), reviews = {}) {
  const current = periodBounds(kind, anchor);
  if (!parseDate(reference) || current.start > reference) return null;
  const previous = periodBounds(kind, shiftPeriod(kind, anchor, -1));
  const availableEnd = current.end < reference ? current.end : reference;
  const days = Math.min(length(current.start, availableEnd), length(previous.start, previous.end));
  const currentEnd = plusDays(current.start, days - 1);
  const previousEnd = plusDays(previous.start, days - 1);
  const sum = (start, end) => {
    const sales = entries.filter(e => e.type === 'sale' && e.date >= start && e.date <= end);
    const observed=sales.length>0||allDaysConfirmedWithoutSales(reviews,entries,start,end);
    return {start, end, count: sales.length, observed, total: sales.reduce((amount, e) => amount + saleRevenue(e), 0)};
  };
  const now = sum(current.start, currentEnd), before = sum(previous.start, previousEnd);
  return {days, now, before, percent: now.observed && before.observed && before.total > 0 ? (now.total - before.total) * 100 / before.total : null};
}
