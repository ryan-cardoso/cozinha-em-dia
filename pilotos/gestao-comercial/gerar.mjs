import fs from 'node:fs/promises';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';
const out=process.argv[2]??'.', scenario=process.argv[3]??'base';
const w=Workbook.create(), n=86, first=7, map={};
const dark='#233B50', pale='#EBF3F7', edit='#FFF5D9', money='"R$" #,##0.00;[Red]-"R$" #,##0.00', dt='dd/mm/yyyy', qty='0';
const configs={
 Painel:['Gestão comercial','Demonstração com dados fictícios. Selecione o mês em C5.',[],[58,24,22,22,22,22,24,24]],
 Produtos:['Produtos e estoque','Cadastre o SKU como texto. A posição e o alerta são calculados.', ['SKU','Produto','Categoria','Custo atual','Preço atual','Mínimo','Margem atual','Estoque no corte','Alerta','Chave','Conferência'],[14,24,19,15,15,13,16,18,18,14,26],'BCDEFG',{E:money,F:money,G:qty,H:'0.0%',I:qty}],
 Clientes:['Cadastro de clientes','Crie um código por cliente. Não use o nome como chave.', ['Código','Nome','Telefone','Cidade','UF','Tipo','Chave','Conferência'],[15,23,21,20,10,20,15,25],'BCDEFG'],
 Estoque:['Entradas e ajustes','Uma linha por movimento. Saídas de venda são lançadas em Vendas.', ['ID','Data','SKU','Movimento','Quantidade','Motivo / referência','Conferência','Qtd. válida','Chave SKU','Chave ID'],[14,14,14,19,15,27,25,15,15,15],'BCDEFG',{C:dt,F:qty}],
 Vendas:['Registro de vendas','Uma linha por item, com ID único. Preço e custo são os valores no dia da venda.', ['ID da linha','Data','Cliente','SKU','Qtd.','Preço un.','Custo un.','Meio previsto','Situação','Conferência','Total ativo','Custo vendido','Baixa ativa','Pago líquido¹','A receber¹','A devolver¹','Status no corte','Chave ID','Chave SKU'],[14,14,14,14,10,14,14,16,16,27,14,14,13,16,16,16,21,15,15],'BCDEFGHIJ',{C:dt,F:qty,G:money,H:money,L:money,M:money,N:qty,O:money,P:money,Q:money}],
 Despesas:['Contas e despesas','Registre a obrigação. Pagamento efetivo entra apenas em Caixa.', ['ID','Data da despesa','Vencimento','Categoria','Descrição','Valor','Conferência','Valor válido','Pago no corte','A pagar','Chave ID'],[15,17,17,21,27,15,26,16,16,16,16],'BCDEFG',{C:dt,D:dt,G:money,I:money,J:money,K:money}],
 Caixa:['Recebimentos e pagamentos','Registre cada valor efetivo uma vez. Use o ID da venda ou da despesa.', ['ID movimento','Data efetiva','Tipo','ID de origem','Valor positivo','Meio','Conferência','Entrada válida','Saída válida','Líquido venda','Pago despesa','Chave ID','Chave origem'],[16,15,17,17,15,15,26,16,16,16,16,15,15],'BCDEFG',{C:dt,F:money,I:money,J:money,K:money,L:money}],
 Relatorios:['Produtos mais vendidos','Ranking por unidades líquidas no mês selecionado. Estoque é a posição no corte.', ['SKU','Produto','Unidades','Vendas','Estoque','Reposição','Posição'],[14,24,16,16,16,17,12],'',{D:qty,E:money,F:qty,G:qty}],
 Guia:['Como usar','Demonstração local em Excel. Não há coleta automática de contatos.',[],[28,110]],
};
for(const s of Object.keys(configs)) map[s]=w.worksheets.add(s);
const R=(s,c)=>map[s].getRange(c), V=(s,c,v)=>R(s,c).values=[[v]], F=(s,c,v)=>R(s,c).formulas=[['='+v]];
const rr=(s,c)=>s+'!$'+c+'$7:$'+c+'$'+n, upper=c=>String.fromCharCode(66+c), mk=(s,r,cols)=>R(s,'B'+r+':'+upper(cols.length-1)+r).values=[cols];
function block(s,r,a,b,fn){R(s,a+r+':'+b+r).formulas=[fn.map(v=>'='+v)];}
const k=x=>`IF(${x}="","",UPPER("K:"&${x}))`;
const keyOK=x=>`AND(ISTEXT(${x}),LEN(${x})>0,LEN(${x})<=24,ISERROR(FIND(" ",${x}&":")),ISERROR(FIND("*",${x})),ISERROR(FIND("?",${x})),ISERROR(FIND("~",${x})))`;
const cnt=(a,b)=>`COUNTIF(${a},${b})`, lookup=(s,out,keycol,key)=>`IFERROR(INDEX(${rr(s,out)},MATCH(${key},${rr(s,keycol)},0)),0)`;
const sum=(a,...args)=>`SUMIFS(${a},${args.join(',')})`;
const between=(s,c)=>[rr(s,c),'">="&Painel!$E$5',rr(s,c),' "<"&Painel!$G$5'.trim()];
const before=(s,c)=>[rr(s,c),'"<"&Painel!$G$5'];
const dateok=x=>`AND(ISNUMBER(${x}),${x}>=36526,${x}<73416)`;
const number=(x,min,max)=>`AND(ISNUMBER(${x}),${x}>=${min},${x}<=${max})`;
const units=x=>`AND(${number(x,1,10000000)},IFERROR(INT(${x})=${x},FALSE))`;
const valid=(r,end,branches)=>`IF(COUNTA(B${r}:${end}${r})=0,"",${branches.reduceRight((z,[c,v])=>`IF(${c},"${v}",${z})`,'"OK"')})`;
for(const [s,[title,subtitle,head,width,inputs='',fmt={}]] of Object.entries(configs)){
 const last=upper(width.length-1); map[s].showGridLines=false;
 R(s,'A:A').format.columnWidth=2.83203125;
 const a=R(s,'B2:'+last+(head.length?n:25)); a.format.font={name:'Helvetica Neue',size:10,color:'#263841'}; a.format.verticalAlignment='center';
 R(s,'B2:'+last+'2').format.borders={bottom:{style:'thin',color:'#B8D1D9'}};
 R(s,'B2').format.font={name:'Helvetica Neue',size:14,bold:true,color:dark};
 V(s,'B2',title);V(s,'B3',s);if(s!=='Painel')V(s,'B5',subtitle);
 width.forEach((val,i)=>R(s,upper(i)+':'+upper(i)).format.columnWidth=val);
 if(head.length){mk(s,6,head);R(s,'B6:'+last+'6').format={fill:dark,font:{name:'Helvetica Neue',size:10,color:'#FFFFFF',bold:true},rowHeight:21};R(s,'B7:'+last+n).format.rowHeight=14;map[s].freezePanes.freezeRows(6);
 for(let i=8;i<=n;i+=2)R(s,'B'+i+':'+last+i).format.fill=pale;
 for(const c of inputs)R(s,c+'7:'+c+n).format.fill=edit;
 for(const [c,f] of Object.entries(fmt))R(s,c+'7:'+c+n).setNumberFormat(f);
 }
}
const textCols={Produtos:'B',Clientes:'BD',Estoque:'BD',Vendas:'BDE',Despesas:'B',Caixa:'BE'};
for(const [s,cs] of Object.entries(textCols))for(const c of cs)R(s,c+'7:'+c+n).setNumberFormat('@');
function list(s,c,values){R(s,c+'7:'+c+n).dataValidation={rule:{type:'list',values}};}
const meios=['PIX','Cartão','Dinheiro','Boleto','Transferência','Outro'];
list('Vendas','J',['Confirmada','Cancelada']);list('Vendas','I',meios);list('Estoque','E',['Entrada','Ajuste +','Ajuste -']);list('Caixa','D',['Recebimento','Estorno','Pagamento']);list('Caixa','G',meios);list('Clientes','G',['Consumidor','Revendedor','Empresa','Outro']);
for(const [s,c] of Object.entries({Produtos:'L',Clientes:'I',Estoque:'H',Vendas:'K',Despesas:'H',Caixa:'H'}))R(s,c+'7:'+c+n).conditionalFormats.addCustom(`AND(${c}7<>"",${c}7<>"OK")`,{fill:'#FBE5DE',font:{color:'#8B3525',bold:true}});
const d=(m,day)=>Date.UTC(2026,m-1,day)/86400000+25569;
const data={
 Produtos:[['001','Kit Essencial','Kits',18,50,3],['1','Sabonete Suave','Cuidados',4,12,10],['003','Hidratante Leve','Cuidados',15,29,5]],
 Clientes:[['CL01','Cliente Exemplo A',null,'Mucuri','BA','Consumidor'],['CL02','Cliente Exemplo B',null,'Vitória','ES','Revendedor']],
 Estoque:[['E001',d(12,1),'001','Entrada',10,'Saldo inicial'],['E002',d(12,1),'1','Entrada',12,'Saldo inicial'],['E003',d(12,1),'003','Entrada',8,'Saldo inicial'],['E004',d(12,3),'1','Ajuste -',1,'Perda identificada']],
 Vendas:[['V001',d(12,2),'CL01','001',2,50,18,'PIX','Confirmada'],['V002',d(12,3),'CL02','1',3,12,4,'PIX','Confirmada'],['V003',d(12,3),'CL01','003',1,29,15,'PIX','Cancelada']],
 Despesas:[['D001',d(12,2),d(12,15),'Operacional','Material de escritório',22],['D002',d(12,3),d(12,20),'Operacional','Transporte',10]],
 Caixa:[['CX01',d(12,2),'Recebimento','V001',40,'PIX'],['CX02',d(12,3),'Recebimento','V002',36,'PIX'],['CX03',d(12,3),'Pagamento','D001',12,'PIX']],
};
if(scenario==='cost')data.Produtos[0][3]=90;
if(scenario==='receipt')data.Caixa.push(['CX04',d(12,4),'Recebimento','V001',60,'PIX']);
if(scenario==='cancel')data.Vendas[0][8]='Cancelada';
if(scenario==='refund'){data.Vendas[0][8]='Cancelada';data.Caixa.push(['CX04',d(12,4),'Estorno','V001',40,'PIX']);}
if(scenario==='dup')data.Vendas.push(['V001',d(12,5),'CL02','001',3,50,18,'PIX','Confirmada']);
if(scenario==='bad')data.Caixa.push(['CX04',d(12,4),'Recebimento','V099',99,'PIX']);
if(scenario==='later')data.Caixa.push(['CX04',d(1,1)+365,'Recebimento','V001',60,'PIX']);
for(const [s,rows] of Object.entries(data))rows.forEach((a,i)=>mk(s,first+i,a));
for(let r=7;r<=n;r++){
 block('Produtos',r,'H','L',[
 `IF(L${r}<>"OK","",IF(F${r}=0,"n.a.",(F${r}-E${r})/F${r}))`,
 `IF(L${r}<>"OK","",${sum(rr('Estoque','I'),rr('Estoque','J'),'K'+r,...before('Estoque','C'))}-${sum(rr('Vendas','N'),rr('Vendas','T'),'K'+r,...before('Vendas','C'))})`,
 `IF(L${r}<>"OK","",IF(I${r}<0,"Saldo negativo",IF(I${r}<=G${r},"Repor","OK")))`,k('B'+r),
 valid(r,'G',[[`OR(NOT(${keyOK('B'+r)}),${cnt(rr('Produtos','K'),'K'+r)}<>1)`,'Revisar SKU'],[`OR(C${r}="",D${r}="",NOT(${number('E'+r,0,1e8)}),NOT(${number('F'+r,0,1e8)}),NOT(${number('G'+r,0,1e7)}))`,'Preencher cadastro']])
 ]);
 block('Clientes',r,'H','I',[k('B'+r),valid(r,'G',[[`OR(NOT(${keyOK('B'+r)}),${cnt(rr('Clientes','H'),'H'+r)}<>1)`,'Revisar código'],[`C${r}=""`,'Informe o nome']])]);
 block('Estoque',r,'H','K',[
 valid(r,'G',[[`OR(NOT(${keyOK('B'+r)}),${cnt(rr('Estoque','K'),'K'+r)}<>1)`,'Revisar ID'],[`OR(J${r}="",${lookup('Produtos','L','K','J'+r)}<>"OK")`,'SKU inválido'],[`OR(NOT(${dateok('C'+r)}),NOT(${units('F'+r)}),G${r}="")`,'Revisar data/qtd/motivo'],[`NOT(OR(E${r}="Entrada",E${r}="Ajuste +",E${r}="Ajuste -"))`,'Revisar movimento']]),
 `IF(H${r}="OK",IF(E${r}="Ajuste -",-F${r},F${r}),0)`,k('D'+r),k('B'+r)]);
 block('Vendas',r,'K','T',[
 valid(r,'J',[[`OR(NOT(${keyOK('B'+r)}),${cnt(rr('Vendas','S'),'S'+r)}<>1)`,'Revisar ID'],[`OR(D${r}="",${lookup('Clientes','I','H',k('D'+r))}<>"OK")`,'Cliente inválido'],[`OR(E${r}="",${lookup('Produtos','L','K','T'+r)}<>"OK")`,'SKU inválido'],[`OR(NOT(${dateok('C'+r)}),NOT(${units('F'+r)}),NOT(${number('G'+r,0,1e8)}),NOT(${number('H'+r,0,1e8)}),I${r}="")`,'Revisar dados e valores'],[`NOT(OR(J${r}="Confirmada",J${r}="Cancelada"))`,'Defina a situação']]),
 `IF(AND(K${r}="OK",J${r}="Confirmada"),ROUND(F${r}*G${r},2),0)`,
 `IF(AND(K${r}="OK",J${r}="Confirmada"),ROUND(F${r}*H${r},2),0)`,
 `IF(AND(K${r}="OK",J${r}="Confirmada"),F${r},0)`,
 `IF(K${r}<>"OK","",ROUND(${sum(rr('Caixa','K'),rr('Caixa','N'),'S'+r,...before('Caixa','C'))},2))`,
 `IF(OR(K${r}<>"OK",C${r}>=Painel!$G$5),"",IF(J${r}="Cancelada",0,MAX(0,ROUND(L${r}-O${r},2))))`,
 `IF(OR(K${r}<>"OK",C${r}>=Painel!$G$5),"",MAX(0,ROUND(O${r}-L${r},2)))`,
 `IF(OR(K${r}<>"OK",C${r}>=Painel!$G$5),"",IF(O${r}<0,"Revisar estorno",IF(Q${r}>0,"A devolver",IF(J${r}="Cancelada","Cancelada",IF(P${r}=0,"Quitada",IF(O${r}>0,"Parcial","Pendente"))))))`,k('B'+r),k('E'+r)]);
 block('Despesas',r,'H','L',[
 valid(r,'G',[[`OR(NOT(${keyOK('B'+r)}),${cnt(rr('Despesas','L'),'L'+r)}<>1)`,'Revisar ID'],[`OR(NOT(${dateok('C'+r)}),NOT(${dateok('D'+r)}),E${r}="",F${r}="",NOT(${number('G'+r,0.01,1e8)}))`,'Revisar dados e valor']]),
 `IF(H${r}="OK",ROUND(G${r},2),0)`,
 `IF(OR(H${r}<>"OK",C${r}>=Painel!$G$5),"",ROUND(${sum(rr('Caixa','L'),rr('Caixa','N'),'L'+r,...before('Caixa','C'))},2))`,
 `IF(J${r}="","",MAX(0,ROUND(I${r}-J${r},2)))`,k('B'+r)]);
 block('Caixa',r,'H','N',[
 valid(r,'G',[[`OR(NOT(${keyOK('B'+r)}),${cnt(rr('Caixa','M'),'M'+r)}<>1)`,'Revisar ID'],[`OR(NOT(${dateok('C'+r)}),NOT(${number('F'+r,0.01,1e8)}),G${r}="")`,'Revisar data/valor/meio'],[`NOT(OR(D${r}="Recebimento",D${r}="Estorno",D${r}="Pagamento"))`,'Tipo inválido'],[`IF(D${r}="Pagamento",${lookup('Despesas','H','L','N'+r)}<>"OK",${lookup('Vendas','K','S','N'+r)}<>"OK")`,'Origem inválida'],[`C${r}<IF(D${r}="Pagamento",${lookup('Despesas','C','L','N'+r)},${lookup('Vendas','C','S','N'+r)})`,'Anterior à origem']]),
 `IF(AND(H${r}="OK",D${r}="Recebimento"),ROUND(F${r},2),0)`,
 `IF(AND(H${r}="OK",OR(D${r}="Estorno",D${r}="Pagamento")),ROUND(F${r},2),0)`,
 `IF(H${r}="OK",I${r}-IF(D${r}="Estorno",J${r},0),0)`,
 `IF(AND(H${r}="OK",D${r}="Pagamento"),J${r},0)`,k('B'+r),k('E'+r)]);
 block('Relatorios',r,'B','H',[
 `IF(Produtos!L${r}<>"OK","",Produtos!B${r})`,`IF(B${r}="","",Produtos!C${r})`,`IF(B${r}="","",${sum(rr('Vendas','N'),rr('Vendas','T'),k('B'+r),...between('Vendas','C'))})`,
 `IF(B${r}="","",${sum(rr('Vendas','L'),rr('Vendas','T'),k('B'+r),...between('Vendas','C'))})`,`IF(B${r}="","",Produtos!I${r})`,`IF(B${r}="","",Produtos!J${r})`,`IF(OR(B${r}="",D${r}=0),"",COUNTIF($D$7:$D$${n},">"&D${r})+COUNTIF($D$7:D${r},D${r}))`]);
}
V('Painel','B5','Mês de referência. Altere a célula amarela.');V('Painel','C5',d(12,1));R('Painel','C5').setNumberFormat('mmmm/yyyy');R('Painel','C5').format.fill=edit;
V('Painel','D5','Início do mês');V('Painel','F5','Corte exclusivo');F('Painel','E5','DATE(YEAR(C5),MONTH(C5),1)');F('Painel','G5','DATE(YEAR(C5),MONTH(C5)+1,1)');R('Painel','E5').setNumberFormat(dt);R('Painel','G5').setNumberFormat(dt);
const marks=[
 ['Faturado no mês',sum(rr('Vendas','L'),...between('Vendas','C'))],
 ['Custo dos itens vendidos no mês',sum(rr('Vendas','M'),...between('Vendas','C'))],
 ['Despesas lançadas no mês',sum(rr('Despesas','I'),...between('Despesas','C'))],
 ['Resultado gerencial do mês','C8-C9-C10'],
 ['Entrou no caixa no mês',sum(rr('Caixa','I'),...between('Caixa','C'))],
 ['Saiu do caixa no mês',sum(rr('Caixa','J'),...between('Caixa','C'))],
 ['Movimento líquido de caixa no mês','C12-C13'],
 ['A receber no corte','SUM('+rr('Vendas','P')+')'],
 ['A pagar no corte','SUM('+rr('Despesas','K')+')'],
 ['A devolver ou revisar no corte','SUM('+rr('Vendas','Q')+')'],
 ['Produtos no nível de reposição',cnt(rr('Produtos','J'),'"Repor"')],
 ['Produtos com saldo negativo',cnt(rr('Produtos','J'),'"Saldo negativo"')],
 ['Linhas para corrigir (toda a base)',Object.entries({Produtos:'L',Clientes:'I',Estoque:'H',Vendas:'K',Despesas:'H',Caixa:'H'}).map(([s,c])=>`(COUNTIF(${rr(s,c)},"?*")-COUNTIF(${rr(s,c)},"OK"))`).join('+')],
 ['Saldo inicial informado','IF(ISNUMBER(C23),C23,"Não informado")'],
 ['Saldo de caixa no corte','IF(ISNUMBER(C23),C23+'+sum(rr('Caixa','I'),...before('Caixa','C'))+'-'+sum(rr('Caixa','J'),...before('Caixa','C'))+',"Informe o saldo inicial")'],
];
mk('Painel',7,['Indicador','Resultado']);R('Painel','B7:C7').format={fill:dark,font:{name:'Helvetica Neue',color:'#FFFFFF',size:10,bold:true}};
marks.forEach(([l,f],i)=>{V('Painel','B'+(i+8),l);F('Painel','C'+(i+8),f);if(i%2===0)R('Painel','B'+(i+8)+':C'+(i+8)).format.fill=pale;});
R('Painel','C8:C17').setNumberFormat(money);R('Painel','C21:C23').setNumberFormat(money);
V('Painel','B23','Digite o saldo anterior ao primeiro lançamento');V('Painel','C23',100);R('Painel','C23').format.fill=edit;
mk('Painel',25,['Produtos mais vendidos','Unidades']);R('Painel','B25:C25').format={fill:dark,font:{name:'Helvetica Neue',color:'#FFFFFF',size:10,bold:true}};
for(let i=1;i<=5;i++){F('Painel','B'+(25+i),`IFERROR(INDEX(${rr('Relatorios','C')},MATCH(${i},${rr('Relatorios','H')},0)),"")`);F('Painel','C'+(25+i),`IFERROR(INDEX(${rr('Relatorios','D')},MATCH(${i},${rr('Relatorios','H')},0)),"")`);}
V('Painel','E25','Fluxo do mês');V('Painel','F25','R$');V('Painel','E26','Entradas');V('Painel','E27','Saídas');F('Painel','F26','C12');F('Painel','F27','C13');R('Painel','F26:F27').setNumberFormat(money);
const ch=map.Painel.charts.add('bar',R('Painel','E25:F27'));ch.titleText='Entradas e saídas de caixa (R$)';ch.hasLegend=false;ch.setPosition('E8','I21');
const guide=[
 ['1. Cadastros','Em Produtos e Clientes, use códigos de texto únicos. Exemplo: 001 e 1 são diferentes.'],
 ['2. Entradas e ajustes','Registre o saldo inicial como uma Entrada para cada SKU. Ajustes pedem motivo.'],
 ['3. Vendas','Use um ID por item. Digite o preço e o custo praticados: alterar o catálogo não altera a margem antiga.'],
 ['4. Caixa','Inclua entradas e pagamentos só quando ocorrerem. Divida um pagamento com vários itens entre os seus IDs.'],
 ['5. Painel','Escolha o mês. Compare faturamento (data da venda) e caixa (data de pagamento).'],
 ['Venda cancelada','A baixa deixa de contar e o dinheiro recebido continua no caixa. Registre o estorno apenas quando efetuado.'],
 ['Ajustes e alertas','Saldo negativo pede revisão. Veja as linhas sinalizadas: inválidas não entram nas contas.'],
 ['Leitura histórica','O status atual cancela a venda em todos os meses. Não é fechamento histórico imutável.'],
 ['Saldo inicial','Informe o saldo imediatamente anterior ao primeiro lançamento. Não é uma consulta ao banco.'],
 ['Limites do piloto','80 registros por aba. Use as linhas 7 a 86. Um arquivo por operação, sem edição simultânea.'],
 ['Cartão digital','Nenhuma integração ativa. Para avaliar, é necessário conhecer os meios de captura e exportação do cartão.'],
 ['¹ Valores no corte','As colunas de caixa/pendência da aba Vendas refletem a data de corte escolhida no Painel.'],
];
guide.forEach((a,i)=>mk('Guia',i+7,a));R('Guia','B7:C18').format.rowHeight=19;
await fs.mkdir(out,{recursive:true});
w.recalculate();
const checks=await w.inspect({kind:'table',range:'Painel!B8:C22',include:'values,formulas',tableMaxRows:16,tableMaxCols:2});
await fs.writeFile(out+'/inspecao-'+scenario+'.ndjson',checks.ndjson);
const bin=await SpreadsheetFile.exportXlsx(w);await bin.save(out+'/Gestao_Comercial_'+scenario+'.xlsx');
if(scenario==='base'&&process.env.RENDER!=='no'){
 for(const [s,rg] of Object.entries({Painel:'A1:I24',Produtos:'A1:L12',Clientes:'A1:I11',Estoque:'A1:K12',Vendas:'A1:K12',Despesas:'A1:L11',Caixa:'A1:L12',Relatorios:'A1:H12',Guia:'A1:C19'})){
 try{const img=await w.render({sheetName:s,range:rg,scale:1.3});await fs.writeFile(out+'/preview-'+s+'.png',new Uint8Array(await img.arrayBuffer()));}catch(err){console.warn(s,err.message);}
 }
}
