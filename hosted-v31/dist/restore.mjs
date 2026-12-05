import {validateState,writeState} from './db.js?v=20261205-correcoes';
import { todayISO, parseDate } from './calculations.mjs?v=20261205-correcoes';
export function inspectBackupPayload(payload,{reference=todayISO()}={}){
 if(parseDate(reference)&&Array.isArray(payload?.data?.entries)&&payload.data.entries.some(entry=>entry&&(entry.settled&&typeof entry.settledDate==='string'&&entry.settledDate>reference||Array.isArray(entry.payments)&&entry.payments.some(p=>typeof p?.date==='string'&&p.date>reference))))throw new Error('Este backup contém pagamento ou recebimento com data futura. Confira a data deste aparelho ou corrija o registro no aparelho de origem.');
 if(payload?.format!=='cozinha-em-dia-backup'||payload.version!==1||!validateState(payload.data,{reference,strictRestore:true}))throw new Error('Este arquivo não é um backup válido desta versão.');
 return {name:payload.data.settings.name,entries:payload.data.entries.length,products:payload.data.products.length,orders:(payload.data.orders||[]).length,ingredients:(payload.data.ingredients||[]).length,exportedAt:typeof payload.exportedAt==='string'?payload.exportedAt:null};
}
export async function restoreValidatedBackup(payload,expectedRevision,writer=writeState,options={}){
 inspectBackupPayload(payload,options);
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision===Number.MAX_SAFE_INTEGER)throw new Error('Não foi possível atualizar os dados deste aparelho.');
 const restored=structuredClone(payload.data);restored.orders ||= [];restored.ingredients ||= [];restored.inventoryAdjustments ||= [];restored.ingredientAliases ||= [];restored.dayReviews ||= {};restored.revision=expectedRevision+1;
 if(!validateState(restored,{...options,strictRestore:true}))throw new Error('Este arquivo não é um backup válido desta versão.');
 await writer(restored,expectedRevision);return restored;
}
