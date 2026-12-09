import {categoryCriteria,inScope} from './classification.mjs';
import { followButton } from '../today-views.mjs';
import {esc,intro} from '../views.mjs';
import {categories,criteriaLabels,eligible,version} from './model.mjs';
import {formats,evidenceKinds} from './editorial.mjs';
import {practices} from '../../content/paper-practice.mjs';

export const repoPath = repo=>'/radar/repos/'+repo.name.split('/').map(encodeURIComponent).join('/');
const date = value=>value?`<time datetime="${esc(value)}">${esc(value.slice(0,10))}</time>`:'Unavailable';
const change = n=>n===null||n===undefined?'No comparable value':new Intl.NumberFormat('en',{signDisplay:'exceptZero'}).format(n);
const initials = owner=>owner.handle.slice(0,2).toUpperCase();
export const radarAvatars = new Set([9599,25720743]);
export function attribution(owner,{full=false}={}){
  if(!owner) return '';
  const size=full?64:32;
  const image=radarAvatars.has(owner.id)?`<img src="/media/radar/${owner.id}.webp" width="${size}" height="${size}" loading="lazy" decoding="async" alt="GitHub avatar for ${esc(owner.displayName??owner.handle)}">`:'';
  return `<div class="repo-owner ${full?'repo-owner-full':''}"><span class="repo-avatar" style="--avatar-size:${size}px"><span aria-hidden="true">${esc(initials(owner))}</span>${image}
</span>
    <div><span class="micro muted">${esc(owner.role)} · ${esc(owner.accountType)}</span>
    <a href="${esc(owner.url)}">${esc(owner.displayName??owner.handle)}${owner.displayName?' <span class="muted">@'+esc(owner.handle)+'</span>':''}</a>
    ${full?`<span class="muted">Checked ${date(owner.checked)}</span>`:''}</div></div>`;
}
const license = l=>{
  const reported=l.reported??l.id;
  const base=reported?'GitHub-reported license: '+esc(reported):'No license reported by GitHub';
  if(!l.file?.commit)return base+' · verification pending';
  const status=l.status==='Conflicting license metadata'?'Conflicting metadata. Review required.':'License file retrieved';
  return base+' · <a href="'+esc(l.file.url)+'">'+status+'</a> · '+date(l.file.checked)+' · <code>'+esc(l.file.commit.slice(0,12))+'</code>';
};
const articleLink = d=>`<a href="/article/${esc(d.slug)}">${esc(d.body.title)}</a>`;
const github = repo=>`<a href="https://github.com/${esc(repo.name)}" rel="noreferrer">View on GitHub</a>`;
const list = (items,render)=>`<ul class="brief-list">${items.map(render).join('')}</ul>`;
const weekUrl = edition=>'/radar/week/'+edition.week+(edition.revision>1?'?revision='+edition.revision:'');

