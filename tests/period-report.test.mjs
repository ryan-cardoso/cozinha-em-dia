import test from 'node:test';
import assert from 'node:assert/strict';
import {makePeriodReport,csvReport} from '../dist/period-report.mjs';
import {reportWorkbook} from '../dist/spreadsheet.mjs';
import {cancelSale,addRefund} from '../dist/finance.mjs';

const period={start:'2026-11-01',end:'2026-11-30'};
const sale=addRefund(cancelSale({type:'sale',date:'2026-11-01',amount:3000,description:'=1+1 <reserva>',
 payments:[{date:'2026-11-02',amount:3000,fee:100}],costSnapshot:1000},'2026-11-03',500),
 {id:'f',date:'2026-11-03',amount:500});
const expense={type:'expense',date:'2026-11-04',amount:700,description:'Fornecedor 11',payments:[{date:'2026-11-05',amount:700,fee:0}]};

test('resumo preserva totais do período e o compartilhamento esconde descrições por padrão',async()=>{
 const cash=makePeriodReport([sale,expense],period,'Café & Pão','cash');
 assert.deepEqual(cash.summary.rows.slice(0,5).map(row=>row[1]),[25,29,12,17,5]);
 assert.equal(cash.summary.rows.find(([x])=>x==='Resultado estimado')[1],7);
 assert.equal(cash.sheet.rows.length,3);
 assert.equal(cash.sheet.headers.includes('Descrição'),false);
 assert.doesNotMatch(cash.message,/reserva|Fornecedor/);
 assert.doesNotMatch(await csvReport(cash.sheet).text(),/reserva|Fornecedor/);
 const named=makePeriodReport([sale,expense],period,'Café & Pão','entries',true);
 assert.match(await csvReport(named.sheet).text(),/"'=1\+1 <reserva>"/);
 assert.match(await csvReport(named.sheet).text(),/"25,00"/);
});

function zipEntries(bytes){
 const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const files=new Map(),decoder=new TextDecoder();
 let offset=0;
 while(data.getUint32(offset,true)===0x04034b50){
  const size=data.getUint32(offset+18,true),length=data.getUint16(offset+26,true),start=offset+30+length;
  files.set(decoder.decode(bytes.slice(offset+30,start)),decoder.decode(bytes.slice(start,start+size)));
  offset=start+size;
 }
 return files;
}
test('XLSX contém abas, texto escapado e valores numéricos, inclusive em períodos vazios',async()=>{
 const report=makePeriodReport([sale,expense],period,'Café & Pão','entries',true);
 const file=reportWorkbook(report);
 const parts=zipEntries(new Uint8Array(await file.arrayBuffer()));
 assert.match(parts.get('xl/workbook.xml'),/name="Lançamentos"/);
 assert.match(parts.get('xl/worksheets/sheet2.xml'),/=1\+1 &lt;reserva&gt;/);
 assert.match(parts.get('xl/worksheets/sheet2.xml'),/<v>25\.00<\/v>/);
 assert.doesNotMatch(parts.get('xl/worksheets/sheet2.xml'),/<f[ >]/);
 assert.match(parts.get('xl/worksheets/sheet3.xml'),/Café &amp; Pão/);
 const empty=makePeriodReport([],period,'Teste','cash');
 assert.deepEqual(empty.sheet.rows,[]);
 assert.match(await csvReport(empty.sheet).text(),/"Data";"Caixa"/);
});

