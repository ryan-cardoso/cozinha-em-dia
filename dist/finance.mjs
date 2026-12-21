export function paymentsOf(entry) {
  if (Array.isArray(entry.payments)) return entry.payments;
  if (!entry.settled || !entry.settledDate) return [];
  return [{id:'legacy', date:entry.settledDate, amount:entry.amount, fee:entry.type === 'sale' ? null : 0}];
}

const sumAmounts = rows => rows.reduce((sum, row) => sum + row.amount, 0);
const validAmount = n => Number.isSafeInteger(n) && n > 0 && n <= 100000000000;
export const totalPaid = entry => sumAmounts(paymentsOf(entry));
export const hasAdjustment = entry => entry?.type === 'sale' && !!entry.cancellation;

export function reductionsOf(entry) {
  if (!hasAdjustment(entry)) return [];
  // O formato anterior representava um único cancelamento integral.
  return entry.cancellation.parts ?? [{date:entry.cancellation.date, amount:entry.amount}];
}
export const saleRevenue = entry => entry.amount - sumAmounts(reductionsOf(entry));
export const isCancelled = entry => hasAdjustment(entry) && saleRevenue(entry) === 0;
export const refundsOf = entry => (entry.cancellation?.refunds ?? []).filter(row => row.amount > 0);
export const totalRefunded = entry => sumAmounts(refundsOf(entry));

export function remaining(entry) {
  return Math.max(0, saleRevenue(entry) - totalPaid(entry) + totalRefunded(entry));
}
export function availableRefund(entry) {
  return Math.max(0, totalPaid(entry) - totalRefunded(entry) - saleRevenue(entry));
}
export function paymentStatus(entry) {
  if (isCancelled(entry)) return 'cancelled';
  if (remaining(entry) === 0) return 'complete';
  return totalPaid(entry) ? 'partial' : 'pending';
}
export function applyPayments(entry, payments) {
  if (isCancelled(entry)) throw new Error('Esta venda já foi cancelada.');
  for (const p of payments) {
    if (!p || !validAmount(p.amount)) throw new Error('Informe um valor de pagamento válido (número inteiro maior que zero).');
  }
  const sum = sumAmounts(payments);
  if (sum > entry.amount) throw new Error('O valor supera o total do lançamento.');
  if (hasAdjustment(entry)) {
    const previous = paymentsOf(entry);
    const same = previous.every((p,i) => ['id','amount','date','fee'].every(k=>p[k] === payments[i]?.[k]));
    const newPayment = payments.slice(previous.length);
    if (!same || sumAmounts(newPayment) > remaining(entry)) throw new Error('Confira o saldo após o abatimento. Os recebimentos anteriores ficam no histórico.');
    if (newPayment.some(p=>p.date < reductionsOf(entry).at(-1).date)) throw new Error('O novo recebimento deve ter data igual ou posterior ao último abatimento.');
  }
  // Estes campos descrevem a liquidação do valor original em cópias da versão 0.9.
  const settled = sum === entry.amount;
  const settledDate = settled ? payments.map(p=>p.date).sort().at(-1) : null;
  return {...entry, payments, settled, settledDate};
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
}
export function cancelSale(entry, date, amount = saleRevenue(entry)) {
  if (entry.type !== 'sale' || isCancelled(entry)) throw new Error('Esta venda já foi cancelada ou está indisponível.');
  if (!validAmount(amount) || amount > saleRevenue(entry)) throw new Error('Informe um valor maior que zero e até o total atual da venda.');
  const parts = reductionsOf(entry);
  if (parts.length >= 500) throw new Error('Esta venda atingiu o limite de ajustes.');
  if (!validDate(date) || date < entry.date || parts.some(p=>p.date > date) || paymentsOf(entry).some(p=>p.date > date) || refundsOf(entry).some(p=>p.date > date))
    throw new Error('O ajuste precisa ocorrer na data da venda ou depois dos recebimentos e ajustes já registrados.');
  const cancellation = {date:parts[0]?.date ?? date, parts:[...parts,{date,amount}], refunds:entry.cancellation?.refunds ?? []};
  return {...entry, cancellation};
}

