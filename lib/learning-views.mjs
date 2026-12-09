import {claimsDue,claimsToWatch} from '../content/claims-to-watch.mjs';
import {comparison} from '../content/comparison.mjs';
import {labModels} from '../public/lab-models.mjs';
import {describeLab,estimateLab} from '../public/learning-model.mjs';
import {esc,intro} from './views.mjs';
import {followButton} from './today-views.mjs';
import {topics,sources,edition} from '../content/catalog.mjs';
import {connections,evidenceClaims,forecasts,guides} from '../content/learning.mjs';
import {resolveForecast} from './learning.mjs';
import {berlinDay} from './today-data.mjs';

const links=keys=>'<ul>'+keys.map(k=>sources[k]).filter(Boolean).map(s=>`<li><a href="${esc(s.url)}">${esc(s.name)}</a></li>`).join('')+'</ul>';
const outgoing=(target,label)=>`<a href="${esc(target)}">${esc(label)}</a>`;
const pairs=rows=>`<dl class="research-terms">${rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
export const learnHome=()=>`<div class="inner standard">${intro('POSTLOGIC','Learn by asking better questions','Examine the evidence, test a small idea or compare ways to put it to work.')}
  <div class="research-columns learn-grid">${[
    ['/evidence','Hype / Evidence','Trace a technology claim back to the evidence and its limits.'],
    ['/weekend','Build this weekend','Try two local examples with explicit success checks.'],
    ['/try','POSTLOGIC Lab','Explore context, reliability, queues, optical acceleration and memory movement.'],
    ['/stack','Choose your stack','Compare approaches from the documented POSTLOGIC library.'],
    ['/claims','Claims to Watch','Track dated statements and the evidence that would settle them.'],
    ['/forecasts','The Forecast Ledger','Follow predictions with dates and explicit evaluation criteria.'],
    ['/connection','One surprising connection','Follow a source-backed link between different technologies.'],
  ].map(([path,title,text])=>`<article class="panel"><h2>${outgoing(path,title)}</h2><p>${esc(text)}</p></article>`).join('')}</div></div>`;
export function evidencePage(availableArticles){
  return `<div class="inner standard page-narrow">${intro('Evidence and limitations','Hype / Evidence','Technology questions with a visible record of what the sources establish.')}
  ${evidenceClaims.map(c=>`<article id="${c.id}" class="panel research-section"><h2>${esc(c.title)}</h2>
  ${pairs([['The claim under examination',c.claim],['What was shown',c.shown],['What still needs evidence',c.gaps],['A counterpoint',c.counter],['Current assessment',c.judgement]])}
  <h3>Evidence timeline</h3><ol>${c.history.map(r=>`<li>${esc(r.date??r.year)} · ${outgoing(sources[r.source].url,r.label)}</li>`).join('')}</ol>
  <h3>Original sources</h3>${links(c.refs)}${Object.hasOwn(availableArticles,c.article)?'<p>'+outgoing('/article/'+c.article,'Read the related analysis')+'</p>':''}</article>`).join('')}</div>`;
}
export function weekendPage(id){
  const g=guides.find(x=>x.id===id);
  if(!id)return `<div class="inner standard">${intro('Local experiments','Build this weekend','Reproduce a small result before applying the technique to your own work.')}
    <div class="research-columns learn-grid">${guides.map(x=>`<article class="panel"><h2>${outgoing('/weekend/'+x.id,x.title)}</h2><p>${esc(x.result)}</p><p class="muted">${esc(x.duration)} · Tested ${x.tested}</p></article>`).join('')}</div></div>`;
  if(!g)return null;
  return `<div class="inner standard page-narrow prose">${intro('Build this weekend',g.title,g.result)}
    ${pairs([['Who it’s for',g.audience],['Difficulty',g.difficulty],['Time estimate',g.duration],['Cost','No paid service is required. Package installation needs network access and uses local disk space.'],['Prerequisites','Python 3.12 recommended for reproducing the exact test, a virtual environment and pip.'],['Tested version',g.version+' on Python 3.12.3, '+g.tested]])}
    <p>Original project ${outgoing('https://github.com/'+g.repo,g.repo)} · ${outgoing(g.licenseUrl,g.license)} · ${outgoing(g.guide,'Official documentation')}.</p>
    <h2>Steps</h2><ol>${g.steps.map(step=>'<li>'+esc(step)+'</li>').join('')}</ol>
    <p><a download href="/examples/${g.file}">Download the example</a></p>
    <pre><code>${esc('python3 -m venv .venv\nsource .venv/bin/activate\npython -m pip install '+g.package+'\npython '+g.file)}</code></pre>
    <h2>Success check</h2><p>${esc(g.expected)}</p><h2>If the check fails</h2><p>${esc(g.problem)}</p>
    <h2>Clean up</h2><p>${esc(g.cleanup)}</p></div>`;
}
const numbers=[['input','Input tokens per request',1000,1e7,1],['output','Output tokens per request',500,1e7,1],['requests','Requests per day',20,1e8,1],
  ['inputRate','USD per million input tokens',1,1e5,'any'],['outputRate','USD per million output tokens',4,1e5,'any']];
export function interactive(kind){
  const cost=kind==='cost';
  return `<section class="panel research-section learning-module" id="${cost?'inference-cost-explorer':'agent-permissions-explainer'}" data-learning="${kind}">
    <h2>${cost?'Inference Cost Explorer':'Agent Permissions'}</h2>
    <p>${cost?'Illustrative calculation using the prices you enter. The defaults are examples without a provider or price claim.':'A simulation of a sample request. These controls affect only the explanation on this page.'}</p>
    <fieldset><legend>${cost?'Change the assumptions':'Grant sample capabilities'}</legend>
    ${cost?numbers.map(([id,label,value,max,step])=>`<label class="learn-field">${label}<input type="number" min="0" max="${max}" step="${step}" name="${id}" value="${value}"></label>`).join(''):
    `<label class="learn-check"><input type="checkbox" name="read"> Read the sample request</label><label class="learn-check"><input type="checkbox" name="draft" checked> Draft a response</label>
      <label class="learn-check"><input type="checkbox" name="submit"> Submit the decision</label><label class="learn-check"><input type="checkbox" name="confirmed"> A named reviewer has approved this decision</label>`}</fieldset>
    <div class="learn-result" data-learning-result aria-live="polite">${cost?'<p>Example total: $0.003 per request, $0.06 per day and $1.80 per 30 days.</p>':'<p>With the defaults, drafting is available and reading and submitting are blocked.</p>'}</div>
    <p class="muted">${cost?'Calculation: (input tokens × input price + output tokens × output price) ÷ 1,000,000 × requests. A month here means 30 days. Excludes tools, retries, discounts, hosting, support and tax.':'Text alternative: drafting can use supplied text. Submission requires access to the sample request, drafting, submission permission and reviewer approval.'}</p>
    <script type="module" src="/learning-client.mjs"></script></section>`;
}
function labModule(item){
  const initial=Object.fromEntries(item.inputs.map(([key,,value])=>[key,value]));
  return `<section class="panel research-section learning-module" id="${item.id}"><h2>${esc(item.title)}</h2>
  <p>${esc(item.question)}</p><p class="muted">Illustrative inputs. Results are calculated on this device.</p>
  <form data-lab="${item.id}"><fieldset><legend>Change the assumptions</legend>
  ${item.inputs.map(([key,label,value,min,max,step])=>`<label class="learn-field">${esc(label)}<input name="${key}" type="number" value="${value}" min="${min}" max="${max}" step="${step}" required></label>`).join('')}
  <button type="reset" class="pill">Reset</button></fieldset>
  <p class="learn-result" data-lab-result role="status">${esc(describeLab(item.id,estimateLab(item.id,initial)))}</p></form>
  <p>${esc(item.explanation)}</p><p>${outgoing(item.source[1],item.source[0])} · ${outgoing('/article/'+item.article,'Related article')}</p></section>`;
}
export const tryPage=()=>`<div class="inner standard page-narrow">${intro('Interactive explainers','POSTLOGIC Lab','Test a simplified model before deciding what to measure.')}<p><a class="pill" href="/signal-check?mode=evidence">Play the Evidence Game</a></p>${labModels.map(labModule).join('')}${interactive('permissions')}${interactive('cost')}</div>`;

const options=(id,title,values,selected)=>`<label>${esc(title)}<select name="${id}">${Object.entries(values).map(([v,n])=>`<option value="${v}"${selected?.[id]===v?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
export function stackPage(results=null,selected={}){
  return `<div class="inner standard page-narrow">${intro('Assistant decision mode','Choose your stack','Compare approaches from the documented library. Use only the requirements you can share publicly.')}
  <form class="panel stack-form" action="/stack#options" method="get" data-stack-form>
    ${options('task','What are you trying to do?',{'documents':'Find evidence in documents','structured':'Explore tabular records','workflow':'Build a reviewable workflow','technical-research':'Organize technical research'},selected)}
    ${options('deployment','Where can the work run?',{'either':'Either','local':'Local only','managed':'Managed service'},selected)}
    ${options('privacy','What may leave your environment?',{'general':'Permitted material can be shared','local-only':'Source data stays local'},selected)}
    ${options('license','License requirement',{'unspecified':'Review the terms for each option','verified':'Prefer components with a documented reusable license'},selected)}
    <button class="action">Compare approaches</button></form>
  ${results===null?'':`<section id="options" class="research-section"><h2>Available approaches</h2><p class="muted">Selection: ${esc(selected.deployment??'either')} deployment · Sources checked ${edition}</p>
    ${results.length?results.map(r=>`<article class="panel research-section"><h3>${esc(r.title)}</h3>
      ${pairs([['Why it fits',r.why],['Requirements',r.min],['Limits',r.limits],['License',r.license],['Consider another approach when',r.alternative]])}
      <p>${r.sources.map((s,i)=>outgoing(s,'Source '+(i+1))).join(' · ')} · ${outgoing(r.path,'Read the related explanation')}</p></article>`).join(''):
      '<p>The verified library does not contain two suitable approaches for these requirements. Broaden one condition or use the source-led assistant to explore the topic.</p>'}</section>`}
  <p>${outgoing('/assistant','Return to Ask POSTLOGIC')}</p></div>`;
}

export function claimsPage(at){
  const day=berlinDay(at),due=new Set(claimsDue(day).map(claim=>claim.id));
  return `<div class="inner standard page-narrow">${intro('Public claims and follow-up','Claims to Watch','Read the original claim, what can verify it and why the status changed.')}
  <p>These are dated records. A review date passing means evidence needs another look. It does not settle the claim.</p>
  ${claimsToWatch.map(c=>`<article class="panel research-section" id="${c.id}"><h2>${esc(c.title)}</h2>
  ${followButton('forecast:'+c.id,c.title)}<p>${esc(c.speaker)} · <time datetime="${c.date}">${c.date}</time></p>
  <blockquote><p>${esc(c.quote)}</p></blockquote><p>${outgoing(c.source,'Original source')} · ${outgoing('/topic/'+c.topic,'Follow the topic')}</p>
  ${pairs([['Status',c.history.at(-1)?.status??'unresolved'],['What would verify it',c.criteria],['Next evidence check',c.next+(due.has(c.id)?' · Due':'')]])}
  <h3>Assessment history</h3><ol>${c.history.map(row=>`<li><time datetime="${row.date}">${row.date}</time> · ${esc(row.status)} · ${esc(row.reason)} · ${outgoing(row.source,'Evidence')}</li>`).join('')}</ol></article>`).join('')}
  <p>${outgoing('/forecasts','See the separate POSTLOGIC forecasts')}</p></div>`;
}

export function forecastPage(at){
  const day=berlinDay(at);
  return `<div class="inner standard page-narrow">${intro('Forecasts with criteria','The Forecast Ledger','Review each original prediction against its declared evidence rules.')}
  ${forecasts.map(f=>`<article class="panel research-section" id="${f.id}"><h2>${esc(f.title)}</h2>${followButton('forecast:'+f.id,f.title)}
  <p><strong>${esc(resolveForecast(f,day))}</strong> · Opened <time datetime="${f.opened}">${f.opened}</time> · Evaluate by <time datetime="${f.deadline}">${f.deadline}</time></p>
  ${pairs([['Original prediction',f.statement],['Why consider it?',f.rationale],['Conditions',f.conditions],['How it will be assessed',f.criteria]])}
  <p>${outgoing(f.source,'Original release history')} · ${outgoing(f.support,'Context and API documentation')}</p>
  <h3>Assessment history</h3><ol>${f.history.map(h=>`<li>${esc(h.at)} · ${esc(h.status)} · ${esc(h.note)}${h.source?' · '+outgoing(h.source,'Evidence'):''}</li>`).join('')}</ol></article>`).join('')}
  <section class="panel research-section"><h2>Status definitions</h2>${pairs([
    ['Open','The prediction has not been resolved.'],['Supported so far','A documented intermediate observation supports the prediction.'],
    ['Partially met','Some of the predefined criteria were met.'],['Met','All the criteria were met within the horizon.'],['Not met','Evidence establishes that the threshold was not reached.'],
    ['Inconclusive','Available evidence cannot resolve the criteria.']])}</section></div>`;
}
export function connectionPage(current,availableArticles){
  return `<div class="inner standard page-narrow">${intro('Knowledge map','One surprising connection','Explore a recurring engineering question through the available evidence.')}
  ${[current,...connections.filter(c=>c.id!==current.id)].map(c=>`<article class="panel research-section" id="${c.id}"><p class="micro muted">${esc(c.relation)}</p><h2>${esc(c.title)}</h2>
  <p>${c.topics.map(k=>outgoing('/topic/'+k,topics[k].name)).join(' · ')}</p><p>${esc(c.text)}</p>
  ${links(c.refs)}<p>${Object.hasOwn(availableArticles,c.article)?outgoing('/article/'+c.article,'Read the article')+' · ':''}${outgoing('/path/'+c.path,'Follow the reading path')}</p></article>`).join('')}</div>`;
}

export function comparePage(ids,date){
  const valid=new Set(comparison.options.map(item=>item.id));
  const selected=new Set(ids.filter(id=>valid.has(id)));
  const options=comparison.options.filter(item=>selected.has(item.id));
  const stale=Date.parse(date)-Date.parse(comparison.checked)>90*86400000;
  return `<div class="inner standard page-narrow">${intro('Compare with context',comparison.title,'Three operator-run approaches. Compare the runtime, model format and evidence needed before choosing one.')}
  <p>Documentation checked <time datetime="${comparison.checked}">${comparison.checked}</time>. Display order is alphabetical by project name.</p>
  ${stale?'<p role="status">These references were checked more than 90 days ago. Recheck compatibility, licensing and release notes.</p>':''}
  <form class="panel stack-form" action="/research/compare" method="get">
    <fieldset><legend>Select approaches</legend>${comparison.options.map(item=>`<label class="learn-check"><input type="checkbox" name="item" value="${item.id}"${selected.has(item.id)?' checked':''}> ${esc(item.name)}</label>`).join('')}</fieldset>
    <input type="hidden" name="selection" value="1"><button class="action">Compare selected</button></form>
  <div class="research-columns">${options.length?options.map(item=>`<article class="panel"><h2>${esc(item.name)}</h2>
  ${pairs([['Task',item.task],['Availability',item.runtime],['Model assets',item.model],['Output quality','Not assessed under common conditions.'],['Latency and throughput','Not assessed under common conditions.'],['Total cost','Not assessed. Include hardware, utilization, energy and maintenance.'],['Limits',item.limits]])}
  <p>${outgoing(item.license,item.terms)} · ${outgoing(item.docs,'Project documentation')}</p></article>`).join(''):'<p>Choose an approach to see its documentation and constraints.</p>'}</div>
  <p>For a comparable trial, pin one compatible model and precision, use identical hardware and prompts, and specify concurrency and output lengths. Measure quality and tail latency alongside resource use.</p>
  <p>${outgoing('/article/local-inference-capacity','Read the workload guide')} · ${outgoing('/try#local-ai-queue','Explore the queue model')}</p></div>`;
}
