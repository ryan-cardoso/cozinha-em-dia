export const expenseCategories=[
 ['rent','Aluguel'],['team','Equipe'],['utilities','Água, luz e gás'],
 ['communications','Internet e telefone'],['taxes','Impostos e guias'],
 ['delivery','Entrega e aplicativos'],['maintenance','Manutenção e equipamentos'],
 ['marketing','Divulgação'],['other','Outras contas']
];
export const expenseCategoryKeys=new Set(expenseCategories.map(([key])=>key));
export function suggestExpenseCategory(description){
 const text=String(description||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const tests=[
  ['rent',/\b(aluguel|condominio)\b/],['team',/\b(salario|salarios|funcionario|funcionaria|funcionarios|folha de pagamento)\b/],
  ['utilities',/\b(energia|eletricidade|conta de luz|conta de agua|agua|gas de cozinha|botijao)\b/],
  ['communications',/\b(internet|telefone|telefonia)\b/],['taxes',/\b(imposto|impostos|tributo|tributos|guia das|das mei)\b/],
  ['delivery',/\b(entrega|entregas|motoboy|aplicativo de entrega)\b/],['maintenance',/\b(manutencao|conserto|equipamento|equipamentos)\b/],
  ['marketing',/\b(divulgacao|publicidade|anuncio|anuncios)\b/]
 ];
 return tests.find(([,pattern])=>pattern.test(text))?.[0]||'';
}
export function expenseBreakdown(entries,start,end){
 const grouped=new Map();
 for(const entry of entries){
  if(entry.type!=='expense'||entry.date<start||entry.date>end)continue;
  const key=expenseCategoryKeys.has(entry.category)?entry.category:'none';
  const old=grouped.get(key)||{key,count:0,total:0};old.count++;old.total+=entry.amount;grouped.set(key,old);
 }
 return [...grouped.values()].map(item=>({...item,label:item.key==='none'?'Sem categoria':expenseCategories.find(([key])=>key===item.key)[1]})).sort((a,b)=>b.total-a.total||a.label.localeCompare(b.label,'pt-BR'));
}
