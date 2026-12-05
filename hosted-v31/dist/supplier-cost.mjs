export const supplierUnit={un:{kind:'unit',factor:1,label:'un.'},kg:{kind:'weight',factor:1000,label:'kg'},l:{kind:'volume',factor:1000,label:'L'}};
export function validSupplierReference(ref,kind){
 return !!ref&&typeof ref==='object'&&supplierUnit[ref.unit]?.kind===kind&&
 Number.isSafeInteger(ref.micros)&&ref.micros>0&&ref.micros<=100000000000000&&
 typeof ref.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(ref.date)&&
 typeof ref.code==='string'&&ref.code.length>0&&ref.code.length<=128;
}
export function makeSupplierReference(row,ingredient,date){
 const unit=supplierUnit[row?.unidade];
 if(!unit||unit.kind!==ingredient?.kind||row.status!=='Mudou'||!row.agora||!/^\d+,\d{2,6}$/.test(row.valorAgora||''))
 throw Error('Escolha um ingrediente compatível e uma linha com preço válido.');
 const [whole,dec]=row.valorAgora.split(',');
 const micros=Number(whole)*1000000+Number(dec.padEnd(6,'0'));
 const ref={micros,unit:row.unidade,date,code:row.id};
 if(!validSupplierReference(ref,ingredient.kind))throw Error('Preço fora do intervalo que pode ser usado na estimativa.');
 return ref;
}
export function replacementPrice(ingredient,asOf){
 const ref=ingredient?.supplierReference;
 return validSupplierReference(ref,ingredient?.kind)&&ref.date<=asOf?
 {perBase:ref.micros/(10000*supplierUnit[ref.unit].factor),date:ref.date}:null;
}
