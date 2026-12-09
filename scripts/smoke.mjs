import assert from 'node:assert/strict';
import {start} from '../server.mjs';

const app=await start({port:0,production:true,dbPath:':memory:'});
try{
  const routes=['/','/de/','/journal','/article/memory-wall','/de/article/memory-wall','/research','/de/research','/de/learn','/de/try','/de/connection','/connection','/radar','/today','/learn','/signal-check','/contribute','/de/contribute','/assistant','/rss.xml','/legal','/privacy','/topic/memory'];
  for(const path of routes){
    const res=await fetch(app.url+path);
    const body=await res.text();
    assert.equal(res.status,200,path);
    assert.ok(body.length>100,path);
    assert.doesNotMatch(body,/TypeError|>undefined</,path);
  }
  for(const path of ['/moderation','/moderation/contributions']){
    const res=await fetch(app.url+path);
    assert.ok([401,403,503].includes(res.status),path);
  }
  console.log('Local application and moderation boundary verified without provider credentials.');
}finally{
  await app.close();
}
