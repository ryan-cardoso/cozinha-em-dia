import test from 'node:test';
import assert from 'node:assert/strict';
import {makeDayReview,dayReviewStatus,validateDayReviews} from '../dist/day-review.mjs';
import {blankState,validateState} from '../dist/db.js';
import {restoreValidatedBackup} from '../dist/restore.mjs';
import {compareSales} from '../dist/comparison.mjs';

const date='2026-11-12',sale={id:'sale',type:'sale',description:'Venda',date,amount:5000,settled:false,settledDate:null};
test('zero só é mostrado depois de confirmado e uma venda posterior pede nova conferência',()=>{
 const review=makeDayReview([],date,'2026-11-12T15:00:00.000Z'),reviews={[date]:review};
 assert.equal(dayReviewStatus({},[],date),'unreviewed');
 assert.equal(dayReviewStatus(reviews,[],date),'noSales');
 assert.equal(dayReviewStatus(reviews,[sale],date),'changed');
 assert.equal(dayReviewStatus({[date]:makeDayReview([sale],date)},[sale],date),'reviewed');
});
test('alterações em valor ou pagamentos do dia indicam que a conferência precisa ser refeita',()=>{
 const reviews={[date]:makeDayReview([sale],date)};
 assert.equal(dayReviewStatus(reviews,[{...sale,amount:6000}],date),'changed');
 assert.equal(dayReviewStatus(reviews,[{...sale,settled:true,settledDate:date}],date),'changed');
 assert.equal(dayReviewStatus(reviews,[sale],date),'reviewed');
});
test('conferência é validada no backup e cópia antiga continua compatível',async()=>{
 const data=blankState();data.dayReviews[date]=makeDayReview([],date);
 assert.equal(validateDayReviews(data.dayReviews),true);assert.equal(validateState(data),true);
 const restored=await restoreValidatedBackup({format:'cozinha-em-dia-backup',version:1,data},0,async()=>{});
 assert.equal(dayReviewStatus(restored.dayReviews,restored.entries,date),'noSales');
 delete data.dayReviews;assert.equal(validateState(data),true);
 const old=await restoreValidatedBackup({format:'cozinha-em-dia-backup',version:1,data},0,async()=>{});
 assert.deepEqual(old.dayReviews,{});
 assert.equal(validateDayReviews({'2026-02-30':{status:'noSales',signature:'x',closedAt:'x'}}),false);
});
test('comparação diária usa zero confirmado, sem tratar ausência de dados como zero',()=>{
 const yesterday={...sale,id:'yesterday',date:'2026-11-11'},entries=[yesterday];
 const reviews={[date]:makeDayReview(entries,date)};
 assert.equal(compareSales(entries,'day',date,date,reviews).percent,-100);
 assert.equal(compareSales(entries,'day',date,date,{}).percent,null);
});
