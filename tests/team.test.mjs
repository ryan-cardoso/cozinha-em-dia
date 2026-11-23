import test from 'node:test';
import assert from 'node:assert/strict';
import {blankState} from '../dist/db.js';
import {editedDraft,serverDraft,syncedDraft} from '../dist/team-local.mjs';
import {makeHosted} from '../billing/worker.mjs';
import {simulationDatabase} from '../scripts/simulate-d1.mjs';

const owner='proprietario',editor='socio',viewer='leitor';
const fixture=()=>{
  const DB=simulationDatabase();
  const id=crypto.randomUUID(),now=Date.UTC(2026,10,23),origin='https://cozinha.test';
  const service=makeHosted({clock:()=>now});
  function call(path,user,body){
    const headers={};
    if(body!==undefined)Object.assign(headers,{Origin:origin,'Content-Type':'application/json'});
    if(user)Object.assign(headers,{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.test'});
    return service.fetch(new Request(origin+'/api/team/'+path,{method:body===undefined?'GET':'POST',
      headers,body:body===undefined?undefined:JSON.stringify(body)}),{DB});
  }
  const state=blankState();state.settings.name='Marmitas de teste';
  return {call,id,state,open:async()=>assert.equal((await call('create',owner,{id,state})).status,200)};
};
test('somente contas convidadas consultam a cópia e somente o proprietário controla permissões',async()=>{
  const f=fixture();await f.open();
  const res=await f.call(f.id+'/invite',owner,{email:viewer+'@example.test',role:'viewer'});
  assert.equal(res.status,200);const {code}=await res.json();
  assert.equal((await f.call('accept',editor,{code})).status,404);
  assert.equal((await f.call(f.id+'/snapshot',null)).status,401);
  assert.equal((await f.call(f.id+'/snapshot',viewer)).status,404);
  assert.equal((await f.call('accept',viewer,{code})).status,200);
  const record=await(await f.call(f.id+'/snapshot',viewer)).json();
  assert.equal(record.role,'viewer');assert.equal(record.state.settings.name,f.state.settings.name);
  assert.equal((await f.call(f.id+'/snapshot',viewer,{base:0,state:f.state,mutation:crypto.randomUUID()})).status,403);
  assert.equal((await f.call(f.id+'/members',viewer)).status,403);
  assert.equal((await f.call(f.id+'/revoke',owner,{user:viewer})).status,200);
  assert.equal((await f.call(f.id+'/snapshot',viewer)).status,404);
  assert.equal((await f.call('accept',viewer,{code})).status,409);
});
test('editor sincroniza, repetição não duplica e versão conflitante não sobrescreve',async()=>{
  const f=fixture();await f.open();
  const {code}=await(await f.call(f.id+'/invite',owner,{email:editor+'@example.test',role:'editor'})).json();
  await f.call('accept',editor,{code});
  const state=structuredClone(f.state);state.settings.name='Cozinha em equipe';state.revision++;
  const update={base:0,state,mutation:crypto.randomUUID()};
  assert.equal((await(await f.call(f.id+'/snapshot',editor,update)).json()).revision,1);
  assert.equal((await(await f.call(f.id+'/snapshot',editor,update)).json()).revision,1);
  assert.equal((await f.call(f.id+'/snapshot',owner,{...update,mutation:crypto.randomUUID()})).status,409);
  const snap=await(await f.call(f.id+'/snapshot',owner)).json();
  assert.equal(snap.state.settings.name,'Cozinha em equipe');
});
test('rascunho offline sobrevive à troca de versão e a outra gravação durante sincronização',()=>{
  const {state,id}=fixture(),base={id,state,role:'owner',revision:2};
  const origin=serverDraft(base,null);
  const first=editedDraft(origin,{...state,revision:1},0,'primeira');
  const newest=editedDraft(first,{...state,revision:2},1,'segunda');
  assert.throws(()=>editedDraft(newest,state,0,'desatualizada'));
  const sent=syncedDraft(newest,first,{revision:3,updated:1});
  assert.equal(sent.dirty,true);assert.equal(sent.revision,3);
  const pulled=serverDraft({...base,revision:9},sent);
  assert.equal(pulled.dirty,false);assert.equal(pulled.savedDraft.revision,2);
});


test('somente o proprietário altera o papel e pode cancelar um convite pendente',async()=>{
 const f=fixture();await f.open();
 const first=await f.call(f.id+'/invite',owner,{email:viewer+'@example.test',role:'viewer'});
 const {code}=await first.json();
 const {invites}=await(await f.call(f.id+'/members',owner)).json();
 assert.equal(invites.length,1);
 assert.equal((await f.call(f.id+'/cancel-invite',owner,{digest:invites[0].digest})).status,200);
 assert.equal((await f.call('accept',viewer,{code})).status,404);
 const again=await(await f.call(f.id+'/invite',owner,{email:viewer+'@example.test',role:'viewer'})).json();
 await f.call('accept',viewer,{code:again.code});
 assert.equal((await f.call(f.id+'/role',viewer,{user:viewer,role:'editor'})).status,403);
 assert.equal((await f.call(f.id+'/role',owner,{user:viewer,role:'editor'})).status,200);
 assert.equal((await(await f.call(f.id+'/snapshot',viewer)).json()).role,'editor');
});
