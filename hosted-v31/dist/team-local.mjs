import {validateState} from './db.js?v=20261205-correcoes';

export function serverDraft(remote,local){
  if(!validateState(remote.state))throw new Error('A cópia compartilhada não pôde ser lida.');
  if(local?.dirty&&local.savedDraft)throw new Error('Já existe um rascunho guardado. Baixe essa cópia em Equipe antes de substituir a versão atual.');
  const revision=Math.max(remote.state.revision??0,(local?.state.revision??-1)+1);
  return {...remote,state:{...remote.state,revision},dirty:false,mutation:null,
    savedDraft:local?.dirty?local.state:local?.savedDraft??null};
}

export function editedDraft(draft,next,previousRevision,mutation){
  if(draft?.state.revision!==previousRevision)throw new Error('A cópia da equipe mudou em outra aba. Abra-a novamente.');
  return {...draft,state:next,dirty:true,mutation};
}

export function syncedDraft(draft,old,result){
  if(draft.revision!==old.revision)return draft;
  const same=draft.mutation===old.mutation;
  return {...draft,revision:result.revision,updated:result.updated,dirty:!same,mutation:same?null:draft.mutation};
}
