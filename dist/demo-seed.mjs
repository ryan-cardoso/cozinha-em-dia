import {todayISO,shiftPeriod} from './calculations.mjs?v=20261221b';

// Um negócio fictício completo para a demonstração em um clique.
// Determinístico: a mesma data de referência produz exatamente o mesmo estado,
// o que permite testar o seed com o validador estrito do aplicativo.
export function buildDemoState(referenceDate = todayISO()){
 const R = referenceDate;
 const day = offset => shiftPeriod('day', R, offset);
 const prevMonth = shiftPeriod('month', R, -1);
 const lastMonth = d => `${prevMonth.slice(0, 8)}${String(d).padStart(2, '0')}`;
 const stamp = date => `${date}T12:00:00.000Z`;
 // Valores em centavos, quantidades na base do ingrediente (g, ml ou unidade).
 const movement = (id, type, description, amount, date, extra = {}) => ({
  id, type, description, amount, date,
  settled: extra.settled ?? true,
  settledDate: extra.settled === false ? null : extra.settledDate ?? date,
  created: extra.created ?? stamp(date),
  ...(extra.dueDate !== undefined ? {dueDate: extra.dueDate} : {}),
  ...(extra.ingredientId ? {ingredientId: extra.ingredientId, quantityBase: extra.quantityBase, estimateEligible: true} : {}),
  ...(extra.costSnapshot !== undefined ? {costSnapshot: extra.costSnapshot} : {}),
  ...(extra.category ? {category: extra.category} : {}),
  ...(extra.fixedEligible ? {fixedEligible: true} : {}),
  ...(extra.product ? {productId: extra.product.id, productQty: extra.product.qty, productMeasure: extra.product.measure} : {}),
  ...(extra.saleItems ? {saleItems: extra.saleItems} : {}),
  ...(extra.payments ? {payments: extra.payments} : {}),
 });

 const ingredients = [
  {id:'demo-carne', name:'Carne bovina (músculo)', kind:'weight', yieldRate:7500, minStockBase:2000},
  {id:'demo-pao', name:'Pão francês', kind:'unit', yieldRate:10000},
  {id:'demo-queijo', name:'Queijo minas fresco', kind:'weight', yieldRate:9500},
  {id:'demo-frango', name:'Frango (safrinha)', kind:'weight', yieldRate:8500},
  {id:'demo-tomate', name:'Tomate', kind:'weight', yieldRate:8000, minStockBase:1000},
  {id:'demo-embalagem', name:'Embalagem de lanche', kind:'unit', yieldRate:10000, minStockBase:60},
  {id:'demo-gas', name:'Gás de cozinha (botijão)', kind:'unit', yieldRate:10000},
  {id:'demo-oleo', name:'Óleo de soja', kind:'volume', yieldRate:10000},
 ];

 const products = [
  {id:'demo-xburger', name:'X-Burger da Casa', price:1800, cost:780, saleMeasure:'unit',
   recipe:{yieldQty:1, components:[
    {ingredientId:'demo-pao', qtyBase:1},
    {ingredientId:'demo-carne', qtyBase:120},
    {ingredientId:'demo-queijo', qtyBase:30},
    {ingredientId:'demo-tomate', qtyBase:20},
    {ingredientId:'demo-embalagem', qtyBase:1}]}},
  {id:'demo-xsalada', name:'X-Salada Supreme', price:2150, cost:950, saleMeasure:'unit',
   recipe:{yieldQty:1, components:[
    {ingredientId:'demo-pao', qtyBase:1},
    {ingredientId:'demo-carne', qtyBase:120},
    {ingredientId:'demo-queijo', qtyBase:45},
    {ingredientId:'demo-tomate', qtyBase:35},
    {ingredientId:'demo-embalagem', qtyBase:1}]}},
  {id:'demo-sanduba', name:'Sanduíche de frango', price:1650, cost:700, saleMeasure:'unit',
   recipe:{yieldQty:1, components:[
    {ingredientId:'demo-pao', qtyBase:1},
    {ingredientId:'demo-frango', qtyBase:110},
    {ingredientId:'demo-queijo', qtyBase:25},
    {ingredientId:'demo-tomate', qtyBase:15},
    {ingredientId:'demo-embalagem', qtyBase:1}]}},
  {id:'demo-refri', name:'Refrigerante lata 350 ml', price:600, cost:350, saleMeasure:'unit', recipe:null},
  {id:'demo-marmita', name:'Marmita de frango (por quilo)', price:3900, cost:1950, saleMeasure:'weight', recipe:null},
 ];

 const sales = [
  movement('demo-v1', 'sale', 'X-Burgers e refrigerantes no almoço', 9600, day(0), {
   costSnapshot: 4520,
   product: {id:'demo-xburger', qty:4, measure:'unit'},
   saleItems: [
    {productId:'demo-xburger', name:'X-Burger da Casa', quantity:4, measure:'unit', unitPrice:1800},
    {productId:'demo-refri', name:'Refrigerante lata 350 ml', quantity:4, measure:'unit', unitPrice:600},
   ],
  }),
  movement('demo-v2', 'sale', 'X-Saladas no almoço', 6450, day(-1), {costSnapshot: 2850, product: {id:'demo-xsalada', qty:3, measure:'unit'}}),
  movement('demo-v3', 'sale', 'Vendas do dia', 7200, day(-2), {costSnapshot: 3100}),
  movement('demo-v4', 'sale', 'Sanduíches de frango', 3300, day(-3), {costSnapshot: 1400, product: {id:'demo-sanduba', qty:2, measure:'unit'}}),
  movement('demo-v5', 'sale', 'Encomenda da firma — recebimento parcial', 5400, day(-4), {
   settled: false, dueDate: day(3),
   payments: [{id:'demo-pay1', date: day(-4), amount: 2400, fee: 0}],
  }),
  movement('demo-v6', 'sale', 'Venda fiado — Sr. Nelson', 1800, day(-5), {settled: false, dueDate: day(-2)}),
  movement('demo-v7', 'sale', 'Vendas do dia', 5600, day(-6), {costSnapshot: 2400}),
  movement('demo-v8', 'sale', 'Vendas do dia', 9800, lastMonth(12), {costSnapshot: 4200}),
  movement('demo-v9', 'sale', 'Encomendas da semana', 8700, lastMonth(8), {costSnapshot: 3700}),
 ];

 // Compras com quantidade e valor alimentam estoque, custo de receita e tendência.
 // Pão, carne e tomate têm duas compras com reajuste recente para o card de aumentos.
 const purchases = [
  ['demo-c1', 'Pão francês — Padaria Star', 82500, day(-3), 'demo-pao', 1000],
  ['demo-c2', 'Carne bovina — açougue', 14100, day(-5), 'demo-carne', 6000],
  ['demo-c3', 'Tomate — feira', 2820, day(-2), 'demo-tomate', 2000],
  ['demo-c4', 'Pão francês — Padaria Star', 75000, day(-30), 'demo-pao', 1000],
  ['demo-c5', 'Carne bovina — açougue', 17600, day(-25), 'demo-carne', 8000],
  ['demo-c6', 'Tomate — feira', 2600, day(-9), 'demo-tomate', 2000],
  ['demo-c7', 'Queijo minas — laticínio', 9900, day(-10), 'demo-queijo', 3000],
  ['demo-c8', 'Frango — resfriado', 6500, day(-12), 'demo-frango', 5000],
  ['demo-c9', 'Embalagens de lanche', 19000, day(-15), 'demo-embalagem', 1000],
  ['demo-c10', 'Botijão de gás', 26000, day(-20), 'demo-gas', 2],
  ['demo-c11', 'Óleo de soja', 3200, day(-14), 'demo-oleo', 5000],
 ].map(([id, description, amount, date, ingredientId, quantityBase]) =>
  movement(id, 'purchase', description, amount, date, {ingredientId, quantityBase}));

 const expenses = [
  movement('demo-e1', 'expense', 'Aluguel do ponto', 180000, day(-10), {category:'rent', fixedEligible:true}),
  movement('demo-e2', 'expense', 'Energia elétrica', 24500, day(-8), {category:'utilities', fixedEligible:true}),
  movement('demo-e3', 'expense', 'Internet e telefone', 11990, day(-6), {category:'communications'}),
  movement('demo-e4', 'expense', 'Aluguel do próximo mês', 180000, day(5), {settled:false, dueDate:day(5), category:'rent', fixedEligible:true}),
 ];

 const withdrawals = [
  movement('demo-w1', 'withdrawal', 'Retirada pessoal — Ana', 35000, day(-7)),
  movement('demo-w2', 'withdrawal', 'Retirada pessoal — Ana', 28000, day(-1)),
 ];

 // Contagem de tomate abaixo do mínimo, depois da última compra: acende o card de estoque.
 const inventoryAdjustments = [
  {id:'demo-a1', ingredientId:'demo-tomate', kind:'count', date: day(-1), qtyBase: 800, created: `${day(-1)}T09:00:00.000Z`},
 ];

 const orders = [
  {id:'demo-encomenda', description:'Encomenda — festa da firma', customer:'Escritório Rodrigues',
   notes:'Entregar até as 18h. Ligar na véspera para confirmar.',
   deliveryDate: day(2), time:'18:00', status:'open', completedDate:null, completedAt:null,
   total: 27000, productId:'demo-xburger', productQty:15, productMeasure:'unit', saleId:null,
   created: stamp(day(-1))},
 ];

 return {
  schema:1,
  revision:0,
  settings:{
   name:'Lanches da Ana',
   mode:'detail',
   days:26,
   fixedMonthly:320000,
   variableRate:3500,
   ownerGoal:250000,
   profitGoal:150000,
   capacityUnits:120,
   capacityPrice:1800,
   openWeekdays:[1,2,3,4,5,6],
   openingBalance:150000,
   openingDate: day(-60),
  },
  entries:[...sales, ...purchases, ...expenses, ...withdrawals],
  products,
  orders,
  ingredients,
  inventoryAdjustments,
  ingredientAliases:[],
  dayReviews:{},
  createdAt: stamp(R),
 };
}