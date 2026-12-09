import {budgetOptions,periods} from './worker-editorial.mjs';

export function modelBoundary(scope,store,env,clock=()=>new Date().toISOString()){
  const assistant=scope==='web';
  const fallback=env.POSTLOGIC_OPENAI_MODEL;
  const writer=env.POSTLOGIC_RADAR_OPENAI_MODEL??fallback;
  const review=env.POSTLOGIC_RADAR_REVIEW_MODEL??writer;
  const limits=budgetOptions(env);
  const totalMonthLimit=Number(env.POSTLOGIC_API_MONTH_BUDGET)*1e6;
  const chatMonthLimit=Number(env.POSTLOGIC_ASK_MONTH_BUDGET)*1e6;
  const cachedInputRate=Number(env.POSTLOGIC_API_CACHED_INPUT_USD_PER_MILLION??limits.inputRate);
  if(![totalMonthLimit,chatMonthLimit,limits.monthLimit].every(n=>Number.isSafeInteger(n)&&n>0)||
     chatMonthLimit+limits.monthLimit>totalMonthLimit)throw Error('Invalid monthly API budget allocation');
  if(!Number.isFinite(cachedInputRate)||cachedInputRate<0||cachedInputRate>limits.inputRate)
    throw Error('Invalid cached input price');
  const reviewLimit=Number(env.POSTLOGIC_RADAR_REVIEW_MAX_OUTPUT_TOKENS??3600);
  const dayLimit=Math.floor(Number(env.POSTLOGIC_ASK_DAY_BUDGET??0.15)*1e6);
  const key=env.OPENAI_API_KEY;
  const requestLimit=Number(env.POSTLOGIC_DAILY_ASK_LIMIT??40);
  if(!['web','ai'].includes(scope))throw Error('Invalid model scope');
  return {
    key,
    parallel:assistant?Math.min(2,Math.max(1,Number(env.POSTLOGIC_ASK_CONCURRENCY)||2)):1,
    begin(raw,headers){
      if(headers.authorization)return {status:403};
      if(!key||!Object.values(limits).every(Boolean))return {status:503};
      if(store.modelFault()||assistant&&store.assistantPaused())return {status:503};
      let payload;
      try{payload=JSON.parse(raw);}catch{return {status:400};}
      if(!payload||typeof payload!=='object'||Array.isArray(payload))return {status:400};
      const operation=assistant?'assistant':headers['x-postlogic-operation'];
      const article=assistant?'assistant':headers['x-postlogic-project'];
      const maxOutput=assistant?500:operation==='verify'?reviewLimit:5200;
      const model=assistant?fallback:operation==='verify'?review:writer;

      if(!model||!['assistant','verify','write','revise'].includes(operation)||(!assistant&&(operation==='assistant'||!/^\d{1,15}$/.test(article??'')))||
        !Number.isInteger(requestLimit)||requestLimit<1||requestLimit>250||!Number.isInteger(maxOutput)||maxOutput<1||!Number.isSafeInteger(dayLimit)||dayLimit<0||
        typeof payload.input!=='string'||typeof payload.instructions!=='string'||
        !assistant&&!/\bjson\b/i.test(payload.instructions)||
        payload.model!==model||payload.max_output_tokens!==maxOutput||
        Buffer.byteLength(payload.input+payload.instructions)>(assistant?14884:90000))return {status:422};
      const input=assistant?payload.input:'JSON source packet:\n'+payload.input;
      const inputLimit=assistant?16384:Buffer.byteLength(input+payload.instructions)+1500;
      const body={model,store:false,service_tier:'default',instructions:payload.instructions,input,max_output_tokens:maxOutput};
      if(!assistant)body.text={format:{type:'json_object'}};
      const at=clock();
      const cost=Math.ceil(inputLimit*limits.inputRate+maxOutput*limits.outputRate);
      if(!Number.isSafeInteger(cost))return {status:503};
      let blocked;
      const id=store.reserve({at,...periods(at),...limits,totalMonthLimit,pool:assistant?'assistant':'editorial',article,model,operation,cost,
        ...(assistant?{weekLimit:undefined,monthLimit:chatMonthLimit,articleLimit:chatMonthLimit,dayLimit,requestLimit}:{}),
        onBlocked:reason=>{blocked=reason;}});
      return id?{id,body,cost}:{status:429,blocked};
    },
    finish(reservation,raw){
      let usage;
      try{usage=JSON.parse(raw).usage;}catch{return;}
      if(!usage||[usage.input_tokens,usage.output_tokens].some(n=>!Number.isSafeInteger(n)||n<0))return;
      const reportedCached=usage.input_tokens_details?.cached_tokens;
      const cached=Number.isSafeInteger(reportedCached)&&reportedCached>=0&&reportedCached<=usage.input_tokens?reportedCached:0;
      const actual=Math.ceil((usage.input_tokens-cached)*limits.inputRate+cached*cachedInputRate+usage.output_tokens*limits.outputRate);
      if(!Number.isSafeInteger(actual))return;
      store.record(reservation.id,actual,usage.input_tokens,usage.output_tokens);
      if(actual>reservation.cost)store.tripModelFault();
    },
  };
}
