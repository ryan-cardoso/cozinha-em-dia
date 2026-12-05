import {SheetIO} from './supplier-sheet.mjs?v=20261204-validacao';
import {Conferencia} from './supplier-engine.mjs?v=20261204-validacao';
import {ColunasFornecedor as Mapping} from './supplier-mapping.mjs?v=20261204-validacao';
import {supplierUnit,makeSupplierReference} from './supplier-cost.mjs?v=20261204-validacao';
import {money,recipeCost,todayISO} from './calculations.mjs?v=20261205-correcoes';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const example=(price)=>'Código;Descrição;Preço;Unidade;Quantidade\n001;Tomate;'+price+';KG;1\n002;Óleo;7,00;L;1\n003;Farinha;5,10;KG;1';
const fields=Mapping.campos;
const defaultFilter=['Mudou','Revisar','Novo na lista','Igual','Ausente na nova'];
const statusTone={Mudou:'impact',Revisar:'attention','Novo na lista':'neutral',Igual:'neutral','Ausente na nova':'neutral'};
const fmt=(v,unit)=>v==null?'—':'R$ '+v+' / '+(supplierUnit[unit]?.label||unit);
const summarize=x=>x==null?'Sem custo completo':money(x);
function cards(title){return `<fieldset class="card supplier-file"><legend>${title}</legend>
 <label class="field"><span>Planilha CSV ou XLSX</span><input type="file" accept=".csv,.xlsx" data-file></label>
 <p class="inline-note" data-note aria-live="polite">Nenhum arquivo selecionado.</p>
 <details data-tune hidden><summary>Conferir ou corrigir as colunas</summary>
  <div class="field-grid"><label class="field"><span>Aba</span><select data-sheet></select></label>
  <label class="field"><span>Linha dos títulos</span><input type="number" data-header min="1" max="1048576" value="1"></label></div>
  <div class="field-grid"><label class="field"><span>Formato dos valores em texto</span><select data-format><option value="br">Brasil: 1.234,56</option><option value="decimal">Decimal: 1234.56</option></select></label></div>
  <label class="check-row"><input type="checkbox" data-one> Cada preço já é por uma unidade informada (sem coluna de quantidade)</label>
  <div class="field-grid" data-mapping></div>
 </details></fieldset>`;}
