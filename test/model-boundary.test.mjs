import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openRadar} from '../lib/radar/store.mjs';
import {modelBoundary} from '../lib/radar/model-boundary.mjs';

test('the model gateway holds an atomic budget across clients and finalizes each charge once',()=>{
  const dir=mkdtempSync(join(tmpdir(),'postlogic-model-'));
  const path=join(dir,'operations.sqlite');
  const writer=openRadar(path);
  const peer=openRadar(path);
  const reader=openRadar(':memory:',{controlPath:path,controlReadOnly:true});
  const env={OPENAI_API_KEY:'synthetic',POSTLOGIC_OPENAI_MODEL:'fixture',POSTLOGIC_RADAR_WEEK_BUDGET:'0.034',
    POSTLOGIC_RADAR_MONTH_BUDGET:'1',POSTLOGIC_RADAR_ARTICLE_BUDGET:'1',
    POSTLOGIC_ASK_MONTH_BUDGET:'10',POSTLOGIC_ASK_DAY_BUDGET:'0.034',POSTLOGIC_API_MONTH_BUDGET:'30',
    POSTLOGIC_RADAR_INPUT_USD_PER_MILLION:'1',POSTLOGIC_RADAR_OUTPUT_USD_PER_MILLION:'1'};
  const a=modelBoundary('web',writer,env),b=modelBoundary('web',peer,env);
  const input=JSON.stringify({model:'fixture',input:'Example',instructions:'Fixture',max_output_tokens:500,store:true,tools:[{}]});
  try {
    assert.equal(a.begin(input,{authorization:'caller'}).status,403);
    const reserved=a.begin(input,{});
    assert.equal(reserved.body.store,false);
    assert.equal('tools' in reserved.body,false);
    const other=b.begin(input,{});
    assert.ok(other.id);
    assert.equal(a.begin(input,{}).status,429);
    assert.throws(()=>reader.pause(false),/readonly/);
    assert.throws(()=>reader.record(reserved.id,0,0,0),/readonly/);
    a.finish(reserved,'unavailable');
    assert.equal(writer.usage().find(r=>r.id===Number(reserved.id)).actual,null);
    a.finish(reserved,'{"usage":{"input_tokens":42,"output_tokens":8}}');
    a.finish(reserved,'{"usage":{"input_tokens":0,"output_tokens":0}}');
    assert.equal(writer.usage().find(r=>r.id===Number(reserved.id)).actual,50);
    writer.pauseAssistant(true);
    assert.equal(b.begin(input,{}).status,503);
    assert.ok(b.begin(input,{}).status===503);
  }finally{reader.close();peer.close();writer.close();rmSync(dir,{recursive:true});}
});

test('separate monthly spending pools count unresolved historical charges and share an aggregate ceiling',()=>{
  const store=openRadar(':memory:');
  const at='2026-12-31T23:59:59.999Z';
  const env={OPENAI_API_KEY:'synthetic',POSTLOGIC_OPENAI_MODEL:'fixture',POSTLOGIC_RADAR_WEEK_BUDGET:'20',
    POSTLOGIC_RADAR_MONTH_BUDGET:'20',POSTLOGIC_RADAR_ARTICLE_BUDGET:'1',
    POSTLOGIC_ASK_MONTH_BUDGET:'10',POSTLOGIC_ASK_DAY_BUDGET:'10',POSTLOGIC_API_MONTH_BUDGET:'30',
    POSTLOGIC_RADAR_INPUT_USD_PER_MILLION:'1',POSTLOGIC_RADAR_OUTPUT_USD_PER_MILLION:'1'};
  const payload=max_output_tokens=>JSON.stringify({model:'fixture',input:'Example',instructions:'Return JSON.',max_output_tokens});
  const old={at,weekStart:'2026-12-28',monthStart:'2026-12-01',weekLimit:30e6,monthLimit:30e6,articleLimit:30e6,model:'fixture'};
  try{
    const historical=store.reserve({...old,article:'4',operation:'verify',cost:19950000});
    const ai=modelBoundary('ai',store,env,()=>at);
    const web=modelBoundary('web',store,env,()=>at);
    const headers={'x-postlogic-operation':'verify','x-postlogic-project':'8'};
    assert.ok(ai.begin(payload(3600),headers).id);
    assert.ok(web.begin(payload(500),{}).id);
    assert.ok(store.reserve({...old,at:'2026-12-30T12:00:00.000Z',article:'assistant',operation:'assistant',cost:9970000}));
    assert.deepEqual(web.begin(payload(500),{}),{status:429,blocked:'monthly'});
    assert.ok(ai.begin(payload(3600),headers).id);
    assert.equal(store.usage().find(r=>r.id===Number(historical)).actual,null);
    const jan=modelBoundary('web',store,env,()=> '2027-01-01T00:00:00.000Z');
    assert.ok(jan.begin(payload(500),{}).id);
    assert.throws(()=>modelBoundary('ai',store,{...env,POSTLOGIC_ASK_MONTH_BUDGET:'11'}),/monthly/i);
  }finally{store.close();}
});

test('editorial requests use standard service and valid JSON mode and settle discounted tokens',()=>{
  const store=openRadar(':memory:');
  const env={OPENAI_API_KEY:'synthetic',POSTLOGIC_OPENAI_MODEL:'fixture',POSTLOGIC_RADAR_WEEK_BUDGET:'20',
    POSTLOGIC_RADAR_MONTH_BUDGET:'20',POSTLOGIC_RADAR_ARTICLE_BUDGET:'1',
    POSTLOGIC_ASK_MONTH_BUDGET:'10',POSTLOGIC_API_MONTH_BUDGET:'30',
    POSTLOGIC_RADAR_INPUT_USD_PER_MILLION:'0.75',POSTLOGIC_RADAR_OUTPUT_USD_PER_MILLION:'4.5',
    POSTLOGIC_API_CACHED_INPUT_USD_PER_MILLION:'0.075'};
  const payload=instructions=>JSON.stringify({model:'fixture',input:'Example',instructions,max_output_tokens:3600,service_tier:'priority'});
  const headers={'x-postlogic-operation':'verify','x-postlogic-project':'8'};
  try{
    const gateway=modelBoundary('ai',store,env);
    assert.equal(gateway.begin(payload('Return an object.'),headers).status,422);
    const reservation=gateway.begin(payload('Return a JSON object.'),headers);
    assert.equal(reservation.body.service_tier,'default');
    assert.equal(reservation.body.text.format.type,'json_object');
    assert.match(reservation.body.input,/^JSON source packet:\nExample$/);
    gateway.finish(reservation,JSON.stringify({usage:{input_tokens:1000,input_tokens_details:{cached_tokens:400},output_tokens:50}}));
    assert.equal(store.usage()[0].actual,705);
  }finally{store.close();}
});
