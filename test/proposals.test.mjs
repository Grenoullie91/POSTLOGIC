import test from 'node:test';
import assert from 'node:assert/strict';
import {repositoryProposal,validateProposals} from '../scripts/proposals.mjs';

const record={
  url:'https://github.com/example/demo',name:'Synthetic fixture',description:'A test record.',
  topic:'software',benefit:'Shows how to document a case.',owner:'example',attribution:'Example author',
  maintainers:'Example team',license:'MIT',licenseSource:'https://github.com/example/demo/blob/0123456789abcdef0123456789abcdef01234567/LICENSE',
  commit:'0123456789abcdef0123456789abcdef01234567',checked:'2026-12-09',
  evidence:['https://github.com/example/demo'],limitations:'Documentation only',conflicts:'None declared',
};

test('repository suggestions carry a canonical identity and pinned license evidence',()=>{
  assert.equal(repositoryProposal(record),'example/demo');
  assert.throws(()=>repositoryProposal({...record,url:'https://github.com/example/demo?ref=main'}),/repository URL/);
  assert.throws(()=>repositoryProposal({...record,licenseSource:record.licenseSource.replace(record.commit,'main')}),/license evidence/);
  assert.throws(()=>repositoryProposal({...record,checked:'2026-02-31'}),/date/);
  assert.throws(()=>repositoryProposal({...record,evidence:['http://example.test/']}),/evidence/);
  assert.throws(()=>repositoryProposal({...record,command:'test'}),/fields/);
  assert.throws(()=>validateProposals([['example--demo.json',record],['example--demo.json',record]]),/duplicate/);
});
