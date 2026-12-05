import {isCancelled,saleRevenue} from './finance.mjs?v=20261204-validacao';
/** Aviso conservador: o sistema não presume se um total inclui as outras vendas. */
const looksLikeDailyTotal=description=>{
 const text=String(description??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 return /^(?:vendas?|faturamento|caixa|fechamento|total)\s+(?:d[oe] )?(?:dia|hoje|diari[oa])\b/.test(text)||/^(?:fechamento|resumo|total)\s+(?:geral )?(?:d[aeo]s? )?(?:vendas?|caixa|faturamento)\b/.test(text);
};
export function dailySaleOverlap(entries,{id='',date='',description='',declaredTotal=false}={}){
 if(!date)return null;
 const newTotal=declaredTotal||looksLikeDailyTotal(description);
 const sales=entries.filter(x=>x.type==='sale'&&!isCancelled(x)&&x.date===date&&x.id!==id&&(newTotal||x.dailyTotal===true||looksLikeDailyTotal(x.description)));
 if(!sales.length)return null;
 return {count:sales.length,total:sales.reduce((n,x)=>n+saleRevenue(x),0),...(newTotal?{}:{existingTotal:true})};
}