export function mountSupplier(root,{getState,commit,notify}){
 root.innerHTML=`<section class="card supplier-intro"><h2>Veja o que ficou mais caro antes de comprar</h2>
 <p>Compare duas listas do <strong>mesmo fornecedor</strong>. Vincule os preços novos aos seus insumos só depois de conferir o impacto na receita.</p>
 <button type="button" class="button secondary small" data-demo>Ver exemplo: tomate de R$ 8 a R$ 10/kg</button></section>
 <div class="supplier-files">${cards('Lista anterior')}${cards('Lista nova')}</div>
 <label class="check-row"><input type="checkbox" data-confirm> As duas listas são do mesmo fornecedor e os preços estão em reais.</label>
 <div class="inline-actions"><button class="button primary" type="button" data-compare>Comparar preços</button></div>
 <p class="form-error" data-error role="alert" hidden></p><section data-comparison hidden></section>`;
 const $=s=>root.querySelector(s),result=$('[data-comparison]'),confirm=$('[data-confirm]');
 const fail=(message='')=>{$('[data-error]').textContent=message;$('[data-error]').hidden=!message;};
 let sequence=0, demos=false, compared=null, comparisonInputs=null, offset=40;
 const descricoesConfirmadas=new Set();
 function clear(){compared=null;comparisonInputs=null;descricoesConfirmadas.clear();result.hidden=true;result.replaceChildren();}
 const holders=Array.from(root.querySelectorAll('[data-file]')).map(input=>{
  const box=input.closest('fieldset'),q=s=>box.querySelector(s);
  let book,rows,h,version=0,demoName='', fileName='';
  function note(s){q('[data-note]').textContent=s;}
  function map(){
   h=rows?.find(r=>r.n===Number(q('[data-header]').value));
   const picks=Mapping.mapa(h,SheetIO.text);
   q('[data-mapping]').innerHTML=fields.map(([key,label])=>`<label class="field"><span>${label}</span><select data-key="${key}"><option value="">Não selecionada</option>${(h?.cells||[]).slice(0,160).map((c,i)=>`<option value="${i}" ${picks[key]===i?'selected':''}>${SheetIO.colName(i)} · ${esc(SheetIO.text(c).slice(0,100))}</option>`).join('')}</select></label>`).join('');
   q('[data-one]').checked=false;
   const count=rows?.filter(x=>x.n>Number(q('[data-header]').value)).length||0;
   note(h?`${fileName} · linha ${h.n} de títulos · ${count} linha(s) de dados`:`${fileName} · escolha uma aba ou a linha com os títulos.`);
   q('[data-tune]').open=!h||['id','preco','unidade','quantidade'].some(k=>picks[k]==null);
  }
  async function read(rev){
   const name=book.names[Number(q('[data-sheet]').value)];
   const got=await book.getRows(Number(q('[data-sheet]').value));
   if(rev!==version||!root.isConnected)return;
   rows=got;q('[data-header]').value=Mapping.titulo(rows,SheetIO.text)||rows[0]?.n||1;map();
  }
  async function set(getBook,name,demo=false){
   const rev=++version;rows=null;book=null;fileName=name;demoName=demo?name:'';
   q('[data-tune]').hidden=true;note(name?'Lendo '+name+'…':'Nenhum arquivo selecionado.');
   if(!name)return;
   try{
    const got=await getBook();
    if(rev!==version||!root.isConnected)return;
    book=got;q('[data-format]').value='br';
    q('[data-sheet]').replaceChildren(...book.names.map((name,i)=>new Option(name,i)));
    q('[data-tune]').hidden=false;await read(rev);
   }catch(e){if(rev===version){rows=null;note('Não foi possível abrir a planilha. '+e.message);}}
  }
  input.addEventListener('change',()=>{
   sequence++;clear();fail();confirm.checked=false;
   if(demos){demos=false;for(const other of holders)if(other.input!==input)other.reset();}
   const f=input.files[0];void set(()=>SheetIO.readFile(f),f?.name||'');
  });
  box.addEventListener('change',ev=>{
   if(ev.target===input)return;
   clear();fail();
   if(ev.target===q('[data-sheet]')&&book){rows=null;void read(++version).catch(e=>note('Não foi possível abrir a aba. '+e.message));}
   if(ev.target===q('[data-header]'))map();
  });
  return {input,reset(){input.value='';void set(()=>null,'');},demo(price){input.value='';return set(()=>SheetIO.readCsv(example(price)),'Lista fictícia '+price,true);},
   data(){
    if(!rows?.length||!h)throw Error('Abra as duas listas e confira a linha dos títulos.');
    const cols=Object.fromEntries(Array.from(box.querySelectorAll('[data-key]'),el=>[el.dataset.key,el.value===''?null:Number(el.value)]));
    const one=q('[data-one]').checked;
    Mapping.verificarCampos(cols,one);
    const inputRows=rows.filter(x=>x.n>h.n);
    if(!inputRows.length||inputRows.length>20000)throw Error('Cada lista precisa ter de 1 a 20 mil linhas de dados.');
    return inputRows.map(r=>{
     const row={linha:r.n,origem:demoName||fileName+' / '+book.names[Number(q('[data-sheet]').value)],embalagemUnitária:one&&cols.quantidade==null};
     const issues=[];
     for(const [k,i] of Object.entries(cols)){
      if(i==null)continue;
      const raw=r.cells[i],cell=SheetIO.colName(i)+r.n;
      row[k]=SheetIO.text(raw);row[k+'Celula']=cell;
      if(k!=='nome'&&r.formulas?.includes(i))row.formula=true;
      if(SheetIO.hasProblem(raw)||raw?.format==='percent')issues.push(cell+': '+(raw.problem??'percentual inesperado'));
      if(k==='id'&&raw?.number&&(String(raw.number).length>15||/[.e+-]/i.test(raw.number)))issues.push(cell+': confira o código no original');
      if(k==='preco')row.formato=raw?.number?'decimal':q('[data-format]').value;
      if(k==='quantidade')row.formatoQtd=raw?.number?'decimal':q('[data-format]').value;
     }
     row.erro=issues.join('; ');return row;
    });
   }};
 });
 function rowHTML(r,i){
  const ingredients=getState().ingredients.filter(x=>x.kind===supplierUnit[r.unidade]?.kind);
  const source=x=>x?esc(x.origem+' · '+(x.precoCelula||'linha '+x.linha)):'—';
  return `<article class="card supplier-row"><div><span class="supplier-tag ${statusTone[r.status]}">${esc(r.status)}</span> <strong>${esc(r.nome||r.id||'Sem código')}</strong><span class="inline-note"> ${esc(r.nome?r.id:'')}</span></div>
  ${r.sugestaoDescricao? `<div class="explain"><p>Possível erro de digitação: <strong>${esc(r.antes.nome)}</strong> e <strong>${esc(r.agora.nome)}</strong> têm o mesmo código. Confirme apenas se forem o mesmo produto.</p>
  <button type="button" class="button secondary small" data-confirm-description="${i}">Confirmar que é o mesmo produto</button></div>`:''}
  <p class="supplier-values"><span>Antes <strong>${esc(fmt(r.valorAntes,r.unidadeAntes))}</strong></span><span>Agora <strong>${esc(fmt(r.valorAgora,r.unidadeAgora))}</strong></span>${r.variacao?`<span>Variação <strong>${esc(r.variacao.texto)}</strong></span>`:''}</p>
  <details><summary>Motivo e célula de origem</summary><p>${esc(r.motivos.join('. '))}</p><p>Anterior: ${source(r.antes)}<br>Nova: ${source(r.agora)}</p></details>
  ${r.status==='Mudou'?demos?'<p class="inline-note">Exemplo fictício. Nenhum preço pode ser salvo a partir dele.</p>':ingredients.length?`<div class="supplier-link"><label class="field"><span>Vincular ao insumo certo</span><select data-ingredient="${i}"><option value="">Escolher ingrediente ou embalagem</option>${ingredients.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label><div data-impact="${i}"></div></div>`:'<p class="inline-note">Nenhum insumo compatível. <a href="#produtos">Cadastre um ingrediente em Produtos</a>.</p>':''}</article>`;
 }
 function show(filter){
  offset=40;
  const fill=()=>{
   const matches=compared.linhas.map((r,index)=>({r,index})).filter(({r})=>filter.value==='Todos'||r.status===filter.value);
   result.querySelector('[data-list]').innerHTML=matches.slice(0,offset).map(({r,index})=>rowHTML(r,index)).join('')||'<p>Nenhuma linha com este filtro.</p>';
   result.querySelector('[data-count]').textContent=`${Math.min(matches.length,offset)} de ${matches.length} linhas`;
   result.querySelector('[data-more]').hidden=matches.length<=offset;
  };
  filter.onchange=()=>{offset=40;fill();};result.querySelector('[data-more]').onclick=()=>{offset+=40;fill();};fill();
 }
 function compare(){
  try{
   clear();fail();
   if(!confirm.checked)throw Error('Confirme que é o mesmo fornecedor e a moeda é o real.');
   comparisonInputs=holders.map(x=>x.data());
   renderComparison();
  }catch(e){fail(e.message);}
 }
 function renderComparison(){
   compared=Conferencia.conferir(...comparisonInputs,{descricoesConfirmadas});
   result.hidden=false;
   result.innerHTML=`<div class="supplier-results-head"><h2 tabindex="-1">O que mudou</h2><p>${defaultFilter.map(key=>`${compared.totais[key]} ${key.toLowerCase()}`).join(' · ')}</p>
   <label class="field"><span>Mostrar</span><select data-filter>${['Todos',...defaultFilter].map(x=>`<option>${x}</option>`).join('')}</select></label></div>
   <p class="inline-note">Comparação de mercadoria sem frete. Estar ausente não significa que o produto foi excluído.</p>
   <div class="supplier-list" data-list></div><p class="inline-note" data-count></p><button class="button secondary" data-more>Mostrar mais</button>`;
   const filter=result.querySelector('[data-filter]');
   filter.value=compared.totais.Mudou?'Mudou':compared.totais.Revisar?'Revisar':'Todos';show(filter);result.querySelector('h2').focus();
 }
 $('[data-compare]').onclick=compare;
 $('[data-demo]').onclick=async()=>{
  const rev=++sequence;demos=true;clear();fail();
  await Promise.all([holders[0].demo('8,00'),holders[1].demo('10,00')]);
  if(rev!==sequence||!root.isConnected)return;
  confirm.checked=true;compare();
 };
 function preview(index,ingId){
  const box=result.querySelector(`[data-impact="${index}"]`);
  if(!box)return;
  box.replaceChildren();
  if(!ingId)return;
  try{
   const s=getState(),ing=s.ingredients.find(x=>x.id===ingId),date=todayISO();
   const reference=makeSupplierReference(compared.linhas[index],ing,date);
   const all=s.ingredients.map(x=>x.id===ingId?{...x,supplierReference:reference}:x);
   const affected=s.products.filter(x=>x.recipe?.components?.some(c=>c.ingredientId===ingId));
   const impact=affected.slice(0,15).map(p=>{
    const prev=recipeCost(p,s.ingredients,s.entries,date,s.inventoryAdjustments,null,true).amount;
    const next=recipeCost(p,all,s.entries,date,s.inventoryAdjustments,null,true).amount;
    return `<li><strong>${esc(p.name)}</strong>: custo ${summarize(prev)} → ${summarize(next)}. ${next==null?'Falta preço de outro ingrediente.':`Sobra bruta por ${p.saleMeasure==='weight'?'kg':'unidade'}: ${prev==null?'—':money(p.price-prev)} → ${money(p.price-next)}.`}</li>`;
   });
   box.innerHTML=`<div class="explain supplier-preview"><strong>Estimativa para ${esc(ing.name)}</strong>
   ${affected.length?`<ul>${impact.join('')}</ul>${affected.length>15?`<p>Mais ${affected.length-15} receita(s) afetadas.</p>`:''}`:'<p>Este insumo ainda não está vinculado a uma receita.</p>'}
   <p>A sobra é antes de taxas e despesas. Salvar não registra compra, não altera estoque ou vendas e não muda o preço de venda.</p>
   <button type="button" class="button primary small" data-save="${index}">Salvar custo de referência</button></div>`;
  }catch(e){box.textContent=e.message;}
 }
 result.addEventListener('change',e=>{if(e.target.matches('[data-ingredient]'))preview(Number(e.target.dataset.ingredient),e.target.value);});
 result.addEventListener('click',async e=>{
  const suggestion=e.target.closest('[data-confirm-description]');
  if(suggestion&&compared&&comparisonInputs){
   const r=compared.linhas[Number(suggestion.dataset.confirmDescription)];
   if(r?.sugestaoDescricao){
    descricoesConfirmadas.add(r.id);renderComparison();notify('Descrições confirmadas nesta comparação. Nenhum custo foi salvo.');
   }
   return;
  }
  const b=e.target.closest('[data-save]');if(!b||!compared||demos)return;
  const index=Number(b.dataset.save),row=compared.linhas[index],select=result.querySelector(`[data-ingredient="${index}"]`),ingredientId=select?.value;
  b.disabled=true;
  const ok=await commit(s=>{
   const ing=s.ingredients.find(x=>x.id===ingredientId);
   const reference=makeSupplierReference(row,ing,todayISO());
   ing.supplierReference=reference;
  });
  if(!root.isConnected)return;
  b.disabled=false;
  if(ok){b.textContent='Referência salva';b.disabled=true;notify('Referência salva. Preço de venda e estoque não mudaram.');}
 });
}
