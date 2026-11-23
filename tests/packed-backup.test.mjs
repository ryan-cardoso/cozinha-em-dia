import test from 'node:test';
import assert from 'node:assert/strict';
import {blankState} from '../dist/db.js';
import {inspectBackupPayload} from '../dist/restore.mjs';
import {makeBackupFile,openBackupFile,backupKind} from '../dist/backup-file.mjs';

function fixture(count) {
 const data=blankState();
 data.settings.name='Café com pão';
 const item={name:'Café em grãos'.padEnd(100,'ç'),amount:720,ingredientId:null,quantityBase:null,unitKind:null};
 const lines=Array.from({length:30},()=>item);
 const entry={type:'purchase',date:'2026-11-01',description:'Mercado\ncom café',amount:21600,settled:true,settledDate:'2026-11-01',lines};
 data.entries=Array.from({length:count},(_,i)=>({...entry,id:String(i)}));
 return {format:'cozinha-em-dia-backup',version:1,exportedAt:'2026-11-02T12:00:00Z',data};
}
test('cópias pequenas continuam em JSON com e sem senha',async()=>{
 const input=fixture(1);
 for(const pass of [null,'senha-de-teste']){
  const file=await makeBackupFile(input,pass);
  assert.equal(file.extension,'json');assert.equal(await backupKind(file.blob),'json');
  if(pass)assert.deepEqual(await openBackupFile(file.blob),{locked:true});
  assert.deepEqual((await openBackupFile(file.blob,pass)).payload,input);
 }
});
test('restaura mais de 64 MiB de registros com linhas acentuadas e todas as coleções',async()=>{
 const input=fixture(9000),estimated=Buffer.byteLength(JSON.stringify(input.data.entries[0]))*input.data.entries.length;
 assert.ok(estimated>64*1024*1024);
 const {blob,extension}=await makeBackupFile(input);
 assert.equal(extension,'ced');assert.equal(await backupKind(blob),'packed');
 const {payload}=await openBackupFile(blob);assert.equal(inspectBackupPayload(payload).entries,9000);
 assert.deepEqual(payload.data.entries.at(-1),input.data.entries.at(-1));assert.deepEqual(payload.data.settings,input.data.settings);
 assert.deepEqual(Object.keys(payload.data).sort(),Object.keys(input.data).sort());
 await assert.rejects(openBackupFile(blob.slice(0,-10)));
});
test('cópia compactada protegida exige a senha e detecta conteúdo danificado',async()=>{
 const input=fixture(9000),password='senha-de-teste-única';
 const {blob,extension}=await makeBackupFile(input,password);assert.equal(extension,'ced');
 assert.equal(await backupKind(blob),'protected');assert.deepEqual(await openBackupFile(blob),{locked:true});
 await assert.rejects(openBackupFile(blob,'incorreta'),/Senha/);
 const opened=await openBackupFile(blob,password);assert.equal(inspectBackupPayload(opened.payload).entries,9000);
 const last=new Uint8Array(await blob.slice(-1).arrayBuffer());last[0]^=23;
 await assert.rejects(openBackupFile(new Blob([blob.slice(0,-1),last]),password),/danificado/);
});
