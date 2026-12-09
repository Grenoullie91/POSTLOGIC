import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {translationQueue,extractArticle,applyArticleTranslation} from '../lib/localization.mjs';

const base={
  slug:'held-out',title:'An example',summary:'Check the evidence.',
  sections:[{heading:'Take a reading',level:'scenario',refs:['example'],paragraphs:['Use https://example.org and `ls`.'] }],
};
const first={id:'article:held-out',lang:'en',visibility:'public',strings:extractArticle(base)};
const at='2026-12-08T19:00:00.000Z';
const answer={'title':'Ein Beispiel','summary':'Prüfen Sie die Evidenz.',
  'section.0.heading':'Einen Messwert aufnehmen','section.0.paragraph.0':'Verwenden Sie https://example.org und `ls`.'};

test('a later source revision supersedes a running job without discarding reviewed text',()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const queue=translationQueue(db);
    const old=queue.enqueue(first,at);
    assert.equal(queue.enqueue(first,at).revision,old.revision);
    const job=queue.claim({at,local:false});
    assert.equal(job.target,'de');
    assert.equal(queue.claim({at,local:false}),null);
    const next=queue.enqueue({...first,strings:{...first.strings,title:'An updated example'}},at);
    assert.notEqual(next.revision,old.revision);
    assert.equal(queue.finish(job,answer,at),false);
    assert.equal(queue.list()[0].status,'waiting');
    const current=queue.claim({at,local:false});
    assert.equal(queue.finish(current,{...answer,'section.0.paragraph.0':'Anderer Link.'},at),false);
    assert.equal(queue.list()[0].status,'failed');
    assert.equal(queue.retry(first.id,at),true);
    assert.equal(queue.finish(queue.claim({at,local:false}),answer,at),true);
    queue.review(first.id,next.revision,{...answer,title:'Ein geprüftes Beispiel'},at);
    const translated=queue.approved(first.id,next.revision);
    assert.equal(translated.title,'Ein geprüftes Beispiel');
    queue.enqueue({...first,strings:{...first.strings,title:'Third revision'}},at);
    assert.equal(queue.approved(first.id,next.revision).title,'Ein geprüftes Beispiel');
    const localized=applyArticleTranslation(base,translated);
    assert.deepEqual(localized.sections[0].refs,['example']);
    assert.equal(localized.sections[0].level,'scenario');
    assert.equal(localized.slug,base.slug);
  }finally{db.close();}
});

test('a worker that may transmit text cannot claim a private manuscript',()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const queue=translationQueue(db);
    queue.enqueue({id:'guest:fixture',lang:'de',visibility:'private',strings:{title:'Privater Test'}},at);
    assert.equal(queue.claim({at,local:false}),null);
    assert.equal(queue.list()[0].target,'en');
    const job=queue.claim({at,local:true});
    assert.equal(job.strings.title,'Privater Test');
    assert.equal(queue.finish(job,{title:'Private test'},at),true);
    assert.equal(queue.list()[0].status,'review');
    assert.equal(queue.approved(job.id,job.revision),null);
  }finally{db.close();}
});

