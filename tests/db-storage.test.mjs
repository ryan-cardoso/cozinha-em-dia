import test from 'node:test';
import assert from 'node:assert/strict';

// Shim leve de IndexedDB em memória: permite testar dist/db.js sem navegador e sem dependências npm.
// Implementa apenas o subconjunto usado pelo aplicativo: open, transaction, get/put/delete,
// openCursor com IDBKeyRange.bound, oncomplete/onerror/onabort e abort().
function memoryIndexedDB(){
 const databases=new Map();
 const fire=fn=>{if(typeof fn==='function')queueMicrotask(fn);};
 class StoreNames{constructor(db){this.db=db;}contains(name){return this.db.stores.has(name);}}
 class Database{
  constructor(name){this.name=name;this.version=0;this.stores=new Map();this.objectStoreNames=new StoreNames(this);this.onversionchange=null;this.closed=false;}
  createObjectStore(name){if(!this.stores.has(name))this.stores.set(name,new Map());}
  close(){this.closed=true;}
  transaction(names,mode){return new Transaction(this,Array.isArray(names)?names:[names],mode);}
 }
 class Transaction{
  constructor(db,names,mode){this.db=db;this.mode=mode;this.aborted=false;this.error=null;this.pending=0;this.oncomplete=null;this.onerror=null;this.onabort=null;}
  objectStore(name){const store=this.db.stores.get(name);if(!store)throw new Error('Object store não encontrada: '+name);return new ObjectStore(this,store);}
  abort(){if(this.aborted)return;this.aborted=true;this.pending=0;fire(()=>this.onabort?.());}
  settle(){if(this.aborted||this.pending>0)return;queueMicrotask(()=>{if(!this.aborted&&this.pending===0)this.oncomplete?.();});}
 }
 class ObjectStore{
  constructor(tx,store){this.tx=tx;this.store=store;}
  _request(run){
   const req={result:undefined,error:null,onsuccess:null,onerror:null};
   this.tx.pending++;
   queueMicrotask(()=>{
    this.tx.pending--;
    if(this.tx.aborted)return;
    try{req.result=run();}
    catch(error){req.error=error;fire(()=>this.tx.onerror?.());this.tx.settle();return;}
    fire(()=>req.onsuccess?.());
    this.tx.settle();
   });
   return req;
  }
  get(key){return this._request(()=>{const value=this.store.get(key);return value===undefined?undefined:structuredClone(value);});}
  put(value,key){return this._request(()=>{this.store.set(key,structuredClone(value));});}
  delete(key){return this._request(()=>{this.store.delete(key);});}
  openCursor(range){
   const req={result:undefined,error:null,onsuccess:null,onerror:null};
   this.tx.pending++;
   const entries=[...this.store.entries()]
    .filter(([key])=>!range||range.includes(key))
    .sort((a,b)=>String(a[0])<String(b[0])?-1:String(a[0])>String(b[0])?1:0);
   let index=-1;
   const deliver=()=>{
    index++;
    if(this.tx.aborted)return;
    req.result=index<entries.length?{key:entries[index][0],value:structuredClone(entries[index][1]),continue(){deliver();}}:null;
    fire(()=>req.onsuccess?.());
   };
   queueMicrotask(()=>{this.tx.pending--;deliver();this.tx.settle();});
   return req;
  }
 }
 const idb={
  databases,
  IDBKeyRange:{bound(lower,upper,lowerOpen=false,upperOpen=false){return {includes:key=>(lowerOpen?key>lower:key>=lower)&&(upperOpen?key<upper:key<=upper)};}},
  open(name,version){
   const req={result:null,error:null,onupgradeneeded:null,onsuccess:null,onerror:null,onblocked:null};
   queueMicrotask(()=>{
    let database=databases.get(name);
    const fresh=!database;
    if(!database){database=new Database(name);databases.set(name,database);}
    req.result=database;
    if(fresh||database.version<version){
     database.version=version;
     try{req.onupgradeneeded?.();}
     catch(error){req.error=error;fire(()=>req.onerror?.());return;}
    }
    fire(()=>req.onsuccess?.());
   });
   return req;
  },
 };
 return idb;
}

// Cada instância de módulo db.js recebe um banco próprio (a query diferencia a URL do módulo no Node).
let shimCounter=0;
async function freshDb(){
 const idb=memoryIndexedDB();
 globalThis.indexedDB=idb;
 globalThis.IDBKeyRange=idb.IDBKeyRange;
 return import(`../dist/db.js?shim=${++shimCounter}`);
}

test('readState devolve estado em branco normalizado quando o banco está vazio',async()=>{
 const db=await freshDb();
 await db.openDB();
 const state=await db.readState();
 assert.equal(state.schema,1);
 assert.equal(state.revision,0);
 assert.equal(state.settings.name,'');
 assert.equal(state.settings.mode,'simple');
 assert.deepEqual(state.entries,[]);
 assert.deepEqual(state.products,[]);
 assert.deepEqual(state.orders,[]);
 assert.deepEqual(state.ingredients,[]);
 assert.deepEqual(state.inventoryAdjustments,[]);
 assert.deepEqual(state.ingredientAliases,[]);
 assert.deepEqual(state.dayReviews,{});
});

