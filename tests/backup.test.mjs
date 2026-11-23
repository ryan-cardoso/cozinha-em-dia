import test from 'node:test';
import assert from 'node:assert/strict';
import {blankState,validateState} from '../dist/db.js';

test('um backup válido com dados e datas permanece aceito',()=>{
 const state=blankState();state.settings.name='Exemplo';state.entries.push({id:'1',type:'sale',description:'Venda',amount:50000,date:'2026-11-01',settled:false,settledDate:null,created:'2026-11-01T10:00:00Z'});state.products.push({id:'2',name:'Marmita',price:2500,cost:null});assert.equal(validateState(state),true);
});
test('backup inválido não passa na conferência anterior à restauração',()=>{
 const a=blankState();a.entries=[{id:'1',type:'sale',description:'Venda',amount:50000,date:'2026-11-31',settled:false,settledDate:null}];assert.equal(validateState(a),false);
 const b=blankState();b.entries=[{id:'1',type:'sale',description:'Venda',amount:-5,date:'2026-11-01',settled:false,settledDate:null}];assert.equal(validateState(b),false);
 const c=blankState();c.products=[{id:'2',name:'A',price:2500,cost:null},{id:'2',name:'B',price:2500,cost:null}];assert.equal(validateState(c),false);
});
test('backup da versão anterior segue aceito após adição de ingredientes',()=>{const old=blankState();delete old.ingredients;delete old.settings.capacityUnits;delete old.settings.capacityPrice;assert.equal(validateState(old),true);});
