import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync('dist/app.js','utf8');
const prefs=source.slice(source.indexOf('const displayPrefKey'),source.indexOf('function notify('));
function load(input) {
  return runInNewContext(prefs+'\n JSON.stringify(displayPrefs);',{
    runningInAndroid:false, location:{origin:'https://exemplo.test',protocol:'https:'}, URLSearchParams,
    localStorage:{getItem:()=>{if(input===undefined)throw new Error('Bloqueado');return input;}}
  });
}
test('primeiro acesso, valores inválidos e armazenamento bloqueado abrem em musgo',()=>{
  for (const input of [null,undefined,'{','{}','{"palette":"inválida"}']) assert.equal(JSON.parse(load(input)).palette,'musgo');
});
test('preserva a escolha original, contraste e formato de resumo',()=>{
  const prefs={palette:'original',contrast:true,reportFormat:'table'};
  assert.deepEqual(JSON.parse(load(JSON.stringify(prefs))),prefs);
});
test('HTML e cache offline usam a mesma revisão de JS e CSS',()=>{
  const html=readFileSync('dist/index.html','utf8'), sw=readFileSync('dist/sw.js','utf8');
  for (const asset of ['app.js','style.css']) {
    const key='./'+asset+'?v=20261205-rotina';
    assert.ok(html.includes(key));
    assert.ok(sw.includes(key));
  }
  assert.match(sw,/const CACHE = 'cozinha-em-dia-v21-20261205-rotina'/);
});