test('readState completa registros antigos sem coleções novas',async()=>{
 const db=await freshDb();
 await db.openDB();
 const legacy={schema:1,settings:{name:'Antigo',mode:'simple',days:null,fixedMonthly:null,variableRate:null,ownerGoal:null,profitGoal:null,capacityUnits:null,capacityPrice:null}};
 await db.writeState(legacy,0);
 const state=await db.readState();
 assert.equal(state.revision,0);
 assert.deepEqual(state.orders,[]);
 assert.deepEqual(state.ingredients,[]);
 assert.deepEqual(state.inventoryAdjustments,[]);
 assert.deepEqual(state.ingredientAliases,[]);
 assert.deepEqual(state.dayReviews,{});
});

test('writeState grava o estado e recusa revisão divergente de outra aba',async()=>{
 const db=await freshDb();
 await db.openDB();
 const first=await db.readState();
 const next=structuredClone(first);
 next.settings.name='Padaria da Esquina';
 next.revision=1;
 next.entries.push({id:'e1',type:'sale',description:'Venda',amount:1000,date:'2026-12-01',settled:true,settledDate:'2026-12-01'});
 await db.writeState(next,0);
 const back=await db.readState();
 assert.equal(back.settings.name,'Padaria da Esquina');
 assert.equal(back.revision,1);
 assert.equal(back.entries.length,1);
 // Aba com revisão defasada não sobrescreve o que foi gravado.
 const stale=structuredClone(back);
 stale.settings.name='Alteração fantasma';
 stale.revision=2;
 await assert.rejects(db.writeState(stale,0),/outra aba/i);
 const still=await db.readState();
 assert.equal(still.settings.name,'Padaria da Esquina');
 assert.equal(still.revision,1);
 // Com a revisão correta a gravação volta a funcionar.
 const updated=structuredClone(still);
 updated.settings.name='Corrigido';
 updated.revision=2;
 await db.writeState(updated,1);
 assert.equal((await db.readState()).settings.name,'Corrigido');
});

test('resetLocalData apaga a cópia local e devolve o estado em branco',async()=>{
 const db=await freshDb();
 await db.openDB();
 const state=await db.readState();
 state.settings.name='Negócio temporário';
 state.revision=1;
 state.entries.push({id:'e1',type:'expense',description:'Conta',amount:500,date:'2026-12-02',settled:true,settledDate:'2026-12-02'});
 await db.writeState(state,0);
 await db.resetLocalData();
 const empty=await db.readState();
 assert.equal(empty.settings.name,'');
 assert.equal(empty.revision,0);
 assert.deepEqual(empty.entries,[]);
 // Após limpar, a revisão volta a ser 0 e novos dados podem ser gravados.
 const fresh=structuredClone(empty);
 fresh.settings.name='Recomeço';
 fresh.revision=1;
 await db.writeState(fresh,0);
 assert.equal((await db.readState()).settings.name,'Recomeço');
});

test('teamDraft lê, grava, transforma e apaga rascunhos; localTeams os lista',async()=>{
 const db=await freshDb();
 await db.openDB();
 assert.equal(await db.teamDraft('t1'),null);
 await db.teamDraft('t1',draft=>({...draft??{},id:'t1',name:'Cópiade Ana',role:'editor',dirty:false,revision:3,savedDraft:{entries:[]}}));
 const raw=await db.teamDraft('t1');
 assert.equal(raw.name,'Cópiade Ana');
 assert.equal(raw.revision,3);
 const teams=await db.localTeams();
 assert.equal(teams.length,1);
 assert.equal(teams[0].id,'t1');
 assert.equal(teams[0].name,'Cópiade Ana');
 assert.equal(teams[0].hasSavedDraft,true);
 // O estado principal não aparece como equipe.
 await db.writeState({...db.blankState(),revision:1,settings:{...db.blankState().settings,name:'Principal'}},0);
 assert.equal((await db.localTeams()).length,1);
 // Transformação devolvendo null apaga o rascunho.
 await db.teamDraft('t1',()=>null);
 assert.equal(await db.teamDraft('t1'),null);
 assert.deepEqual(await db.localTeams(),[]);
});

test('teamDraft aborta sem gravar quando a transformação falha',async()=>{
 const db=await freshDb();
 await db.openDB();
 await db.teamDraft('t2',()=>({name:'Cópia ok',revision:1}));
 await assert.rejects(db.teamDraft('t2',()=>{throw new Error('falha na transformação');}),/falha na transformação/);
 assert.equal((await db.teamDraft('t2')).name,'Cópia ok');
});

test('validateState recusa estados corrompidos sem tocar no banco',async()=>{
 const db=await freshDb();
 await db.openDB();
 assert.equal(db.validateState(db.blankState()),true);
 const broken=structuredClone(db.blankState());
 broken.settings.name='Teste';
 broken.entries.push({id:'e1',type:'sale',description:'Venda',amount:0,date:'2026-12-01',settled:true,settledDate:'2026-12-01'});
 assert.equal(db.validateState(broken),false);
 broken.entries[0].amount=1000;
 broken.entries[0].settledDate=null;
 assert.equal(db.validateState(broken),false);
 assert.equal(db.validateState(null),false);
 assert.equal(db.validateState({schema:2}),false);
});