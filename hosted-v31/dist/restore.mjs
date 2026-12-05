import {validateState,writeState} from './db.js?v=20261205-rotina';
export function inspectBackupPayload(payload){
 if(payload?.format!=='cozinha-em-dia-backup'||payload.version!==1||!validateState(payload.data))throw new Error('Este arquivo não é um backup válido desta versão.');
 return {name:payload.data.settings.name,entries:payload.data.entries.length,products:payload.data.products.length,orders:(payload.data.orders||[]).length,ingredients:(payload.data.ingredients||[]).length,exportedAt:typeof payload.exportedAt==='string'?payload.exportedAt:null};
}
export async function restoreValidatedBackup(payload,expectedRevision,writer=writeState){
 inspectBackupPayload(payload);
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision===Number.MAX_SAFE_INTEGER)throw new Error('Não foi possível atualizar os dados deste aparelho.');
 const restored=structuredClone(payload.data);restored.orders ||= [];restored.ingredients ||= [];restored.inventoryAdjustments ||= [];restored.ingredientAliases ||= [];restored.dayReviews ||= {};restored.revision=expectedRevision+1;
 if(!validateState(restored))throw new Error('Este arquivo não é um backup válido desta versão.');
 await writer(restored,expectedRevision);return restored;
}
