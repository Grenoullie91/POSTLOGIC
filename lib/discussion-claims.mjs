import {sectionVersion} from './evidence-lens.mjs';

export const challengeTypes={
  source:'Add a source',reproduction:'Report a reproduction',interpretation:'Challenge an interpretation',correction:'Suggest a correction'
};

export function discussionAnchor(article,value){
  if(!article||article.status&&article.status!=='published'||typeof value!=='string')return null;
  const match=value.match(/^([1-9][0-9]{0,2}):([a-f0-9]{64})$/);
  if(!match)return null;
  const section=article.sections[Number(match[1])-1];
  if(!section||sectionVersion(section)!==match[2])return null;
  return {section:Number(match[1]),version:match[2]};
}
