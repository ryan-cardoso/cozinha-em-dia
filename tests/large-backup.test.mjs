import test from 'node:test';
import assert from 'node:assert/strict';
import {blankState} from '../dist/db.js';
import {encryptBackup,decryptBackup,serializeBackup,assertBackupSize,MAX_BACKUP_BYTES} from '../dist/backup.mjs';
import {restoreValidatedBackup} from '../dist/restore.mjs';

test('cópia grande gerada pelo app pode ser validada e restaurada',async()=>{
 const data=blankState();data.settings.name='Negócio teste';
 data.entries=Array.from({length:50000},(_,i)=>({id:String(i),type:'sale',description:'Venda '.padEnd(145,'x'),amount:1000,date:'2026-11-16',settled:false,settledDate:null,created:'2026-11-16T10:00:00.000Z'}));
 const payload={format:'cozinha-em-dia-backup',version:1,data};
 const plain=serializeBackup(payload);assert.ok(new Blob([plain]).size>12000000);
 assertBackupSize(new Blob([plain]).size);
 const restored=await restoreValidatedBackup(JSON.parse(plain),4,async()=>{});assert.equal(restored.entries.length,50000);
 const encrypted=await encryptBackup(payload,'teste-seguro-123');
 const protectedText=serializeBackup(encrypted);assertBackupSize(new Blob([protectedText]).size);
 const opened=await decryptBackup(JSON.parse(protectedText),'teste-seguro-123');
 assert.equal((await restoreValidatedBackup(opened,5,async()=>{})).entries.length,50000);
});
test('limite é o mesmo antes de criar ou restaurar uma cópia',()=>{
 assert.doesNotThrow(()=>assertBackupSize(MAX_BACKUP_BYTES));
 assert.throws(()=>assertBackupSize(MAX_BACKUP_BYTES+1),/limite de 64 MiB/);
});
