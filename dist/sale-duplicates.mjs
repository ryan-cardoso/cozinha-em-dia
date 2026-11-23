import {isCancelled,saleRevenue} from './finance.mjs?v=20261123f';
/** Aviso conservador: o sistema não presume se um total inclui as outras vendas. */
export function dailySaleOverlap(entries,{id='',date='',description='',declaredTotal=false}={}){
 const text=String(description).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const looksLikeTotal=/\b(?:vendas?|faturamento|caixa|fechamento|total)\b.*\b(?:dia|hoje|diario|diaria)\b/.test(text)||/\b(?:fechamento|resumo|total)\b.*\bvendas?\b/.test(text);
 if(!date||!declaredTotal&&!looksLikeTotal)return null;
 const sales=entries.filter(x=>x.type==='sale'&&!isCancelled(x)&&x.date===date&&x.id!==id);
 if(!sales.length)return null;
 return {count:sales.length,total:sales.reduce((n,x)=>n+saleRevenue(x),0)};
}
