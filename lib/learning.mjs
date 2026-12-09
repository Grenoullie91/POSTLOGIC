import {connections} from '../content/learning.mjs';
import {berlinDay} from './today-data.mjs';
const methods=[
  {id:'sqlite-data',title:'SQLite with a local Datasette view',tasks:['documents','structured'],deployment:'local',cpu:true,min:'A SQLite file and a supported Python environment.',license:'Datasette Apache-2.0; inspect the dataset’s terms separately.',why:'Makes structured records inspectable without sending the source file to an external model.',limits:'Unstructured text needs preprocessing. Keep private datasets unexposed.',alternative:'Use keyword retrieval when the task is finding prose passages.',sources:['https://docs.datasette.io/en/stable/json_api.html','https://github.com/simonw/datasette/blob/0.65.2/LICENSE'],path:'/weekend/read-a-database-through-json'},
  {id:'sqlite-fts',title:'Local lexical retrieval with SQLite FTS5',tasks:['documents','structured'],deployment:'local',cpu:true,min:'A SQLite build with FTS5 support and a corpus you can store locally.',license:'SQLite core public domain. Confirm rights for your documents and any additional tokenizer or extension.',why:'Indexed text retrieval can return inspectable passages while keeping the files in your environment.',limits:'Term-based matching can miss synonyms. Measure results on representative queries.',alternative:'Use a structured view when exact field filters are the primary action.',sources:['https://sqlite.org/fts5.html','https://sqlite.org/copyright.html'],path:'/article/rag-evaluation-set'},
  {id:'declared-tools',title:'A tool contract with a local test fixture',tasks:['workflow'],deployment:'local',cpu:true,min:'An application API and a test fixture with data you control.',license:'Choose and verify the licenses of the application and its tool libraries separately.',why:'Tests make read, draft and approval decisions explicit at the boundary.',limits:'This fixture does not establish that a production service or model is reliable.',alternative:'Keep the process manual if a reviewer cannot identify what should be authorized.',sources:['https://www.nist.gov/itl/ai-risk-management-framework'],path:'/article/agent-permissions'},
  {id:'managed-reading',title:'Managed inference with an approved source collection',tasks:['documents','technical-research'],deployment:'managed',cpu:true,min:'Permission to send the selected source excerpts externally, retrieval and a review path.',license:'Provider terms and individual source rights apply. No open-source claim about the service.',why:'A managed inference endpoint can reduce local model operation for permitted data.',limits:'Data transfer and context handling still need verification. Provider prices and retention terms need checking.',alternative:'Prefer local retrieval if source content cannot leave your environment.',sources:['https://aclanthology.org/2024.tacl-1.9/'],path:'/article/rag-evaluation-set'},
  {id:'manual-brief',title:'A sourced brief with human approval',tasks:['technical-research','workflow'],deployment:'managed',cpu:true,min:'A source list and a reviewer who can verify a conclusion.',license:'Check reuse terms for each source and any hosted tool.',why:'Evidence, contradictions and next steps can be tracked without granting tools authority to change records.',limits:'Manual review takes time and does not automate fact verification.',alternative:'Use a small local fixture to measure repetitive execution steps before delegating them.',sources:['https://www.nist.gov/itl/ai-risk-management-framework'],path:'/research'},
];
export function recommend(input){
  if(!['documents','structured','technical-research','workflow'].includes(input.task)||
    !['local','managed','either'].includes(input.deployment)||!['verified','unspecified'].includes(input.license))return [];
  const local=input.deployment==='local'||input.privacy==='local-only';
  if(input.deployment==='managed'&&local)return [];
  const matches=methods.filter(m=>m.tasks.includes(input.task)&&(!local||m.deployment==='local')&&
    (input.deployment!=='managed'||m.deployment==='managed')&&(input.license!=='verified'||['sqlite-data','sqlite-fts'].includes(m.id)));
  return matches.length>=2?matches.slice(0,3):[];
}
const statuses=new Set(['Open','Supported so far','Partially met','Met','Not met','Inconclusive']);
export function resolveForecast(record,day){
  return record.history.filter(row=>row.at<=day&&statuses.has(row.status)&&(row.status==='Open'||row.source)).at(-1)?.status??'Open';
}
export function connectionFor(at){
  const day=berlinDay(at);
  return connections[Math.floor(Date.parse(day)/86400000)%connections.length];
}
