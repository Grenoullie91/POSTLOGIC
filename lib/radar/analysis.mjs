import {categories} from './model.mjs';
const date=value=>value.slice(0,10);

export function articleAnalysis(store,draft){
  const original=store.analysis(draft.repository,draft.commit_sha);
  if(!original||draft.body.format!=='weekly') return original;
  const edition=store.edition(draft.body.edition,draft.body.editionRevision);
  if(!edition||edition.baseline||!edition.movers.length) return null;
  const ranking=edition.movers.map((r,index)=>{
    const segment='https://postlogic.online/radar/week/'+edition.week+'?revision='+edition.revision+'#ranked-repo-'+r.id;
    return {id:'R'+(index+1),path:edition.week+' · '+r.name,kind:'snapshot',url:segment,
      text:[r.name+' ranked '+r.rank+' among repositories tracked by POSTLOGIC.',
        'Category: '+categories[r.category][0]+'.',
        'Net stars: '+r.delta.stars+'. Net forks: '+r.delta.forks+'.',
        'Observed from '+date(r.delta.from)+' to '+date(r.delta.to)+'.',
        'GitHub repository owner: '+r.owner.handle+'.'].join(' ')};
  });
  const featured=edition.movers.map(r=>({name:r.name,owner:r.owner,license:r.license}));
  return {...original,files:[...original.files,...ranking],featured};
}
