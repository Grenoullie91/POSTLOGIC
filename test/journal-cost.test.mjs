import test from 'node:test';
import assert from 'node:assert/strict';
import {journalCostMilestone} from '../lib/journal/cost.mjs';

test('the first ten live Journal articles retain their publication order and separate settled costs from reservations',()=>{
  const receipts=Array.from({length:11},(_,i)=>({at:new Date(Date.UTC(2026,11,i+1)).toISOString(),
    bundle:{article:{slug:'article-'+i,title:'Article '+i}}}));
  const charges=(_project,at)=>({confirmed:1000,pending:at===receipts[0].at?500:0,requests:1});
  assert.deepEqual(journalCostMilestone(receipts.slice(0,9),charges),{completed:9,target:10,report:null});
  const correction={...receipts[1],bundle:{article:{slug:'old-article',correction:{summary:'Revision'}}}};
  const cost=journalCostMilestone([...receipts,correction],charges);
  assert.equal(cost.completed,11);
  assert.deepEqual(cost.report.articles.map(a=>a.slug),receipts.slice(0,10).map(r=>r.bundle.article.slug));
  assert.equal(cost.report.confirmedMicroUsd,10000);
  assert.equal(cost.report.unresolvedMicroUsd,500);
  assert.equal(cost.report.confirmedMeanMicroUsd,1000);
});
