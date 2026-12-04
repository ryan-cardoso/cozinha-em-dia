import test from 'node:test';import assert from 'node:assert/strict';import {suggestIngredient,learnReceiptMappings,normalizeReceiptName} from '../dist/receipt-matching.mjs';
const ingredients=[{id:'t',name:'Tomate'},{id:'b',name:'Pão francês'}];
test('nome equivalente é sugerido, mas seleção explicitamente vazia é respeitada',()=>{assert.equal(suggestIngredient({name:'PÃO FRANCES'},ingredients,[]),'b');assert.equal(suggestIngredient({name:'PÃO FRANCES',ingredientId:null},ingredients,[]),'');});
test('aprende vínculo salvo e reutiliza em outra nota',()=>{const aliases=learnReceiptMappings([],[{name:'TOMATE LONGA VIDA',ingredientId:'t'}]);assert.equal(suggestIngredient({name:'Tomate longa vida'},ingredients,aliases),'t');assert.equal(suggestIngredient({name:'Tomate longa vida'},[],aliases),'');});
test('dois vínculos diferentes para a mesma descrição não são aprendidos',()=>{const aliases=learnReceiptMappings([],[{name:'ITEM',ingredientId:'t'},{name:'ITEM',ingredientId:'b'}]);assert.deepEqual(aliases,[]);});

test('um apelido antigo não sobrescreve o ingrediente que hoje tem o nome exato',()=>{
 const items=[{id:'antigo',name:'Tomate comum',kind:'weight'},{id:'novo',name:'Tomate italiano',kind:'weight'}];
 const aliases=[{name:'tomateitaliano',ingredientId:'antigo'}];
 assert.equal(suggestIngredient({name:'TOMATE ITALIANO',unit:'kg'},items,aliases),'novo');
});
test('a unidade da nota exclui cadastros incompatíveis, mas não inventa conversões',()=>{
 const items=[{id:'peso',name:'Polpa',kind:'weight'},{id:'volume',name:'Polpa',kind:'volume'}];
 assert.equal(suggestIngredient({name:'Polpa',unit:'ml'},items,[]),'volume');
 assert.equal(suggestIngredient({name:'Polpa',unit:'un'},items,[]),'');
 assert.equal(suggestIngredient({name:'Polpa',unit:'package'},items,[]),'');
 const aliases=[{name:'polpafruta',ingredientId:'peso'}];
 assert.equal(suggestIngredient({name:'Polpa fruta',unitKind:'volume'},items,aliases),'');
 assert.equal(suggestIngredient({name:'Polpa',unit:'ml',ingredientId:'peso'},items,[]),'peso');
});
test('descrição que coincide com cadastro de outra unidade não reaproveita apelido antigo',()=>{
 const items=[{id:'a',name:'Leite',kind:'volume'},{id:'b',name:'Leite concentrado',kind:'weight'}];
 assert.equal(suggestIngredient({name:'Leite',unit:'kg'},items,[{name:'leite',ingredientId:'b'}]),'');
});
