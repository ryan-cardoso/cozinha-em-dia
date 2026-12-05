import {parseDate,todayISO} from './calculations.mjs?v=20261204-validacao';
import {applyPayments} from './finance.mjs?v=20261204-validacao';
import {bundleSnapshots} from './inventory.mjs?v=20261204-validacao';
import {validSaleQuantity} from './sales-units.mjs?v=20261204-validacao';

export function orderSale(order,details,{products=[],ingredients=[],entries=[],adjustments=[]}={}){
 const {id,date,amount,deposit=0,depositDate=date,paymentId}=details;
 if(!order||order.saleId||order.status==='cancelled')throw new Error('Esta encomenda não está disponível para registrar uma venda.');
 if(!id||!parseDate(date)||date>todayISO())throw new Error('Informe uma data de venda que já tenha ocorrido.');
 if(!Number.isSafeInteger(amount)||amount<1||amount>100000000000)throw new Error('Informe um valor de venda válido.');
 if(!Number.isSafeInteger(deposit)||deposit<0||deposit>amount)throw new Error('O sinal não pode ser maior que o valor total.');
 if(deposit&&(!paymentId||!parseDate(depositDate)||depositDate<date||depositDate>todayISO()))throw new Error('Confira a data em que o sinal foi recebido.');
 const description=`Encomenda: ${order.description}${order.customer?' · '+order.customer:''}`.slice(0,150);
 const sale={id,type:'sale',description,date,amount,dueDate:order.deliveryDate>=date?order.deliveryDate:null,settled:false,settledDate:null,created:new Date().toISOString(),orderId:order.id,stockDate:order.status==='done'?order.completedDate:null,stockRecordedAt:order.status==='done'?(order.completedAt||new Date().toISOString()):null};
 if(order.productId){
  const product=products.find(x=>x.id===order.productId);
  if(!product||!validSaleQuantity(order.productQty,order.productMeasure)||order.productMeasure!==(product.saleMeasure||'unit'))throw new Error('Confira o produto e a quantidade da encomenda.');
  sale.productId=product.id;sale.productQty=order.productQty;sale.productMeasure=order.productMeasure;
  const snap=bundleSnapshots([{productId:product.id,quantity:order.productQty}],products,ingredients,entries,adjustments,date);
  if(snap.costSnapshot!==null&&(!Number.isSafeInteger(snap.costSnapshot)||snap.costSnapshot>100000000000))throw new Error('O custo da encomenda ficou alto demais.');
  Object.assign(sale,snap);
 }
 return deposit?applyPayments(sale,[{id:paymentId,date:depositDate,amount:deposit,fee:null}]):sale;
}
export function ordersOnDate(orders,date){
 return (orders||[]).filter(o=>o.deliveryDate===date&&o.status!=='cancelled').sort((a,b)=>{
  // Hora em branco é uma entrega a combinar, não um horário anterior a 00:00.
  if(Boolean(a.time)!==Boolean(b.time))return a.time?-1:1;
  return (a.time||'').localeCompare(b.time||'')||a.description.localeCompare(b.description,'pt-BR');
 });
}
