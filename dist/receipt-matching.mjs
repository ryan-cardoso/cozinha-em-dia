/** Associações só são aprendidas após o usuário salvar uma compra revisada. */
export function normalizeReceiptName(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toLowerCase();}
export function suggestIngredient(item,ingredients,aliases=[]){
 if(Object.hasOwn(item,'ingredientId'))return item.ingredientId||'';
 const normalized=normalizeReceiptName(item.name);if(!normalized)return '';
 const alias=aliases.find(a=>a.name===normalized),existing=alias&&ingredients.find(i=>i.id===alias.ingredientId);
 if(existing)return existing.id;
 const exact=ingredients.filter(i=>normalizeReceiptName(i.name)===normalized);
 return exact.length===1?exact[0].id:'';
}
export function learnReceiptMappings(aliases,lines){
 const groups=new Map();for(const line of lines||[]){const name=normalizeReceiptName(line.name);if(!name||!line.ingredientId)continue;if(!groups.has(name))groups.set(name,new Set());groups.get(name).add(line.ingredientId);}
 const next=[...(aliases||[])];for(const [name,ids] of groups){if(ids.size!==1)continue;const ingredientId=[...ids][0],index=next.findIndex(a=>a.name===name);if(index>=0)next[index]={name,ingredientId};else if(next.length<10000)next.push({name,ingredientId});}return next;
}
