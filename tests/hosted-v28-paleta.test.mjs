import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const get=file=>readFileSync(new URL('../hosted-v28/'+file,import.meta.url),'utf8');
const app=get('app.js'),css=get('style.css'),html=get('index.html'),worker=get('sw.js');
const originals={
 'app.js':'1fd71634c7f6c3dcbf6145e55d519f9438f802abd032e64b41ef49ef150421c6',
 'style.css':'a51883b2c32f4995d34373559a6033372b21f923dd868e28241cf8694dd62515',
 'index.html':'afdda4e74492921eaaded5a898a5cd81e6301439a0fa4ef73cedd9798d7b6ce6',
 'sw.js':'ce00ca07ca03e048dd305993111602555da8852c11f5bb1b80c6e25c4ef32512'
};
test('os quatro bytes de entrada conferem com a compilação da versão hospedada',()=>{
 for(const [name,hash] of Object.entries(originals))assert.equal(createHash('sha256').update(get(name)).digest('hex'),hash,name);
});
test('HTML publicado e cache offline concordam no JS/CSS da paleta',()=>{
 for(const item of ['app.js','style.css']) {
  const key='./'+item+'?v=20261205-musgo-padrao';
  assert.ok(html.includes(key));assert.ok(worker.includes(key));
 }
 assert.match(worker,/cozinha-em-dia-v21-20261205-musgo-padrao/);
});
const prefs=()=>app.slice(app.indexOf('const displayPrefKey'),app.indexOf('function notify('));
function scenario({pre=null,selected='musgo',throws=false}={}) {
 const changes=[];
 const storage={getItem:()=>pre===null?null:JSON.stringify(pre),setItem:(key,value)=>{if(throws)throw Error('blocked');changes.push([key,JSON.parse(value)]);}};
 const ctx=runInNewContext(prefs()+'\n'+ '(() => ({prefs: displayPrefs, save: saveDisplayPrefs}))()',{
  localStorage:storage,runningInAndroid:false,location:{origin:'https://exemplo.test',protocol:'https:',search:''},URLSearchParams
 });
 return {...ctx,changes};
}
test('musgo é o padrão e preserva a escolha explícita do original',()=>{
 assert.equal(scenario().prefs.palette,'musgo');
 assert.equal(scenario({pre:{contrast:true,reportFormat:'table'}}).prefs.palette,'musgo');
 assert.equal(scenario({pre:{palette:'fantasia'}}).prefs.palette,'musgo');
 assert.equal(scenario({pre:{palette:'original'}}).prefs.palette,'original');
});
test('musgo persiste sem modificar contraste ou formato anterior',()=>{
 const s=scenario({pre:{palette:'musgo',contrast:true,reportFormat:'table'}});
 assert.equal(s.prefs.palette,'musgo');
 assert.equal(s.save(),true);
 assert.deepEqual(s.changes,[['cozinha-em-dia.aparencia',{contrast:true,reportFormat:'table',palette:'musgo'}]]);
 assert.equal(scenario({throws:true}).save(),false);
 assert.match(app,/O navegador não permitiu guardar a paleta/);
 assert.match(app,/\$\('\[data-palette-select\]'\)\?\.focus\(\{preventScroll:true\}\)/);
});
const lum=hex=>{
 const s=hex.match(/../g).map(n=>parseInt(n,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return s[0]*.2126+s[1]*.7152+s[2]*.0722;
};
test('os pares principais ficam acima de 7:1 de contraste textual',()=>{
 for(const [fg,bg] of [['fffdf2','424c2b'],['ffffff','85482e'],['ffffff','6d371f'],['565648','fffdf8'],['2e3c1c','e9eedb'],['355425','fffdf8'],['783b24','fffdf8']]) {
  assert.ok(css.includes('#'+fg)&&css.includes('#'+bg),[fg,bg].join('/'));
  const [hi,lo]=[lum(fg),lum(bg)].sort((a,b)=>b-a);
  assert.ok((hi+.05)/(lo+.05)>=7);
 }
});
test('o custo visual só é mostrado na variante e usa o cálculo da receita salva',()=>{
 assert.match(app,/displayPrefs\.palette==='musgo'&&recipe\?\.components\?\.length/);
 assert.match(app,/recipeCost\(product,state\.ingredients,state\.entries,todayISO\(\),state\.inventoryAdjustments\)/);
 assert.match(app,/Receita salva · antes de taxas e despesas/);
 assert.match(css,/@media \(max-width: 380px\)/);
 assert.match(css,/@media \(forced-colors: active\)/);
});