test('the offline reconciliation snapshot includes committed WAL data and is standalone',async()=>{
  const {mkdtempSync,rmSync,existsSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const {snapshotRadar}=await import('../scripts/localization-snapshot.mjs');
  const dir=mkdtempSync(join(tmpdir(),'postlogic-localization-'));
  const original=join(dir,'original.sqlite'), copy=join(dir,'copy.sqlite');
  const writer=new DatabaseSync(original);
  try{
    writer.exec("PRAGMA journal_mode=WAL; CREATE TABLE items(value TEXT); INSERT INTO items VALUES('current')");
    assert.equal(existsSync(original+'-wal'),true);
    await snapshotRadar(original,copy);
    assert.equal(existsSync(copy+'-wal'),false);
    const readonly=new DatabaseSync(copy,{readOnly:true});
    try{
      assert.equal(readonly.prepare('PRAGMA journal_mode').get().journal_mode,'delete');
      assert.equal(readonly.prepare('SELECT value FROM items').get().value,'current');
    }finally{readonly.close();}
  }finally{writer.close();rmSync(dir,{recursive:true,force:true});}
});

test('public translation lookups require the exact verified source and never expose private jobs or proposals',()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const queue=translationQueue(db);
    const original={...first,sourceRevision:'approved-source-v1'};
    const version=queue.enqueue(original,at);
    assert.equal(queue.publishedTranslation(original),null);
    assert.equal(queue.finish(queue.claim({at,local:true}),answer,at),true);
    assert.equal(queue.publishedTranslation(original),null);
    assert.equal(queue.review(original.id,version.revision,answer,at),true);
    assert.equal(queue.publishedTranslation(original),null);
    assert.equal(queue.publish(original,version.revision,queue.detail(original.id).reviewDigest,at),true);
    assert.deepEqual(queue.publishedTranslation(original),answer);
    assert.equal(queue.publishedTranslation({...original,sourceRevision:'source-v2'}),null);
    assert.equal(queue.publishedTranslation({...original,strings:{...original.strings,title:'Changed source'}}),null);
    const privateDocument={...original,visibility:'private'};
    const privateVersion=queue.enqueue(privateDocument,at);
    assert.equal(queue.review(privateDocument.id,privateVersion.revision,answer,at),true);
    assert.equal(queue.publishedTranslation(privateDocument),null);
    assert.deepEqual(queue.publishedTranslation(original),answer);
  }finally{db.close();}
});

test('article translation covers figure explanations, captions and evidence details while retaining identifiers',()=>{
  const rich={
    ...base,
    journalFigure:{layout:'flow',title:'Reading',parts:[{label:'Value',detail:'Report the uncertainty.'}],caption:'Illustration only'},
    localizedEvidence:{index:0,source:'locked-source',claim:'One observation',location:'Table 2',scope:'One sample',
      conditions:'Only in the lab',limits:'Small sample',type:'Study result',checked:'2026-12-08'},
  };
  const manifest=extractArticle(rich);
  assert.equal(manifest['figure.parts.0.detail'],'Report the uncertainty.');
  assert.equal(manifest['evidence.scope'],'One sample');
  assert.equal(manifest['evidence.checked'],undefined);
  const local=applyArticleTranslation(rich,{
    ...manifest,'figure.parts.0.detail':'Die Unsicherheit angeben.', 'evidence.scope':'Eine Stichprobe',
  });
  assert.equal(local.journalFigure.parts[0].detail,'Die Unsicherheit angeben.');
  assert.equal(local.localizedEvidence.scope,'Eine Stichprobe');
  assert.equal(local.localizedEvidence.checked,'2026-12-08');
  assert.deepEqual(local.sections[0].refs,['example']);
});

test('reconciliation preserves editorial wording for unchanged fields in an updated suggestion',()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const queue=translationQueue(db);
    const previous=queue.enqueue(first,at);
    assert.equal(queue.review(first.id,previous.revision,{...answer,summary:'Redaktionell überarbeitete Zusammenfassung.'},at),true);
    const next=queue.enqueue({...first,strings:{...first.strings,title:'Revised title'}},at);
    const work=queue.claim({at,local:true});
    assert.equal(work.revision,next.revision);
    assert.equal(queue.finish(work,{...answer,title:'Überarbeiteter Titel'},at),true);
    const suggestion=queue.detail(first.id);
    assert.equal(suggestion.status,'review');
    assert.equal(suggestion.translation.title,'Überarbeiteter Titel');
    assert.equal(suggestion.translation.summary,'Redaktionell überarbeitete Zusammenfassung.');
    assert.equal(queue.approved(first.id,previous.revision).summary,'Redaktionell überarbeitete Zusammenfassung.');
  }finally{db.close();}
});
