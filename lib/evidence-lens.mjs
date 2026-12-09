import {createHash} from 'node:crypto';
import entries from '../content/evidence-lens.json' with {type:'json'};
import {sources} from '../content/catalog.mjs';

export const sectionVersion=section=>createHash('sha256').update(JSON.stringify(section)).digest('hex');
export const sectionSources=(article,section,index)=>[...new Set([...section.refs,...(article.supplementalSources?.[index]??[])])];

export function evidenceFor(article){
  const entry=entries[article.slug];
  if(!entry||article.status&&article.status!=='published')return null;
  const section=article.sections[entry.index];
  if(!section||sectionVersion(section)!==entry.sectionHash||!section.refs.includes(entry.source))return null;
  return {...entry,reference:sources[entry.source]};
}
