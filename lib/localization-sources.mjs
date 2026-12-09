import {journalLibrary,journalCandidates,journalVectorRevisions,digest} from './journal/approval.mjs';
import {radarSites,toArticle} from './radar/articles.mjs';
import {articleAnalysis} from './radar/analysis.mjs';
import {inScope} from './radar/classification.mjs';
import {extractArticle} from './localization.mjs';
import {figures,defaultFigure} from '../content/figures.mjs';
import {evidenceFor} from './evidence-lens.mjs';
import {vectorCover,vectorCaption} from '../content/journal-vector-art.mjs';
import {beats,topics,edges,radar as briefs} from '../content/catalog.mjs';
import {dossiers,learningPaths,labNotes,newSignals,toolProfiles,opportunities} from '../content/research.mjs';
import {labRun} from '../content/lab-run.mjs';
import {guides,evidenceClaims,connections,forecasts} from '../content/learning.mjs';
import {comparison} from '../content/comparison.mjs';
import {claimsToWatch} from '../content/claims-to-watch.mjs';

const proseFields=new Set(['title','summary','intro','description','scope','text','passage','note','caveat','why','tension',
  'question','practical','prerequisite','problem','audience','gap','approach','requirements','risk','validation','method',
  'result','limits','limitation','definition','caption','reason','guidance','takeaway','statusNote','explanation','label']);
function extractFields(value,strings={},path='document'){
  if(!value||typeof value!=='object')return strings;
  for(const [key,item] of Object.entries(value)){
    const id=path+'.'+key;
    if(typeof item==='string'&&proseFields.has(key)&&item.trim())strings[id]=item;
    else if(item&&typeof item==='object')extractFields(item,strings,id);
  }
  return strings;
}
function docs(prefix,entries){
  return Object.entries(entries).flatMap(([key,value])=>{
    if(!value)return [];
    const strings=extractFields(value);
    if(value.terms)value.terms.forEach(([term,meaning],i)=>{
      strings['term.'+i+'.label']=term;strings['term.'+i+'.definition']=meaning;
    });
    if(value.steps)value.steps.forEach(([,explanation],i)=>{strings['step.'+i]=explanation;});
    return Object.keys(strings).length?[{id:prefix+':'+(value.slug??key),strings}]:[];
  });
}
export function articleWithAnnotations(article){
  const cover=vectorCover(article);
  return {...article,journalFigure:article.journalFigure??figures[article.slug]??defaultFigure,
    localizedEvidence:evidenceFor(article),
    ...(cover?{artwork:{...article.artwork,alt:cover.alt,caption:cover.caption??vectorCaption}}:{}),
  };
}
export function articleDocument(article,visibility,sourceRevision=article.hash??digest(article)){
  return {id:'article:'+article.slug,visibility,lang:'en',sourceRevision,
    strings:extractArticle(articleWithAnnotations(article))};
}

export function bilingualDocument(article){
  if(!article?.hash||!/^[a-f0-9]{64}$/.test(article.hash))return null;
  const doc=articleDocument({...article,journalVersions:[]},'private');
  if(article.correction?.summary)doc.strings['correction.summary']=article.correction.summary;
  return {...doc,id:'pair:'+article.slug+':'+article.hash};
}

export function editorialSources(radar,journalDir,keys){
  const publicArticles=new Map([...journalLibrary(journalDir,keys).filter(a=>!a.status||a.status==='published'),
    ...radarSites(radar)].map(a=>[a.slug,a]));
  const candidates=journalCandidates();
  const staged=[...candidates,...journalVectorRevisions(journalDir,keys,{candidates})]
    .map(bundle=>({...bundle.article,hash:digest(bundle)}));
  for(const draft of radar.drafts()){
    if(!['drafted','checking','passed','scheduled'].includes(draft.status))continue;
    const analysis=articleAnalysis(radar,draft);
    if(analysis)staged.push(toArticle(draft,analysis));
  }
  const sources=[
    ...[...publicArticles.values()].map(article=>articleDocument(article,'public')),
    ...staged.filter(article=>publicArticles.get(article.slug)?.hash!==article.hash)
      .map(bilingualDocument),
    ...radar.repositories().filter(inScope).filter(r=>r.description?.trim()).map(r=>({id:'repository:'+r.id,strings:{description:r.description}})),
    ...radar.editions().flatMap(({week,revision})=>docs('radar-week:'+week,[radar.edition(week,revision)])),
    ...docs('topic',topics),...docs('connection',edges),...docs('brief',briefs),...docs('research-signal',newSignals),
    ...docs('dossier',dossiers),...docs('path',learningPaths),...docs('tool',toolProfiles),
    ...docs('opportunity',opportunities),...docs('lab',labNotes),...docs('lab-method',[labRun]),...docs('guide',guides),
    ...docs('evidence',evidenceClaims),...docs('forecast',forecasts),...docs('connection-feature',connections),
    ...docs('claim',claimsToWatch),...docs('compare',[comparison]),
    ...Object.entries(beats).map(([id,[label]])=>({id:'beat:'+id,strings:{label}})),
  ];
  return sources.map(record=>({lang:'en',visibility:'public',...record}));
}
