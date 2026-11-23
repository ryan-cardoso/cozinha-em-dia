import {parseDate,periodBounds,todayISO} from './calculations.mjs?v=20261123f';
import {saleRevenue} from './finance.mjs?v=20261123f';
export function unitsForRevenue(revenue, averagePrice){
 if(!Number.isSafeInteger(revenue)||revenue<0||!Number.isSafeInteger(averagePrice)||averagePrice<=0)return null;
 return Math.ceil(revenue/averagePrice);
}
export function chooseGoal(info, settings, choice='operation'){
 if(!info?.goals)return null;
 const allowed=['operation','owner','profit'].includes(choice)?choice:'operation';
 const key=allowed==='owner'?'withOwner':allowed==='profit'?'withProfit':'operation';
 const selected=info.goals[key]?allowed:'operation';
 const goal=selected==='owner'?info.goals.withOwner:selected==='profit'?info.goals.withProfit:info.goals.operation;
 const extra=selected==='operation'?0:(settings.ownerGoal||0)+(selected==='profit'?(settings.profitGoal||0):0);
 return {choice:selected, goal, fixed:info.fixed+extra};
}
export function remainingGoal(settings,entries,goalInfo,ref=todayISO()){const days=settings.openWeekdays;if(!Array.isArray(days)||!days.length||!goalInfo?.goals||!Number.isInteger(goalInfo.rate))return null;const {start,end}=periodBounds('month',ref),now=parseDate(ref),endDate=parseDate(end),margin=10000-goalInfo.rate;if(!now||!endDate||margin<=0)return null;const sales=entries.filter(x=>x.type==='sale'&&x.date>=start&&x.date<=ref).reduce((n,x)=>n+saleRevenue(x),0),target=goalInfo.fixed,contributed=Math.round(sales*margin/10000),needed=Math.max(0,target-contributed),remainingRevenue=Math.ceil(needed*10000/margin),overrides=settings.workingOverrides||{},dates=[];for(let d=new Date(now);d<=endDate;d.setDate(d.getDate()+1)){const iso=todayISO(d),open=Object.hasOwn(overrides,iso)?overrides[iso]:days.includes(d.getDay());if(open)dates.push(iso);}return {start,end,sales,target,contributed,remainingRevenue,remainingDays:dates.length,daily:dates.length?Math.ceil(remainingRevenue/dates.length):null,progress:target>0?Math.min(100,Math.round(contributed*100/target)):100};}