function selectionEvidence(entry,edition){
  const evidence=entry.evidence;
  const measured=Object.entries(criteriaLabels).filter(([id])=>entry.values[id]!==null);
  const observations={
    movement:entry.delta?`Stars ${change(entry.delta.stars)} · Forks ${change(entry.delta.forks)} · ${date(entry.delta.from)} to ${date(entry.delta.to)}`:null,
    health:entry.releases==null?null:`${esc(entry.releases)} releases recorded · ${date(edition.start)} to ${date(edition.end)}`,
    documentation:evidence?'Documentation and project files sampled. See the commit links below.':null,
  };
  return `<details><summary>Assessment basis · ${measured.length} of 5 criteria observed</summary>
    <dl>${Object.entries(criteriaLabels).map(([id,label])=>`<dt>${label}</dt><dd>${entry.values[id]===null?'Not assessed':observations[id]??'Editorial rubric observation'}</dd>`).join('')}</dl>
    ${evidence?`<p>Commit <code>${esc(evidence.commit.slice(0,12))}</code> · Source sample checked ${date(evidence.at)}. The observation covers selected files only.</p><ul>${[...evidence.code,...evidence.project].map(file=>`<li><a href="${esc(file.url)}">${esc(file.path)}</a></li>`).join('')}</ul>`:'<p>No implementation sample has been recorded for this entry.</p>'}</details>`;
}
function ranking(title, entries,store,{movers=false,unranked=false,edition}={}) {
  const tag=unranked?'ul':'ol';
  return `<section class="research-section"><h2>${title}</h2>${!entries.length?`<p class="muted">${movers?'The required comparison window has not been observed. Weekly movement will appear once suitable snapshots exist.':'No projects meet the evidence requirements for this list yet.'}</p>`:
    `${unranked?'<p>Evidence-based selection in alphabetical order.</p>':''}<${tag} class="repo-ranking">${entries.map(entry=>{
      const current=store.repository(entry.id);
      if(!current) return `<li class="panel"><span class="micro muted">${unranked?'Historical selection':'Rank '+entry.rank}</span><p>This historical entry is currently unavailable.</p></li>`;
      const posts=store.profile(current.name)?.posts??[];
      return `<li class="panel"${movers?' id="ranked-repo-'+entry.id+'"':''}><div class="repo-rank">${unranked?'':`<span aria-label="Rank ${entry.rank}">${String(entry.rank).padStart(2,'0')}</span>`}<span class="micro muted">${esc(categories[entry.category][0])}</span></div>
        <h3><a href="${repoPath(current)}">${esc(entry.name)}</a></h3>${attribution(entry.owner)}${followButton('repo:'+current.id,current.name)}<p>${esc(entry.reason)}</p>${unranked?selectionEvidence(entry,edition):''}
        <p class="muted">${movers?`Stars ${change(entry.delta.stars)} · Forks ${change(entry.delta.forks)} · Rank change ${change(entry.rankChange)}`:''}
        <span>Checked ${date(entry.checked)}</span> · ${license(entry.license)}</p>
        ${entry.attention?'<p class="muted">Unusual attention change. The cause has not been established.</p>':''}
        <p>${github(current)} · <a href="${repoPath(current)}">Evidence and profile</a>${posts.length?' · '+articleLink(posts[0]):''}</p></li>`;
    }).join('')}</${tag}>`}</section>`;
}
function rankings(edition,store) {
  if(!edition) return '<p class="muted">The first verified observation run is pending.</p>';
  return `<section class="panel repo-edition"><h2>${edition.baseline?'Baseline edition':'Weekly edition'} · ${esc(edition.week)}</h2>
    <p>Data through ${date(edition.end)} · ${edition.total} eligible snapshots · Method ${esc(edition.method)} · Revision ${edition.revision}</p>
    ${edition.revisionReason?'<p>'+esc(edition.revisionReason)+'</p>':''}<p>Among repositories tracked by POSTLOGIC. ${edition.baseline?'This first edition has no comparable weekly movement.':''}</p>
    <a class="subtle-link" href="${weekUrl(edition)}">Edition permalink</a> · <a href="/radar/methodology">How projects are evaluated</a></section>
    ${ranking('Weekly movers',edition.movers??[],store,{movers:true})}${ranking('Editor’s picks',edition.picks,store,{unranked:edition.selectionsUnranked,edition})}
    ${ranking('Emerging projects',edition.emerging,store,{unranked:edition.selectionsUnranked,edition})}`;
}
export function radarHome(store,{category='',query='',page=1}={}){
  const found=store.repositories().filter(r=>inScope(r)&&(!category||r.category===category)&&(!query||
    [r.name,r.description,...r.topics].join(' ').toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>a.name.localeCompare(b.name));
  const size=24;
  const pages=Math.max(1,Math.ceil(found.length/size));
  const current=Math.min(pages,Math.max(1,page));
  const selected=found.slice((current-1)*size,current*size);
  const pager=p=>'/radar?'+new URLSearchParams({category,q:query,page:String(p)})+'#tracked';
  return `<div class="inner standard">${intro('POSTLOGIC Repo Radar','What’s worth building on — and why?','Explore public repositories, evidence from pinned source samples and who maintains the original work.')}
  <nav class="pills" aria-label="Repo Radar sections"><a class="pill" href="/radar/today">Your next five minutes</a><a class="pill" href="#tracked">Tracked projects</a><a class="pill" href="/radar/methodology">Methodology</a><a class="pill" href="/radar/feed.xml">RSS</a></nav>
  <p><a class="subtle-link" href="/contribute?kind=repository">Suggest a repository for editorial review</a></p>
  ${rankings(store.latest(),store)}<section class="research-section" id="tracked"><h2>Tracked projects</h2>
  <form class="search-form" method="get" action="/radar#tracked"><label>Search repositories<input type="search" name="q" value="${esc(query)}" maxlength="100"></label>
  <div><label for="repo-category">Category</label><select id="repo-category" name="category"><option value="">All categories</option>${Object.entries(categories).map(([id,[label]])=>`<option value="${id}"${category===id?' selected':''}>${esc(label)}</option>`).join('')}</select></div>
  <button class="action">Search</button></form><p role="status">${found.length} ${found.length===1?'project':'projects'} · Page ${current} of ${pages}</p>
  ${selected.length?list(selected,r=>`<li><a href="${repoPath(r)}">${esc(r.name)}</a><span>${esc(categories[r.category][0])} · ${esc(r.kind)} · ${license(r.license)}</span></li>`):'<p>No projects matched this search.</p>'}
  <nav class="pills" aria-label="Tracked projects pages">${current>1?`<a class="pill" href="${pager(current-1)}">Previous page</a>`:''}${current<pages?`<a class="pill" href="${pager(current+1)}">Next page</a>`:''}</nav></section>
  ${store.editions().length?`<section class="research-section"><h2>Edition archive</h2>${list(store.editions(),e=>`<li><a href="${weekUrl(e)}">${esc(e.week)} · Revision ${e.revision}</a></li>`)}</section>`:''}</div>`;
}
export function radarWeek(edition,store){
  const posts=store.published().filter(a=>a.body.edition===edition.week);
  return `<div class="inner standard"><a href="/radar">Repo Radar</a>${intro('Edition archive',edition.week,'The selection and measurements recorded for this edition.')}<nav aria-label="Edition revisions">${store.editionRevisions(edition.week).map(revision=>`<a class="pill" href="/radar/week/${esc(edition.week)}?revision=${revision}"${revision===edition.revision?' aria-current="page"':''}>Revision ${revision}</a>`).join('')}</nav>${rankings(edition,store)}
    ${posts.length?`<section><h2>Analysis linked to this edition</h2>${list(posts,p=>'<li>'+articleLink(p)+'</li>')}</section>`:''}</div>`;
}
export function radarProfile({repo,history,analysis,posts},store,{publicOnly=false}={}){
  const related=store.repositories().filter(r=>r.id!==repo.id&&r.category===repo.category&&eligible(r))
    .sort((a,b)=>b.topics.filter(t=>repo.topics.includes(t)).length-a.topics.filter(t=>repo.topics.includes(t)).length||a.id-b.id).slice(0,4);
  const editions=(store.editions?.()??[]).map(row=>store.edition(row.week,row.revision)).filter(edition=>edition&&
    [...edition.picks,...(edition.movers??[]),...edition.emerging].some(entry=>entry.id===repo.id));
  const portrait=analysis&&portraits[repo.name];
  const research=inScope(repo)?practices.filter(item=>item.repository?.toLowerCase()===repo.name.toLowerCase()):[];
  return `<div class="inner standard page-narrow repo-profile"><a href="/radar">Repo Radar</a>${intro(inScope(repo)?categories[repo.category][0]:'Outside the current catalogue',repo.name,repo.description)}
    ${repo.classification?.reason?'<p>'+esc(repo.classification.reason)+'</p>':''}
    <p>${github(repo)} · <a href="${publicOnly?'/radar?category='+repo.category+'#tracked':'/topic/'+categories[repo.category][1]}">${publicOnly?'Browse the category':'Explore the related POSTLOGIC topic'}</a></p>
    ${followButton('repo:'+repo.id,repo.name)}<section class="panel research-section"><h2>People behind the project</h2>${attribution(repo.owner,{full:true})}
      <p><a href="https://github.com/${esc(repo.name)}/graphs/contributors">Contributors on GitHub</a></p>
      ${analysis?.maintainers?.length?list(analysis.maintainers,m=>'<li>'+attribution(m)+'</li>'):''}
      <p>Repository license · ${license(repo.license)}</p></section>
    ${research.length?`<section class="research-section"><h2>Paper → Practice</h2><ul>${research.map(item=>`<li><a href="/research#practice-${esc(item.id)}">${esc(item.title)}</a> · <a href="/topic/${esc(item.topic)}">Related topic</a></li>`).join('')}</ul></section>`:''}
    ${portrait?`<section class="research-section"><h2>Why this project is worth a closer look</h2><p>${esc(portrait.use)}</p><p>${esc(portrait.finding)}</p><p>${esc(portrait.limit)}</p>
      <p>Source review only. POSTLOGIC did not run the code for this portrait.</p></section>`:''}
    ${editions.length?`<section class="research-section"><h2>Radar appearances</h2>${list(editions.slice(0,8),edition=>`<li><a href="${weekUrl(edition)}">${esc(edition.week)} · Revision ${edition.revision}</a><span>${edition.picks.some(entry=>entry.id===repo.id)?'Editor’s pick':'Observed list'}</span></li>`)}</section>`:''}
    <section class="research-section"><h2>Observation history</h2>
      <p>Most recent check ${date(repo.checked)} · ${repo.stars.toLocaleString('en')} stars · ${repo.forks.toLocaleString('en')} forks</p>
      ${history.length<2?'<p class="muted">One snapshot or fewer. Change is not yet available.</p>':
        `<div class="repo-table"><table><caption>Daily GitHub observations</caption><thead><tr><th scope="col">Date</th><th scope="col">Stars</th><th scope="col">Forks</th><th scope="col">Name then</th></tr></thead><tbody>${history.map(s=>`<tr><th scope="row">${date(s.at)}</th><td>${s.stars}</td><td>${s.forks}</td><td>${esc(s.name)}</td></tr>`).join('')}</tbody></table></div>`}</section>
    <section class="research-section" id="releases"><h2>Release evidence</h2>${repo.releases===null?'<p>Releases have not been independently recorded for this repository.</p>':repo.releases.length?list(repo.releases,r=>`<li><a href="https://github.com/${esc(repo.name)}/releases/tag/${encodeURIComponent(r.tag)}">${esc(r.name)}</a><span>${date(r.at)}${r.prerelease?' · Prerelease':''}</span></li>`):'<p>No public release was returned when checked.</p>'}</section>
    ${analysis?`<section class="panel research-section"><h2>Technical evidence</h2><p>${esc(analysis.summary)}</p><p>Reviewed version <a href="https://github.com/${esc(analysis.repository)}/tree/${analysis.commit}"><code>${analysis.commit.slice(0,12)}</code></a> · ${date(analysis.verified)}</p>
      <p>The evidence is a bounded static sample. It cannot establish runtime performance or support for uninspected environments.</p>
      ${list(analysis.files,f=>`<li><a href="${esc(f.url)}">${esc(f.path)}</a><span>${esc(evidenceKinds[f.kind]??'LICENSE RECORD')}</span></li>`)}</section>`:''}
    ${posts.length?`<section class="research-section"><h2>POSTLOGIC analysis</h2>${list(posts,p=>'<li>'+articleLink(p)+'</li>')}</section>`:''}
    ${related.length?`<section class="research-section"><h2>Related projects</h2>${list(related,r=>`<li><a href="${repoPath(r)}">${esc(r.name)}</a></li>`)}</section>`:''}</div>`;
}
const portraits={
  'simonw/datasette':{
    use:'Datasette helps data publishers and newsroom developers make a SQLite dataset explorable in a browser and available as structured output.',
    finding:'The inspected JSON tests make it an editorial pick: they pin down how the query and its parameters can accompany a table response. A publisher can use that distinction when deciding what to preserve with a downloaded extract.',
    limit:'The tests describe a response contract at one revision. They do not establish completeness or provenance for a real dataset.',
  },
  'huggingface/tokenizers':{
    use:'Hugging Face Tokenizers turns text into model input. The Python binding is relevant to teams that turn requests of different lengths into a single batch.',
    finding:'The inspected Rust wrapper makes it an editorial pick: it exposes the attention mask separately from the token IDs. A practical integration check compares both at the boundary where the serving code consumes them.',
    limit:'The binding README describes the interface as experimental. This inspection provides no benchmark or compatibility guarantee for other releases.',
  },
};
export function radarMethod(config){
  return `<div class="inner standard page-narrow prose"><a href="/radar">Repo Radar</a>${intro('Evidence and methods','Repo Radar methodology','Method version '+version)}
  <h2>What is included</h2><p>We use the official GitHub REST API, public topic searches and configured selections. Archived work and unapproved forks are excluded from the rankings. Learning resources can appear in the directory. An available repository and a verified reuse license are separate facts.</p><h3>Category criteria</h3><dl>${Object.entries(categoryCriteria).map(([id,[include,exclude,example]])=>`<dt>${esc(categories[id][0])}</dt><dd><p>${esc(include)} Excludes ${esc(exclude.charAt(0).toLowerCase()+exclude.slice(1))} ${esc(example)}</p></dd>`).join('')}</dl><p>A file marked as retrieved is pinned to the observed commit. Our metadata does not establish licensing for every dependency, dataset, model, or asset.</p>
  <h2>What the lists measure</h2><p>Weekly movers requires a fresh observation and a comparison from seven to eight days earlier. Net stars and forks describe attention. The score uses a logarithmic star term and a bounded fork contribution. An attention flag is a request to investigate.</p>
  <p>Editor’s picks require a commit-pinned code sample. Emerging projects require that sample or a comparable movement observation and at most 1,500 stars. Both appear alphabetically because evidence across projects is incomplete. Missing criteria stay visible and are never removed from the denominator to create a higher overall score. Only Weekly movers has an ordered position, based on the same movement signal for every included project.</p>
  <p>Release observations inform maintenance. Documentation coverage comes from files actually inspected. A push timestamp alone does not establish a release, quality or maintenance. Qualitative utility and relevance remain blank when there is no scored, attributed assessment.</p>
  <h2>Authors and evidence</h2><p>Repository owners are credited as repositories’ current GitHub owners. Other roles require explicit evidence. Versioned articles keep the attribution observed during analysis.</p>
  <p>Articles distinguish project claims, code observations, performed tests and editorial interpretation. An independent automated reviewer tests the claims against retrieved sources. The version hash ties the resulting report to the exact content version.</p>
  <p><a href="https://docs.github.com/en/rest/search/search">GitHub Search API documentation</a> · <a href="https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api">GitHub API limits</a></p></div>`;
}

export function projectCredit(a,full=false) {
  const snapshot=a.radar;
  if(!snapshot) return '';
  return `<aside class="panel project-credit" aria-label="Repository attribution">${full?'<h2>People behind the project</h2>':'<h2>Project covered</h2>'}
    <p><a href="https://github.com/${esc(snapshot.repository)}">${esc(snapshot.repository)}</a> · <a href="${repoPath({name:snapshot.repository})}">Repository profile</a> · <a href="/radar/week/${esc(a.edition)}">Radar edition</a></p>
    ${attribution(snapshot.attribution,{full})}<p>${a.generation==='AI-generated'?'AI-generated analysis.':'AI-assisted analysis.'} ${a.checked?'Sources and repository version checked by POSTLOGIC’s automated editorial process on '+date(a.checked)+'.':'Repository evidence collected '+date(snapshot.verified)+'. This draft is awaiting editorial verification.'}
    Commit <a href="https://github.com/${esc(snapshot.repository)}/tree/${snapshot.commit}"><code>${snapshot.commit.slice(0,12)}</code></a>.</p>
    ${full?`<p><a href="${esc(snapshot.contributors)}">Contributors on GitHub</a> · ${license(snapshot.license)}</p>`:''}
    ${snapshot.featured?.length?`<h3>Repositories in this edition</h3>${list(snapshot.featured,r=>`<li><a href="${repoPath(r)}">${esc(r.name)}</a>${full?attribution(r.owner):''}</li>`)}`:''}</aside>`;
}
export function radarAdmin(store,config,hostControls=false){
  const drafts=store.drafts();
  const last=store.published()[0];
  return `<div class="inner standard">${intro('Protected tools','Repo Radar administration','Publishing controls, article versions and recorded checks.')}
    <section class="panel research-section"><h2>Publication</h2><p>Automatic publishing: ${store.auto()?'Enabled':'Disabled'} · ${store.paused()?'Paused':'Running'} · Monday ${String(config.publishHour).padStart(2,'0')}:${String(config.publishMinute).padStart(2,'0')} ${esc(config.timeZone)}</p>
    ${hostControls?'<p>Use the protected host tool to change operational controls.</p>':`<form data-action="/api/radar/admin"><input type="hidden" name="action" value="${store.paused()?'resume':'pause'}"><button class="action" type="submit">${store.paused()?'Resume publication':'Pause now'}</button><p class="feedback" aria-live="polite"></p></form>
    <form data-action="/api/radar/admin"><input type="hidden" name="action" value="${store.assistantPaused()?'resume-assistant':'pause-assistant'}"><button class="action" type="submit">${store.assistantPaused()?'Resume live AI answers':'Pause live AI answers'}</button><p class="feedback" aria-live="polite"></p></form>
    `}
    <p>Last publication: ${last?articleLink(last)+' · '+date(last.published):'None recorded'}</p><p>${Object.entries(config.targets).map(([k,v])=>esc(formats[k])+': '+v).join(' · ')}</p>
    <p>Weekly budget: ${esc(process.env.POSTLOGIC_RADAR_WEEK_BUDGET??'0')} USD · Monthly budget: ${esc(process.env.POSTLOGIC_RADAR_MONTH_BUDGET??'0')} USD</p>
    </section>
    <section class="research-section"><h2>Drafts and exceptions</h2>${drafts.length?list(drafts,d=>`<li><a href="/radar/admin?article=${d.slug}&amp;hash=${d.hash}">${esc(d.body.title)}</a><span>${esc(d.status)} · ${esc(d.protocol?.findings?.slice(0,2).join(' · ')??'Review pending')}</span></li>`):'<p>No restricted articles to review.</p>'}</section>
    <section class="research-section"><h2>Recent worker runs</h2>${list(store.runs(),r=>`<li>${esc(r.job)}<span>${esc(r.status)} · ${date(r.started)}</span></li>`)}</section>
    <section><h2>Model usage</h2>${store.usage().length?list(store.usage(),u=>`<li>${esc(u.operation)} · ${esc(u.model)}<span>${date(u.at)} · ${u.input_tokens??'unknown'} input tokens · ${u.output_tokens??'unknown'} output tokens</span></li>`):'<p>No model usage recorded.</p>'}</section></div>`;
}
export function radarDraft(draft,analysis,{confirmedAt,canConfirm}={}) {
  return `<div class="inner standard page-narrow prose"><a href="/radar/admin">Back to Repo Radar administration</a>
    ${intro('Restricted article preview',draft.body.title,draft.body.teaser)}<p>Status ${esc(draft.status)} · Content hash <code>${esc(draft.hash.slice(0,16))}</code></p>
    ${draft.scheduled&&draft.status==='scheduled'?`<p>Eligible for publication from <time datetime="${esc(draft.scheduled)}">${esc(draft.scheduled.replace('T',' ').slice(0,16))} UTC</time>.</p>`:''}
    ${confirmedAt?`<p>Editorially confirmed on ${date(confirmedAt)}. This confirmation applies to the displayed version.</p>`:canConfirm?`<form data-action="/api/radar/admin" id="editorial-confirmation">
      <input type="hidden" name="action" value="confirm-publication">
      <input type="hidden" name="article" value="${esc(draft.slug)}">
      <input type="hidden" name="hash" value="${esc(draft.hash)}">
      <button class="action" type="submit">Confirm for publication</button>
      <p>The regular publisher gives this version priority once its slot is due.</p><p class="feedback" aria-live="polite"></p>
    </form>`:draft.status==='published'?'':'<p>Confirmation becomes available for the latest version after signed review and scheduling.</p>'}
    ${projectCredit({radar:analysis,edition:draft.body.edition,checked:canConfirm?draft.protocol.at:null,generation:draft.body.promptVersion?.startsWith('repo-writer-')?'AI-generated':'AI-assisted'},true)}
    ${draft.protocol?.retryAt&&draft.status!=='blocked'?`<p>Next eligible review: ${date(draft.protocol.retryAt)}.</p>`:''}
    ${draft.body.sections.map(s=>`<section><span class="micro muted">${esc(evidenceKinds[s.kind])}</span><h2>${esc(s.heading)}</h2>${s.text.split('\n\n').map(p=>'<p>'+esc(p)+'</p>').join('')}
      <p>${s.refs.map(id=>analysis?.files.find(f=>f.id===id)).filter(Boolean).map(f=>`<a href="${esc(f.url)}">${esc(f.path)}</a>`).join(' · ')}</p></section>`).join('')}
    <section><h2>Verification record</h2><pre class="repo-protocol">${esc(JSON.stringify(draft.protocol??{status:'Review pending'},null,2))}</pre></section></div>`;
}
