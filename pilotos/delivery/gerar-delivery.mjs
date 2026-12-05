import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const lib=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {Workbook,SpreadsheetFile}=await import(lib?require.resolve('@oai/artifact-tool',{paths:[lib]}):'@oai/artifact-tool');
const base=fileURLToPath(new URL('.',import.meta.url));
const N=46, first=7;
const green='#233B50', light='#E9F2F6', ink='#202A30', amber='#FFF4D3';
const money='"R$" #,##0.00', unit='"R$" #,##0.0000', qty='0.###', date='dd/mm/yyyy', pct='0.0%';
const docs={
 Guia:['Controle de delivery','Use a demonstração para acompanhar um pedido do estoque ao recebimento.'],
 Painel:['Resumo da operação','Vendas no período inteiro do arquivo. A receber é o saldo das vendas ativas.'],
 Insumos:['Insumos e estoque','Cadastre uma unidade por insumo (g, ml ou un). Registre todas as quantidades na mesma unidade.'],
 Compras:['Entradas de estoque','Informe o valor total pago pela linha, e não o valor unitário.'],
 Ficha:['Ficha técnica','Uma linha por ingrediente de cada produto. Embalagens também podem ser insumos.'],
 Produtos:['Produtos e preços','Preço sugerido usa margem bruta. Não inclui imposto, taxa de aplicativo nem custo fixo.'],
 Combos:['Montagem de combos','Use apenas produtos simples como componentes. Um combo não pode conter outro combo.'],
 Vendas:['Vendas de delivery','Uma linha por item vendido. Use um ID diferente por linha, mesmo quando o pedido tiver vários itens.'],
 Recebimentos:['Recebimentos','Lance o valor efetivamente recebido por linha de venda. Parcial é permitido.']
};
const wb=Workbook.create();
const sh=Object.fromEntries(Object.keys(docs).map(x=>[x,wb.worksheets.add(x)]));
const get=(s,c)=>sh[s].getRange(c);
const val=(s,c,v)=>get(s,c).values=[[v]];
const fm=(s,c,v)=>get(s,c).formulas=[['='+v]];
const ran=(s,c)=>s+'!$'+c+'$'+first+':$'+c+'$'+N;
const cols='BCDEFGHIJKLM';
const blank=(r,a='B',b='B')=>a===b?'B'+r+'=""':'COUNTA('+a+r+':'+b+r+')=0';
const dq=s=>'"'+s+'"';
const guard=(r,check,result)=>'IF('+blank(r)+',"",IF('+check+','+result+',""))';
const cnt=(sheet,c,field)=>'COUNTIF('+ran(sheet,c)+','+field+')';
const sum=(out,k,key)=>'SUMIFS('+out+','+k+','+key+')';
const lookup=(sheet,out,key)=>'INDEX('+ran(sheet,out)+',MATCH('+key+','+ran(sheet,'B')+',0))';
function setup(s,headers,widths,inputs,formats={}){
 const n=headers.length, last=cols[n-1];
 sh[s].showGridLines=false;
 get(s,'A:A').format.columnWidth=2.83203125;
 const area=get(s,'B2:'+last+N);
 area.format.font={name:'Helvetica Neue',size:10,color:ink};
 area.format.verticalAlignment='center';
 get(s,'B7:'+last+N).format.rowHeight=14;
 val(s,'B2',docs[s][0]); val(s,'B3',s); val(s,'B5',docs[s][1]);
 get(s,'B2:'+last+'2').format.borders={bottom:{style:'thin',color:'#B8D1D9'}};
 get(s,'B2').format.font={name:'Helvetica Neue',size:14,bold:true,color:green};
 get(s,'B5').format.font={name:'Helvetica Neue',size:10,italic:true,color:green};
 val(s,'A6','x');get(s,'A6').format.font={name:'Helvetica Neue',size:10,color:'#A5B9C5'};
 get(s,'B6:'+last+'6').values=[headers];
 get(s,'B6:'+last+'6').format={fill:green,font:{name:'Helvetica Neue',size:10,bold:true,color:'#FFFFFF'},rowHeight:21,verticalAlignment:'center',horizontalAlignment:'center'};
 widths.forEach((w,i)=>get(s,cols[i]+':'+cols[i]).format.columnWidth=w);
 for(let r=8;r<=N;r+=2)get(s,'B'+r+':'+last+r).format.fill='#F2F7F8';
 if(inputs)for(const c of inputs)get(s,c+'7:'+c+N).format.fill=amber;
 for(const [c,f] of Object.entries(formats)){const a=get(s,c+'7:'+c+N);a.setNumberFormat(f);a.format.horizontalAlignment='right';}
 if(!['Guia','Painel'].includes(s)) sh[s].freezePanes.freezeRows(6);
}
function lint(s,col,good='OK',from=7,to=N){
 try{get(s,col+from+':'+col+to).conditionalFormats.addCustom('AND('+col+from+'<>"",'+col+from+'<>"'+good+'")',{fill:'#FBE6E1',font:{bold:true,color:'#973728'}});}catch(e){console.warn('Destaque não aplicado:',s,e.message);}
}
function list(s,c,values){get(s,c+'7:'+c+N).dataValidation={rule:{type:'list',values}};}
setup('Guia',['Etapa','Onde ir','O que fazer'],[12,22,105],'');
setup('Painel',['Indicador','Valor','Como ler'],[32,20,95],'',{C:money});
setup('Insumos',['Código','Insumo','Unidade','Qtd. inicial','Custo un. inicial','Estoque mínimo','Entradas','Saídas','Estoque atual','Custo un. médio','Situação'],[15,22,14,17,21,19,16,16,18,20,29],'BCDEFG',{E:qty,F:unit,G:qty,H:qty,I:qty,J:qty,K:unit});
setup('Compras',['Data','Código insumo','Qtd. comprada','Total da compra','Fornecedor / nota','Situação'],[15,20,20,22,28,29],'BCDEF',{B:date,D:qty,E:money});
setup('Ficha',['Cód. produto','Cód. insumo','Qtd. por un.','Custo un. insumo','Custo na ficha','Qtd. vendida','Saída de insumo','Situação'],[17,18,18,23,20,18,21,28],'BCD',{D:qty,E:unit,F:unit,G:qty,H:qty});
setup('Produtos',['Código','Nome','Tipo','Margem desejada','Preço de cardápio','Custo ficha simples','Custo total','Preço sugerido','Margem no cardápio','Situação'],[16,23,14,21,23,24,19,19,26,31],'BCDEF',{E:pct,F:money,G:money,H:money,I:money,J:pct});
setup('Combos',['Cód. combo','Cód. produto','Qtd. por combo','Custo no combo','Combos vendidos','Un. de produto','Situação'],[17,18,19,21,21,21,29],'BCD',{D:qty,E:money,F:qty,G:qty});
setup('Vendas',['ID da linha','Data da venda','Cód. produto','Qtd.','Preço un. cobrado','Canal','Situação do pedido','Vendido','Qtd. ativa','Recebido','A receber','Conferência'],[17,18,17,12,20,23,23,18,18,18,18,28],'BCDEFGH',{C:date,E:qty,F:money,I:money,J:qty,K:money,L:money});
setup('Recebimentos',['Data recebimento','ID linha venda','Valor recebido','Meio','Situação','Valor válido'],[23,20,20,22,30,20],'BCDE',{B:date,D:money,G:money});
const cap=40;
const guide=[
 ['1','Insumos','Defina códigos únicos e a unidade. Sempre converta a compra à mesma unidade antes de lançar.'],
 ['2','Compras','Informe quantidades e valor total por insumo. O custo usa o saldo inicial e todas as compras válidas.'],
 ['3','Ficha e Produtos','Cadastre cada produto simples e seus insumos. A margem é opcional. Veja o preço sugerido quando preencher.'],
 ['4','Combos','Adicione os produtos simples de cada oferta. A venda de um combo baixa os ingredientes de todos eles.'],
 ['5','Vendas','Registre um ID por linha, quantidade e preço efetivamente cobrado. Canceladas não baixam o estoque.'],
 ['6','Recebimentos','Registre cada pagamento pelo ID da linha correspondente. Confira se recebeu a mais ou se a venda foi cancelada.'],
 ['7','Painel','Confira total vendido, recebido e a receber. Consulte Insumos para ver o saldo por ingrediente.'],
 ['Limite',cap+' linhas por aba','Use somente as linhas 7 a 46. Antes de ampliar, revise todas as fórmulas e validações.'],
 ['Custo','Média ponderada','(Valor do saldo inicial + valor das compras válidas) ÷ (quantidade inicial + quantidade comprada).'],
 ['Custo','Uso gerencial','A média é do arquivo inteiro e atualiza as fichas. Não representa custo histórico de cada venda nem apuração fiscal.'],
 ['Estoque','Movimentos','Entradas por compras e saídas por vendas. Perdas, quebras, transferências e inventário físico não têm aba nesta versão.'],
 ['Caixa','Estornos','Pagamentos de vendas canceladas exigem conferência manual. Não há estorno nem conciliação bancária automática.'],
 ['Escopo','Demonstração offline','Exemplos fictícios. Não há integração com iFood, meios de pagamento ou contabilidade.'],
];
get('Guia','B7:D19').values=guide;
get('Guia','B7:D19').format.rowHeight=18;
for(const [s,c,a] of [
 ['Insumos','D',['g','ml','un']],['Produtos','D',['Simples','Combo']],['Vendas','H',['Confirmada','Cancelada']],['Vendas','G',['WhatsApp','App delivery','Balcão','Outro']],['Recebimentos','E',['PIX','Cartão','Dinheiro','Outro']]
])list(s,c,a);
const data={
 Insumos:[['PAO','Pão brioche','un',20,1.5,5],['CARNE','Hambúrguer bovino','g',2000,.035,500],['QUEIJO','Queijo prato','g',600,.04,100],['BATATA','Batata congelada','g',3000,.012,500],['CAIXA','Embalagem','un',30,.6,8]],
 Compras:[[46359,'CARNE',1000,45,'Distribuidora fictícia'],[46359,'PAO',10,16,'Padaria fictícia']],
 Ficha:[['BURGER','PAO',1],['BURGER','CARNE',150],['BURGER','QUEIJO',30],['BURGER','CAIXA',1],['FRITAS','BATATA',150],['FRITAS','CAIXA',1]],
 Produtos:[['BURGER','Hambúrguer da Casa','Simples',.45,19.9],['FRITAS','Porção de fritas','Simples',.5,8.9],['COMBO','Combo Hambúrguer + Fritas','Combo',.4,25.9]],
 Combos:[['COMBO','BURGER',1],['COMBO','FRITAS',1]],
 Vendas:[['V001',46360,'COMBO',2,25.9,'WhatsApp','Confirmada'],['V002',46360,'BURGER',1,19.9,'App delivery','Confirmada'],['V003',46360,'FRITAS',2,8.9,'Balcão','Cancelada']],
 Recebimentos:[[46360,'V001',30,'PIX'],[46361,'V002',19.9,'Cartão']]
};
for(const [s,rows] of Object.entries(data))get(s,'B7:'+cols[rows[0].length-1]+(6+rows.length)).values=rows;
const formula={};
function defs(s,byCol){formula[s]=byCol;}
defs('Insumos',{
 H:r=>guard(r,'TRUE',sum(ran('Compras','H'),ran('Compras','C'),'B'+r)),
 I:r=>guard(r,'TRUE',sum(ran('Ficha','H'),ran('Ficha','C'),'B'+r)),
 J:r=>guard(r,'COUNT(E'+r+')=1','E'+r+'+H'+r+'-I'+r),
 K:r=>guard(r,'AND(COUNT(E'+r+':F'+r+')=2,E'+r+'>=0,F'+r+'>=0,E'+r+'+H'+r+'>0)','(E'+r+'*F'+r+'+'+sum(ran('Compras','I'),ran('Compras','C'),'B'+r)+')/(E'+r+'+H'+r+')'),
 L:r=>'IF(COUNTA(B'+r+':G'+r+')=0,"",IF(OR(B'+r+'="",C'+r+'="",D'+r+'="",COUNT(E'+r+':G'+r+')<>3,MIN(E'+r+':G'+r+')<0),"Revise cadastro",IF('+cnt('Insumos','B','B'+r)+'>1,"Código duplicado",IF(J'+r+'<0,"Estoque negativo",IF(J'+r+'<=G'+r+',"Repor","OK")))))'
});
defs('Compras',{
 G:r=>'IF(COUNTA(B'+r+':F'+r+')=0,"",IF(OR(COUNT(B'+r+',D'+r+':E'+r+')<>3,B'+r+'<=0,C'+r+'="",D'+r+'<=0,E'+r+'<0),"Revise data, qtd. ou valor",IF('+cnt('Insumos','B','C'+r)+'<>1,"Revise código do insumo","OK")))',
 H:r=>'IF(G'+r+'="OK",D'+r+',0)',
 I:r=>'IF(G'+r+'="OK",E'+r+',0)'
});
defs('Ficha',{
 E:r=>guard(r,'AND('+cnt('Insumos','B','C'+r)+'=1,COUNT('+lookup('Insumos','K','C'+r)+')=1)',lookup('Insumos','K','C'+r)),
 F:r=>guard(r,'AND(COUNT(D'+r+':E'+r+')=2,D'+r+'>0)', 'D'+r+'*E'+r),
 G:r=>guard(r,'TRUE',sum(ran('Vendas','J'),ran('Vendas','D'),'B'+r)+'+'+sum(ran('Combos','G'),ran('Combos','C'),'B'+r)),
 H:r=>guard(r,'AND('+cnt('Insumos','B','C'+r)+'=1,'+cnt('Produtos','B','B'+r)+'=1,COUNT(D'+r+')=1,D'+r+'>0)', 'IF('+lookup('Produtos','D','B'+r)+'="Simples",D'+r+'*G'+r+',0)'),
 I:r=>'IF(COUNTA(B'+r+':D'+r+')=0,"",IF(OR(B'+r+'="",C'+r+'="",COUNT(D'+r+')<>1,D'+r+'<=0),"Revise ficha",IF(OR('+cnt('Produtos','B','B'+r)+'<>1,'+cnt('Insumos','B','C'+r)+'<>1),"Revise códigos",IF('+lookup('Produtos','D','B'+r)+'<>"Simples","Use produto simples",IF(COUNT(F'+r+')<>1,"Custo indisponível","OK")))))'
});
defs('Produtos',{
 G:r=>guard(r,'AND(D'+r+'="Simples",COUNTIFS('+ran('Ficha','B')+',B'+r+','+ran('Ficha','I')+',"OK")>0,COUNTIFS('+ran('Ficha','B')+',B'+r+','+ran('Ficha','I')+',"<>OK")=0)',sum(ran('Ficha','F'),ran('Ficha','B'),'B'+r)),
 H:r=>guard(r,'TRUE','IF(D'+r+'="Simples",G'+r+',IF(AND(D'+r+'="Combo",COUNTIFS('+ran('Combos','B')+',B'+r+','+ran('Combos','H')+',"OK")>0,COUNTIFS('+ran('Combos','B')+',B'+r+','+ran('Combos','H')+',"<>OK")=0),'+sum(ran('Combos','E'),ran('Combos','B'),'B'+r)+',""))'),
 I:r=>guard(r,'AND(COUNT(H'+r+',E'+r+')=2,E'+r+'>=0,E'+r+'<1)','ROUNDUP(H'+r+'/(1-E'+r+'),2)'),
 J:r=>guard(r,'AND(COUNT(F'+r+',H'+r+')=2,F'+r+'>0)','(F'+r+'-H'+r+')/F'+r),
 K:r=>'IF(COUNTA(B'+r+':F'+r+')=0,"",IF(OR(B'+r+'="",C'+r+'="",AND(D'+r+'<>"Simples",D'+r+'<>"Combo")),"Revise cadastro",IF('+cnt('Produtos','B','B'+r)+'>1,"Código duplicado",IF(COUNT(H'+r+')=0,"Custo indisponível",IF(AND(E'+r+'<>"",OR(COUNT(E'+r+')<>1,E'+r+'<0,E'+r+'>=1)),"Margem inválida","OK")))))'
});
defs('Combos',{
 E:r=>guard(r,'H'+r+'="OK"','D'+r+'*'+lookup('Produtos','G','C'+r)),
 F:r=>guard(r,'TRUE',sum(ran('Vendas','J'),ran('Vendas','D'),'B'+r)),
 G:r=>guard(r,'AND(COUNT(D'+r+')=1,D'+r+'>0,'+cnt('Produtos','B','B'+r)+'=1,'+cnt('Produtos','B','C'+r)+'=1)', 'IF(AND('+lookup('Produtos','D','B'+r)+'="Combo",'+lookup('Produtos','D','C'+r)+'="Simples"),D'+r+'*F'+r+',0)'),
 H:r=>'IF(COUNTA(B'+r+':D'+r+')=0,"",IF(OR(B'+r+'="",C'+r+'="",COUNT(D'+r+')<>1,D'+r+'<=0),"Revise componentes",IF(OR('+cnt('Produtos','B','B'+r)+'<>1,'+cnt('Produtos','B','C'+r)+'<>1),"Revise códigos",IF(OR('+lookup('Produtos','D','B'+r)+'<>"Combo",'+lookup('Produtos','D','C'+r)+'<>"Simples"),"Combo e produto simples",IF(COUNT('+lookup('Produtos','G','C'+r)+')<>1,"Componente sem custo","OK")))))'
});
defs('Vendas',{
 I:r=>guard(r,'TRUE','IF(J'+r+'>0,ROUND(E'+r+'*F'+r+',2),0)'),
 J:r=>guard(r,'TRUE','IF(AND(H'+r+'="Confirmada",D'+r+'<>"",COUNT(C'+r+',E'+r+':F'+r+')=3,C'+r+'>0,E'+r+'>0,F'+r+'>=0,'+cnt('Produtos','B','D'+r)+'=1,'+cnt('Vendas','B','B'+r)+'=1),E'+r+',0)'),
 K:r=>guard(r,'TRUE',sum(ran('Recebimentos','G'),ran('Recebimentos','C'),'B'+r)),
 L:r=>guard(r,'TRUE','ROUND(MAX(0,I'+r+'-K'+r+'),2)'),
 M:r=>'IF(COUNTA(B'+r+':H'+r+')=0,"",IF(B'+r+'="","Informe o ID da linha",IF('+cnt('Vendas','B','B'+r)+'<>1,"ID duplicado",IF(H'+r+'="Cancelada",IF(COUNTIF('+ran('Recebimentos','C')+',B'+r+')>0,"Conferir estorno","Cancelada"),IF(J'+r+'=0,"Revise venda",IF(ROUND(K'+r+'-I'+r+',2)>0,"Recebido a mais","OK"))))))'
});
defs('Recebimentos',{
 F:r=>'IF(COUNTA(B'+r+':E'+r+')=0,"",IF(OR(COUNT(B'+r+',D'+r+')<>2,B'+r+'<=0,C'+r+'="",D'+r+'<=0),"Revise data, ID ou valor",IF('+cnt('Vendas','B','C'+r)+'<>1,"Revise ID da venda",IF('+lookup('Vendas','H','C'+r)+'="Cancelada","Conferir estorno",IF('+lookup('Vendas','J','C'+r)+'<=0,"Venda sem confirmar","OK")))))',
 G:r=>'IF(F'+r+'="OK",ROUND(D'+r+',2),0)'
});
for(const [s,byCol] of Object.entries(formula))for(const [c,fn] of Object.entries(byCol))get(s,c+first+':'+c+N).formulas=Array.from({length:cap},(_,i)=>['='+fn(i+first)]);
for(const [s,c] of Object.entries({Insumos:'L',Compras:'G',Ficha:'I',Produtos:'K',Combos:'H',Vendas:'M',Recebimentos:'F'}))lint(s,c);
get('Vendas','M:M').format.columnWidth=28;
get('Compras','H:H').format.columnWidth=17;
get('Compras','I:I').format.columnWidth=19;
get('Compras','H6:I6').values=[['Qtd. válida','Valor válido']];
get('Compras','H6:I6').format={fill:green,font:{name:'Helvetica Neue',size:10,bold:true,color:'#FFFFFF'},verticalAlignment:'center',horizontalAlignment:'center'};
get('Compras','I7:I46').setNumberFormat(money);
const summary=[
 ['Vendas confirmadas','SUM('+ran('Vendas','I')+')','Total dos itens confirmados, sem cancelamentos.'],
 ['Recebido das vendas ativas','SUM('+ran('Vendas','K')+')','Pagamentos válidos lançados na aba Recebimentos.'],
 ['A receber','SUM('+ran('Vendas','L')+')','Saldo por venda. Excedente de uma venda não compensa outra.'],
 ['Compras registradas','SUM('+ran('Compras','I')+')','Total das compras válidas no arquivo.'],
 ['Insumos para repor','COUNTIF('+ran('Insumos','L')+',"Repor")+COUNTIF('+ran('Insumos','L')+',"Estoque negativo")','Saldo no mínimo ou abaixo. Veja a aba Insumos.'],
 ['Recebimentos a conferir','COUNTIF('+ran('Recebimentos','F')+',"Revise*")+COUNTIF('+ran('Recebimentos','F')+',"Conferir*")+COUNTIF('+ran('Recebimentos','F')+',"Venda sem confirmar")','Inclui vínculo inválido e pagamento associado a venda cancelada.'],
 ['Vendas a conferir','COUNTIF('+ran('Vendas','M')+',"Revise*")+COUNTIF('+ran('Vendas','M')+',"Conferir*")+COUNTIF('+ran('Vendas','M')+',"ID duplicado")+COUNTIF('+ran('Vendas','M')+',"Informe*")+COUNTIF('+ran('Vendas','M')+',"Recebido a mais")','Inclui venda sem dados, estorno pendente ou valor recebido acima da venda.']
];
summary.forEach(([label,f,note],i)=>{const r=7+i;val('Painel','B'+r,label);fm('Painel','C'+r,f);val('Painel','D'+r,note);});
get('Painel','C11:C13').setNumberFormat('0');
get('Painel','C7:C13').format.font={name:'Helvetica Neue',size:10,bold:true,color:green};
get('Painel','B7:D13').format.rowHeight=18;
function recalc(){wb.recalculate();}
function check(s,c,expected){const actual=get(s,c).values[0][0];if(typeof expected==='number'){assert.equal(typeof actual,'number',s+'!'+c+': '+JSON.stringify(actual));assert.ok(Math.abs(actual-expected)<1e-6,s+'!'+c+': '+actual+' != '+expected);}else assert.equal(actual,expected,s+'!'+c);}
recalc();
check('Painel','C7',71.7);check('Painel','C8',49.9);check('Painel','C9',21.8);check('Painel','C10',61);check('Insumos','I8',450);check('Insumos','J8',2550);check('Insumos','J10',2700);check('Insumos','K8',115/3000);
check('Produtos','H9',1.533333333333+5.75+1.2+.6+2.4);check('Produtos','I9',19.14);
const mode=process.argv.find(x=>x.startsWith('--scenario='))?.split('=')[1];
if(mode==='cancel'){val('Vendas','H7','Cancelada');recalc();check('Insumos','I8',150);check('Insumos','J10',3000);check('Painel','C7',19.9);check('Painel','C8',19.9);check('Painel','C9',0);check('Recebimentos','F7','Conferir estorno');}
if(mode==='purchase'){val('Compras','E7',75);recalc();check('Insumos','K8',145/3000);check('Insumos','J8',2550);check('Produtos','I9',21.64);check('Painel','C9',21.8);}
if(mode==='receipt'){val('Recebimentos','D7',51.8);recalc();check('Painel','C8',71.7);check('Painel','C9',0);check('Insumos','I8',450);}
if(mode==='bad-id'){val('Vendas','B8','V001');recalc();check('Vendas','M7','ID duplicado');check('Painel','C7',0);check('Painel','C8',0);check('Insumos','I8',0);}
if(mode==='combo-qty'){val('Combos','D8',2);recalc();check('Insumos','I10',600);check('Produtos','H9',13.883333333333);check('Painel','C7',71.7);}
if(mode==='bad-combo'){get('Combos','B9:D9').values=[['BURGER','FRITAS',9]];get('Ficha','B13:D13').values=[['COMBO','CARNE',999]];recalc();check('Combos','H9','Combo e produto simples');check('Ficha','I13','Use produto simples');check('Insumos','I8',450);check('Insumos','I10',300);check('Painel','C7',71.7);}
const xlsx=await SpreadsheetFile.exportXlsx(wb);
await xlsx.save(base+(mode?'teste-'+mode:'Delivery_em_Dia_Demonstracao')+'.xlsx');
if(!mode && process.argv.includes('--preview')){const preview=await wb.render({sheetName:'Painel',range:'A1:D15',scale:1,format:'png'});await fs.writeFile(base+'painel.png',new Uint8Array(await preview.arrayBuffer()));}
console.log('OK',mode||'base');

