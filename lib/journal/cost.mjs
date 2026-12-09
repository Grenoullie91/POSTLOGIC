import {digest} from './approval.mjs';

export const journalProject=slug=>String(810000000000+Number.parseInt(digest(slug).slice(0,8),16));

export function journalCostMilestone(receipts,charges){
  const first=new Map();
  for(const entry of receipts){
    const {slug,correction}=entry.bundle.article;
    if(!correction&&!first.has(slug))first.set(slug,entry);
  }
  const target=10,completed=first.size;
  if(completed<target)return {completed,target,report:null};
  const articles=[...first.values()].slice(0,target).map(({bundle,at})=>{
    const {slug,title}=bundle.article;
    const cost=charges(journalProject(slug),at);
    return {slug,title,publishedAt:at,url:'https://postlogic.online/article/'+slug,
      confirmedMicroUsd:cost.confirmed,unresolvedMicroUsd:cost.pending,requests:cost.requests};
  });
  const confirmedMicroUsd=articles.reduce((sum,a)=>sum+a.confirmedMicroUsd,0);
  const unresolvedMicroUsd=articles.reduce((sum,a)=>sum+a.unresolvedMicroUsd,0);
  return {completed,target,report:{tenthPublishedAt:articles.at(-1).publishedAt,confirmedMicroUsd,unresolvedMicroUsd,
    confirmedMeanMicroUsd:confirmedMicroUsd/target,articles}};
}
