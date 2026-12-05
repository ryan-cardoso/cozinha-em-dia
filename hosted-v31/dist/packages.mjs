import {unitInfo} from './calculations.mjs?v=20261205-correcoes';

const validQuantity=n=>Number.isFinite(n)&&n>0&&n<=10000000&&Math.abs(n*1000-Math.round(n*1000))<1e-6;
/** Calcula a quantidade em gramas, mililitros ou unidades sem supor equivalências. */
export function packageQuantity(count,size,unit,expectedKind=null){
 const info=unitInfo[unit];
 if(!validQuantity(count)||!validQuantity(size)||!info||(expectedKind&&info.kind!==expectedKind))return null;
 const quantityBase=Math.round(count*size*info.factor*1000)/1000;
 if(!Number.isFinite(quantityBase)||quantityBase<=0||quantityBase>1e10)return null;
 return {quantityBase,kind:info.kind};
}
export function validPackageInfo(info,quantityBase,expectedKind=null){
 if(info===undefined)return true;
 if(!info||typeof info!=='object'||Array.isArray(info))return false;
 const result=packageQuantity(info.count,info.size,info.unit,expectedKind);
 return !!result&&Number.isFinite(quantityBase)&&Math.abs(result.quantityBase-quantityBase)<1e-6;
}


/** Encontra medida editável sem perder a precisão salva, inclusive em volumes grandes. */
export function editableQuantity(base,kind){
 const small=kind==='weight'?'g':kind==='volume'?'ml':'un';
 const large=kind==='weight'?'kg':kind==='volume'?'l':'un';
 if(base==null)return {unit:large,value:''};
 const unit=base>=1000&&Number.isInteger(base)?large:small;
 const quantity=base/unitInfo[unit].factor;
 return {unit,value:String(quantity).replace('.',',')};
}
