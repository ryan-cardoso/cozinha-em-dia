import test from 'node:test';
import assert from 'node:assert/strict';
import {Conferencia} from '../dist/supplier-engine.mjs';

const row=(nome,values={})=>({id:'001',nome,preco:'8,00',unidade:'KG',quantidade:'1',...values});
const old=row('tomate');
const confirm={descricoesConfirmadas:new Set(['001'])};
const compare=(other, options)=>Conferencia.conferir([old],[other],options).linhas[0];

test('maiúsculas e espaços não travam o reajuste do mesmo código',()=>{
 const before=row('  Tomate  italiano ');
 const after=row('tomate italiano',{preco:'10,00'});
 const got=Conferencia.conferir([before],[after]).linhas[0];
 assert.equal(got.status,'Mudou');assert.equal(got.variacao.texto,'+25,00%');
 assert.equal(compare(row('Tomate')).status,'Igual');
});
test('t0mate só é liberado por confirmação explícita e somente na comparação atual',()=>{
 const other=row('t0mate',{preco:'10,00'});
 const pending=compare(other);assert.equal(pending.status,'Revisar');assert.equal(pending.sugestaoDescricao,true);assert.equal(pending.variacao,null);
 const accepted=compare(other,confirm);assert.equal(accepted.status,'Mudou');assert.equal(accepted.variacao.texto,'+25,00%');
 assert.equal(compare(other).status,'Revisar');
});
test('não funde nomes diferentes, códigos ausentes ou códigos diferentes',()=>{
 for(const [name,values,status] of [['tomate cereja',{},'Revisar'],['Tomate',{id:'002'},'Novo na lista'],['t0mate',{id:''},'Revisar'],['t0mate',{unidade:'L'},'Revisar']]){
  const r=compare(row(name,values),confirm);assert.equal(r.status,status);assert.equal(r.sugestaoDescricao,false);
 }
});
test('não confunde números no tamanho nem permite ultrapassar duplicidades',()=>{
 const got=Conferencia.conferir([row('tomate 10')],[row('tomate 1o')],confirm).linhas[0];
 assert.equal(got.status,'Revisar');assert.equal(got.sugestaoDescricao,false);
 const duplicate=Conferencia.conferir([old,old],[row('t0mate')],confirm).linhas[0];
 assert.equal(duplicate.status,'Revisar');assert.equal(duplicate.sugestaoDescricao,false);
});
