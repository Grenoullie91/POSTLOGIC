export const emptySignal=()=>({v:1,attempts:{},active:null});
const idPattern=/^(?:daily:\d{4}-\d{2}-\d{2}|topic:[a-z-]{1,25}|evidence|practice)$/;
const version=/^[a-f0-9]{64}$/;
export const importLimit=240000;

export function parseSignal(raw){
  if(typeof raw!=='string'||raw.length>importLimit)throw Error('Quiz progress file is too large.');
  const data=JSON.parse(raw);
  if(data?.v!==1||!data.attempts||Array.isArray(data.attempts)||Object.keys(data.attempts).length>110||
     Object.keys(data).some(key=>!['v','attempts','active'].includes(key)))throw Error('Invalid quiz settings.');
  for(const [id,runs] of Object.entries(data.attempts)){
    if(!idPattern.test(id)||!Array.isArray(runs)||runs.length>8)throw Error('Invalid quiz history.');
    const seen=new Set();
    for(const run of runs){
      if(!run||typeof run.key!=='string'||!/^[a-z0-9-]{1,48}$/.test(run.key)||seen.has(run.key)||
         !Array.isArray(run.deck)||run.deck.length!==5||!run.deck.every(key=>typeof key==='string'&&version.test(key))||
         new Set(run.deck).size!==run.deck.length||!Array.isArray(run.replies)||run.replies.length>5||
         !run.replies.every(a=>a===null||Array.isArray(a)&&a.length<=5&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&i>=0&&i<5))||
         !Number.isInteger(run.step)||run.step<0||run.step>5||
         run.done!==null&&(!Number.isInteger(run.done?.points)||!Number.isInteger(run.done?.total)||
           run.done.points<0||run.done.points>run.done.total||run.done.total>5||run.step!==5||Object.keys(run.done).some(key=>!['points','total'].includes(key)))||
         !Number.isSafeInteger(run.at)||run.at<0||Object.keys(run).some(key=>!['key','deck','replies','step','done','at'].includes(key)))
        throw Error('Invalid quiz attempt.');
      seen.add(run.key);
    }
  }
  if(data.active!==null&&(typeof data.active?.id!=='string'||!idPattern.test(data.active.id)||
     typeof data.active?.key!=='string'||!data.attempts[data.active.id]?.some(run=>run.key===data.active.key&&!run.done)||
     Object.keys(data.active).some(key=>!['id','key'].includes(key))))throw Error('Invalid active attempt.');
  return data;
}

export function scoreSignal(questions,replies){
  return questions.reduce((score,q,i)=>{
    if(!q||q.withdrawn)return score;
    score.total++;
    const answer=replies[i]??[];
    if(answer.length===q.correct.length&&q.correct.every(value=>answer.includes(value)))score.points++;
    return score;
  },{points:0,total:0});
}

export function signalDeck(questions,previous,fixed){
  if(fixed)return questions.map(q=>q.revision);
  const seen=new Set(previous.flatMap(run=>run.deck));
  const recent=new Set(previous.at(-1)?.deck??[]);
  return [...questions].filter(q=>!q.withdrawn).sort((a,b)=>
    Number(recent.has(a.revision))-Number(recent.has(b.revision))||Number(seen.has(a.revision))-Number(seen.has(b.revision)))
    .slice(0,5).map(q=>q.revision);
}

export function pathForSignal(id){
  if(id.startsWith('daily:'))return '/signal-check?date='+id.slice(6)+'#signal-play';
  if(id.startsWith('topic:'))return '/signal-check?mode=topic&topic='+id.slice(6)+'#signal-play';
  return '/signal-check'+(id==='evidence'?'?mode=evidence':'')+'#signal-play';
}
