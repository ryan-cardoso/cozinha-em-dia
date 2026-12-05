import {financialPeriod,detailedResult,paymentsOf,refundsOf,totalPaid,totalRefunded,remaining,saleRevenue,paymentStatus} from './finance.mjs?v=20261204-validacao';
import {dateText,money} from './calculations.mjs?v=20261205-correcoes';

const typeName={sale:'Venda',purchase:'Compra',expense:'Conta',withdrawal:'Retirada'};
const label={summary:'Resumo',entries:'Lançamentos',cash:'Entradas e saídas'};
const brl=cents=>cents/100;

export function makePeriodReport(entries,{start,end},name,kind,descriptions=false){
  const inPeriod=date=>date>=start&&date<=end;
  const totals=financialPeriod(entries,start,end);
  const estimate=detailedResult(entries,start,end);
  const period=`${dateText(start)} a ${dateText(end)}`;
  const indicators=[
    ['Faturamento',totals.sales],
    ['Entrou no caixa',totals.received],
    ['Saiu do caixa',totals.paid],
    ['Diferença das entradas e saídas',totals.received-totals.paid],
    ['Devoluções dentro das saídas',totals.refunds],
    ['A receber dos registros do período',totals.pendingSales],
    ['A pagar dos registros do período',totals.pendingExpenses],
  ];
  if (estimate?.value!=null) indicators.push(['Resultado estimado',estimate.value]);
  const notes=[
    'O faturamento segue a data da venda, com os ajustes registrados. O caixa segue as datas de recebimento e pagamento.',
    'As pendências mostram a situação atual dos registros nas datas escolhidas.'
  ];
  if (totals.unknownFees||estimate?.unknownFees) notes.push('Há taxas de venda ainda não informadas.');
  if (estimate?.value==null && totals.salesCount) notes.push('Faltam custos para calcular o resultado estimado.');
  const summary={name:'Resumo',headers:['Indicador','Valor (R$)'],rows:indicators.map(([text,amount])=>[text,brl(amount)])};
  const description=entry=>descriptions?[entry.description]:[];
  const descriptionHeader=descriptions?['Descrição']:[];
  let sheet=summary;
  if (kind==='entries') {
    const rows=entries.filter(entry=>inPeriod(entry.date)).sort((a,b)=>a.date.localeCompare(b.date)).map(entry=>{
      const status=paymentStatus(entry);
      const paid=status==='complete'?(entry.type==='sale'?'Recebido':'Pago'):(entry.type==='sale'?'A receber':'A pagar');
      return [entry.date,typeName[entry.type],...description(entry),brl(entry.amount),entry.type==='sale'?brl(saleRevenue(entry)):null,
        status==='cancelled'?'Cancelada':status==='partial'?'Parcial':paid,brl(totalPaid(entry)),
        entry.type==='sale'?brl(totalRefunded(entry)):null,brl(remaining(entry)),entry.dueDate||'',
        paymentsOf(entry).map(payment=>payment.date+' · '+money(payment.amount)).join(' | ')];
    });
    sheet={name:label.entries,headers:['Data','Tipo',...descriptionHeader,'Valor original (R$)','Venda após ajustes (R$)','Situação','Total recebido ou pago (R$)','Devolvido (R$)','Pendente (R$)','Vencimento','Parcelas'],rows};
  }
  if (kind==='cash') {
    const rows=[];
    for (const entry of entries) {
      for (const payment of paymentsOf(entry)) {
        if (!inPeriod(payment.date)) continue;
        const sale=entry.type==='sale',fee=sale?payment.fee:0;
        rows.push([payment.date,sale?'Entrada':'Saída',typeName[entry.type],...description(entry),
          brl(payment.amount),fee===null?'Não informada':brl(fee),brl(payment.amount-(fee??0))]);
      }
      for(const refund of refundsOf(entry)) if(inPeriod(refund.date)) {
        rows.push([refund.date,'Saída','Devolução',...description(entry),brl(refund.amount),0,brl(refund.amount)]);
      }
    }
    rows.sort((a,b)=>a[0].localeCompare(b[0]));
    sheet={name:label.cash,headers:['Data','Caixa','Tipo',...descriptionHeader,'Valor bruto (R$)','Taxa (R$)','Valor no caixa (R$)'],rows};
  }
  const message=[name,period,...indicators.map(([text,amount])=>`${text}: ${money(amount)}`),...notes].join('\n');
  return {name,period,summary,sheet,notes,message,filename:`cozinha-em-dia-${kind}-${start}-${end}`};
}

export function csvReport(sheet) {
  const cell=value=>{
    const text=typeof value==='number'?value.toFixed(2).replace('.',','):String(value??'');
    const safe=typeof value==='string'&&/^\s*[=+@-]/.test(text)?"'"+text:text;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  return new Blob(['\ufeff',[sheet.headers,...sheet.rows].map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
}
