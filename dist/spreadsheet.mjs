const encoder=new TextEncoder();
const xlsxMime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packaging='http://schemas.openxmlformats.org/package/2006';
const spreadsheet='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const xmlDeclaration='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const entities={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'};
const xml=text=>String(text).replace(/_x([0-9a-f]{4})_/gi,"_x005F_x$1_").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/[&<>"']/g,c=>entities[c]);

function worksheet({headers,rows}) {
  const lines=[headers,...rows].map((row,i)=>{
    const cells=row.map((value,col)=>{
      const ref=String.fromCharCode(65+col)+(i+1);
      return typeof value==='number'?`<c r="${ref}" s="1"><v>${value.toFixed(2)}</v></c>`:
        `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(value??'')}</t></is></c>`;
    }).join('');
    return `<row r="${i+1}">${cells}</row>`;
  }).join('');
  const cols=headers.map((_,i)=>`<col min="${i+1}" max="${i+1}" width="${i===0||headers[i]==='Descrição'?34:22}" customWidth="1"/>`).join('');
  return xmlDeclaration+`<worksheet xmlns="${spreadsheet}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${lines}</sheetData></worksheet>`;
}

const crcTable=Uint32Array.from({length:256},(_,byte)=>{
  let v=byte;
  for(let i=0;i<8;i++) v=(v>>>1)^((v&1)?0xedb88320:0);
  return v>>>0;
});
function crc32(bytes) {
  let crc=0xffffffff;
  for (const byte of bytes) crc=(crc>>>8)^crcTable[(crc^byte)&255];
  return (crc^0xffffffff)>>>0;
}

// OOXML uses a ZIP container. Storing the small XML parts keeps the export synchronous and offline.
function zip(parts) {
  const local=[], central=[];
  let offset=0, directorySize=0;
  for(const [file,value] of parts) {
    const name=encoder.encode(file),bytes=encoder.encode(value),crc=crc32(bytes);
    const header=new Uint8Array(30);
    const h=new DataView(header.buffer);
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(12,33,true);
    h.setUint32(14,crc,true);h.setUint32(18,bytes.length,true);h.setUint32(22,bytes.length,true);h.setUint16(26,name.length,true);
    local.push(header,name,bytes);
    const record=new Uint8Array(46);
    const d=new DataView(record.buffer);
    d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(14,33,true);
    d.setUint32(16,crc,true);d.setUint32(20,bytes.length,true);d.setUint32(24,bytes.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);
    central.push(record,name);
    offset+=header.length+name.length+bytes.length;
    directorySize+=record.length+name.length;
  }
  const end=new Uint8Array(22);
  const e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,parts.length,true);e.setUint16(10,parts.length,true);e.setUint32(12,directorySize,true);e.setUint32(16,offset,true);
  return new Blob([...local,...central,end],{type:xlsxMime});
}

export function reportWorkbook(report) {
  const meta={name:'Período',headers:['Informação','Detalhe'],rows:[['Negócio',report.name],['Período',report.period],...report.notes.map(note=>['Observação',note])]};
  const sheets=[report.summary,...(report.sheet===report.summary?[]:[report.sheet]),meta];
  const overrides=sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('');
  const styleRelation=`<Relationship Id="style" Type="${office}/styles" Target="styles.xml"/>`;
  const styles=`<styleSheet xmlns="${spreadsheet}"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const targets=sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${office}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('');
  const names=sheets.map((sheet,i)=>`<sheet name="${xml(sheet.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('');
  return zip([
    ['[Content_Types].xml',xmlDeclaration+`<Types xmlns="${packaging}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${overrides}</Types>`],
    ['_rels/.rels',xmlDeclaration+`<Relationships xmlns="${packaging}/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',xmlDeclaration+`<workbook xmlns="${spreadsheet}" xmlns:r="${office}"><sheets>${names}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',xmlDeclaration+`<Relationships xmlns="${packaging}/relationships">${targets}${styleRelation}</Relationships>`],
    ['xl/styles.xml',xmlDeclaration+styles],
    ...sheets.map((sheet,i)=>[`xl/worksheets/sheet${i+1}.xml`,worksheet(sheet)])
  ]);
}
