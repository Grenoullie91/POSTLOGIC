import {labModels} from "./lab-models.mjs";
const number=(value,max)=>{
  if(value===null||value===undefined||String(value).trim()==='')return null;
  const n=Number(value);
  return Number.isFinite(n)&&n>=0&&n<=max?n:null;
};
export function estimateInference(values){
  const [input,output,requests,inputRate,outputRate]=[
    ['input',1e7],['output',1e7],['requests',1e8],['inputRate',1e5],['outputRate',1e5]
  ].map(([key,max])=>number(values[key],max));
  if([input,output,requests,inputRate,outputRate].includes(null)||![input,output,requests].every(Number.isInteger))return null;
  const perRequest=(input*inputRate+output*outputRate)/1e6;
  return {perRequest,day:perRequest*requests,month:perRequest*requests*30};
}
export function permissionOutcome({read=false,draft=false,submit=false,confirmed=false}={}){
  return [
    {label:'Read a sample request',allowed:read,why:read?'The request is in the allowed sample inbox.':'Reading access is disabled.'},
    {label:'Draft from text you supply',allowed:draft,why:draft?'Drafting can use text already supplied by a person.':'Drafting access is disabled.'},
    {label:'Submit the sample decision',allowed:read&&draft&&submit&&confirmed,
      why:!submit?'Submission access is disabled.':!read||!draft?'This workflow requires the request and a draft before submission.':!confirmed?'The named reviewer must approve this decision.':'All three permissions and reviewer approval are present in this simulation.'},
  ];
}

export function estimateLab(id,values){
  const module=labModels.find(item=>item.id===id);
  if(!module)return null;
  const fields={};
  for(const [key,, ,min,max,step] of module.inputs){
    const value=number(values[key],max);
    if(value===null||value<min||step===1&&!Number.isInteger(value))return null;
    fields[key]=value;
  }
  if(id==='context-budget'){
    const {limit,instructions,documents,history,tools,answer}=fields;
    return {remaining:limit-instructions-documents-history-tools-answer,used:instructions+documents+history+tools};
  }
  if(id==='agent-reliability')return {success:(fields.chance/100)**fields.steps};
  if(id==='optical-computing'){
    const {other,core,speed}=fields;
    const before=other+core,after=other+core/speed;
    return {before,after,speedup:after?before/after:null};
  }
  if(id==='memory-movement'){
    const movement=1000*fields.data/fields.bandwidth;
    return {movement,serial:movement+fields.compute,overlapped:Math.max(movement,fields.compute)};
  }
  const {arrival,service,workers}=fields;
  const rate=60/service,load=arrival/rate,utilization=load/workers;
  if(utilization>=1)return {utilization,waiting:null};
  let term=1,sum=0;
  for(let n=0;n<workers;n++){sum+=term;term*=load/(n+1);}
  const tail=term/(1-utilization);
  return {utilization,waiting:60*(tail/(sum+tail))/(workers*rate-arrival)};
}

const fmt=new Intl.NumberFormat('en',{maximumSignificantDigits:4});
export function describeLab(id,result,lang='en'){
  if(lang==='de'){
    if(!result)return 'Gib für jedes Feld einen Wert innerhalb der angegebenen Grenzen ein.';
    const n=value=>new Intl.NumberFormat('de-DE',{maximumSignificantDigits:4}).format(value);
    switch(id){
      case 'context-budget': return result.remaining<0?`Geschätzter Überlauf: ${n(-result.remaining)} Token.`:`Nach Abzug der Antwortreserve bleiben etwa ${n(result.remaining)} Token.`;
      case 'agent-reliability': return `Unter diesen Annahmen gelingen alle Schritte mit einer Wahrscheinlichkeit von ${n(result.success*100)} %.`;
      case 'local-ai-queue': return result.waiting===null?`Auslastung: ${n(result.utilization*100)} %. Bei dieser Last gibt es keine stationäre mittlere Wartezeit.`:`Auslastung: ${n(result.utilization*100)} %. Erwartete Wartezeit vor der Bearbeitung: ${n(result.waiting)} Sekunden.`;
      case 'optical-computing': return result.speedup===null?'Bei einer Dauer von null ist die Beschleunigung undefiniert.':`Die Dauer ändert sich von ${n(result.before)} ms auf ${n(result.after)} ms (Faktor ${n(result.speedup)}).`;
      case 'memory-movement': return `Transfer: ${n(result.movement)} ms. Seriell: ${n(result.serial)} ms. Untergrenze bei perfekter Überlappung: ${n(result.overlapped)} ms.`;
    }
  }
  if(!result)return 'Enter a value for each input within the stated bounds.';
  const n=value=>fmt.format(value);
  switch(id){
    case 'context-budget': return result.remaining<0?`Estimated overflow: ${n(-result.remaining)} tokens.`:`Estimated room after the answer reserve: ${n(result.remaining)} tokens.`;
    case 'agent-reliability': return `Chance all steps succeed under these assumptions: ${n(result.success*100)}%.`;
    case 'local-ai-queue': return result.waiting===null?`Utilization ${n(result.utilization*100)}%. No stationary mean wait at this load.`:`Utilization ${n(result.utilization*100)}%. Expected queue wait: ${n(result.waiting)} seconds before service.`;
    case 'optical-computing': return result.speedup===null?'A zero-duration task has no defined speedup.':`Task time changes from ${n(result.before)} ms to ${n(result.after)} ms (about ${n(result.speedup)}× speedup).`;
    case 'memory-movement': return `Movement takes ${n(result.movement)} ms. Serial time: ${n(result.serial)} ms. Perfect-overlap lower bound: ${n(result.overlapped)} ms.`;
  }
}
