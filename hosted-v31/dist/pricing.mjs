/** Valores em centavos; percentuais em centésimos de ponto percentual. */
export function simulatePrice(cost, price, feeBps, targetBps){
 if(!Number.isSafeInteger(cost)||cost<0||!Number.isSafeInteger(price)||price<=0)return {error:'Informe um custo e um preço válidos.'};
 if(!Number.isInteger(feeBps)||feeBps<0||feeBps>=10000||!Number.isInteger(targetBps)||targetBps<0||targetBps>=10000)return {error:'Informe percentuais de 0 até menos de 100%.'};
 const denominator=10000-feeBps-targetBps;
 if(denominator<=0)return {error:'As taxas e a sobra desejada precisam somar menos de 100%.'};
 const feeFor=value=>Math.ceil(value*feeBps/10000);
 let suggested=Math.max(1,Math.ceil(cost*10000/denominator));
 // Considera arredondamento de taxa para cima, sem prometer sobra superior à disponível.
 while(suggested<=100000000000&&(suggested-cost-feeFor(suggested))*10000<targetBps*suggested)suggested++;
 if(suggested>100000000000)return {error:'O preço necessário ficou alto demais. Revise custos e percentuais.'};
 const currentFee=feeFor(price),currentRemaining=price-cost-currentFee;
 const suggestedFee=feeFor(suggested),suggestedRemaining=suggested-cost-suggestedFee;
 return {suggested,currentFee,currentRemaining,suggestedFee,suggestedRemaining};
}
