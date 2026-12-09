const berlin=new Intl.DateTimeFormat('sv-SE',{
  timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',hourCycle:'h23'
});
const minute=60_000,hour=60*minute;
export const berlinDay=at=>berlin.format(new Date(at)).slice(0,10);

export function journalSlot(at){
  const instant=new Date(at);
  const local=berlin.format(instant);
  if(!['07','17'].includes(local.slice(11,13))||Number(local.slice(14,16))>=15)return null;
  return new Date(Math.floor(+instant/hour)*hour).toISOString();
}

export function nextJournalSlot(at){
  const start=Math.floor(Date.parse(at)/hour)*hour;
  for(let offset=1;offset<=26;offset++){
    const slot=journalSlot(start+offset*hour);
    if(slot)return slot;
  }
  throw Error('Could not determine the next Berlin Journal slot.');
}