// Confere o crédito em cada data, inclusive ao mover uma devolução para um dia anterior.
function fitsRefundTimeline(entry, refunds) {
  const events = [];
  for (const row of reductionsOf(entry)) events.push({date:row.date, delta:row.amount});
  for (const row of paymentsOf(entry)) events.push({date:row.date, delta:row.amount});
  for (const row of refunds) if (row.amount) events.push({date:row.date, delta:-row.amount});
  events.sort((a,b)=>a.date.localeCompare(b.date) || b.delta-a.delta);
  let credit = -entry.amount;
  for (const event of events) {
    credit += event.delta;
    if (event.delta < 0 && credit < 0) return false;
  }
  return true;
}

export function validAdjustment(entry) {
  if (entry.cancellation === undefined) return true;
  const c = entry.cancellation;
  if (!hasAdjustment(entry) || typeof c !== 'object' || Array.isArray(c) || !validDate(c.date) || c.date < entry.date) return false;
  if ('parts' in c && (!Array.isArray(c.parts) || !c.parts.length || c.parts.length > 500)) return false;
  const parts = reductionsOf(entry);
  if (parts[0]?.date !== c.date || parts.some((r,i)=>!r || !validDate(r.date) || r.date < (parts[i-1]?.date ?? entry.date) || !validAmount(r.amount))) return false;
  if (sumAmounts(parts) > entry.amount) return false;
  if (isCancelled(entry) && paymentsOf(entry).some(p=>p.date > parts.at(-1).date)) return false;
  if (!Array.isArray(c.refunds) || c.refunds.length > 500) return false;
  const ids = new Set();
  for (const r of c.refunds) {
    if (!r || typeof r.id !== 'string' || !r.id || r.id.length>100 || ids.has(r.id) || !validDate(r.date) || r.date < c.date || !(validAmount(r.amount) || (r.amount===0 && r.history?.length))) return false;
    ids.add(r.id);
    if (r.history !== undefined && (!Array.isArray(r.history) || !r.history.length || r.history.length>100 ||
      r.history.some(h=>!h || !validDate(h.date) || h.date<c.date || !Number.isSafeInteger(h.amount) || h.amount<0 || h.amount>entry.amount || typeof h.reason!=='string' || !h.reason.trim() || h.reason.length>150 || (!validDate(h.changedOn) || h.changedOn<h.date)))) return false;
  }
  return fitsRefundTimeline(entry,c.refunds);
}
export function addRefund(entry, refund) {
  if (!hasAdjustment(entry)) throw new Error('Registre o abatimento ou cancelamento antes da devolução.');
  if (!refund || !validAmount(refund.amount) || !validDate(refund.date)) throw new Error('Confira a data e o valor devolvido.');
  const change = {...entry.cancellation, refunds:[...entry.cancellation.refunds, {id:refund.id, date:refund.date, amount:refund.amount}]};
  const next = {...entry,cancellation:change};
  if (!validAdjustment(next)) throw new Error('A devolução supera o crédito disponível nessa data, ou já foi registrada.');
  return next;
}
export function correctRefund(entry, id, {date, amount, reason, changedOn}) {
  if (!hasAdjustment(entry)) throw new Error('Devolução não encontrada.');
  const old = entry.cancellation.refunds.find(r=>r.id===id);
  if (!old || !validDate(date) || !validDate(changedOn) || date>changedOn || old.date>changedOn || (old.history?.at(-1)?.changedOn ?? '')>changedOn || !Number.isSafeInteger(amount) || amount<0 || typeof reason!=='string' || !reason.trim() || reason.trim().length>150) throw new Error('Confira o valor, a data e o motivo da correção.');
  if (amount===old.amount && date===old.date) throw new Error('Altere o valor ou a data antes de confirmar.');
  const history = [...(old.history ?? []),{date:old.date, amount:old.amount, reason:reason.trim(), changedOn}];
  const next = {...entry, cancellation:{...entry.cancellation, refunds:entry.cancellation.refunds.map(r=>r.id===id?{id,date,amount,history}:r)}};
  if (!validAdjustment(next)) throw new Error('Confira o saldo disponível na data da devolução.');
  return next;
}
export function financialPeriod(entries,start,end){
 const within=d=>typeof d==='string'&&d>=start&&d<=end;let sales=0,received=0,receivedGross=0,paid=0,refunds=0,pendingSales=0,pendingExpenses=0,salesCount=0,periodCount=0,unknownFees=0,knownFees=0;
 for(const entry of entries){
  if(within(entry.date)){periodCount++;if(entry.type==='sale'){sales+=saleRevenue(entry);salesCount++;pendingSales+=remaining(entry);}else if(entry.type!=='withdrawal')pendingExpenses+=remaining(entry);}
  for(const p of paymentsOf(entry)){if(!within(p.date))continue;if(entry.type==='sale'){receivedGross+=p.amount;if(p.fee==null)unknownFees++;else knownFees+=p.fee;received+=p.amount-(p.fee||0);}else paid+=p.amount;}
  for(const refund of refundsOf(entry))if(within(refund.date)){paid+=refund.amount;refunds+=refund.amount;}
 }
 return {sales,received,receivedGross,paid,refunds,pendingSales,pendingExpenses,salesCount,periodCount,unknownFees,knownFees};
}
// Encomenda cancelada antes da entrega não consumiu a receita. Demais custos permanecem.
export function effectiveSaleCost(entry){return isCancelled(entry)&&entry.orderId&&entry.stockDate===null?0:entry.costSnapshot;}
export function detailedResult(entries,start,end){const inPeriod=x=>x.date>=start&&x.date<=end,sales=entries.filter(x=>x.type==='sale'&&inPeriod(x)),expenses=entries.filter(x=>x.type==='expense'&&inPeriod(x));if(!sales.length)return null;const missingCosts=sales.filter(x=>!Number.isSafeInteger(effectiveSaleCost(x))),revenue=sales.reduce((n,x)=>n+saleRevenue(x),0),costs=sales.reduce((n,x)=>n+(Number.isSafeInteger(effectiveSaleCost(x))?effectiveSaleCost(x):0),0),expensesTotal=expenses.reduce((n,x)=>n+x.amount,0),list=sales.flatMap(paymentsOf),fees=list.reduce((n,p)=>n+(p.fee??0),0),unknownFees=list.some(p=>p.fee==null)||sales.some(x=>remaining(x)>0);return {revenue,costs,expenses:expensesTotal,fees,missingCosts:missingCosts.length,unknownFees,value:missingCosts.length?null:revenue-costs-expensesTotal-fees,expenseCount:expenses.length};}
export function cashBalanceAt(settings,entries,asOf){if(!Number.isSafeInteger(settings.openingBalance)||!settings.openingDate||!asOf||asOf<settings.openingDate)return null;const period=financialPeriod(entries,settings.openingDate,asOf);return {value:settings.openingBalance+period.received-period.paid,unknownFees:period.unknownFees,start:settings.openingDate,end:asOf};}
export function cashForecast(settings,entries,through,ref){const current=cashBalanceAt(settings,entries,ref);if(!current||through<=ref)return null;let value=current.value,pendingCount=0,unknownFees=current.unknownFees;for(const entry of entries){for(const p of paymentsOf(entry)){if(p.date<=ref||p.date>through)continue;if(entry.type==='sale'){value+=p.amount-(p.fee??0);if(p.fee===null)unknownFees++;}else value-=p.amount;}for(const p of refundsOf(entry))if(p.date>ref&&p.date<=through)value-=p.amount;if(!entry.dueDate||entry.dueDate>through||entry.date>through||entry.type==='withdrawal'||isCancelled(entry))continue;const paid=paymentsOf(entry).filter(p=>p.date<=through).reduce((n,p)=>n+p.amount,0),outstanding=Math.max(0,saleRevenue(entry)-paid+sumAmounts(refundsOf(entry).filter(p=>p.date<=through)));if(outstanding){value+=(entry.type==='sale'?1:-1)*outstanding;pendingCount++;if(entry.type==='sale')unknownFees++;}}return {value,pendingCount,unknownFees,through};}
