import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {start} from '../server.mjs';

const password='private-test-editor-password';
const auth='Basic '+Buffer.from('moderator:'+password).toString('base64');

test('contributions survive restart, are private and separate acceptance from publication',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'postlogic-contributions-'));
  const opts={port:0,production:true,dbPath:join(dir,'postlogic.sqlite'),moderationPassword:password};
  let app=await start(opts);
  const get=(path,headers={})=>fetch(app.url+path,{headers,redirect:'manual'});
  const post=(path,input,headers={})=>fetch(app.url+path,{redirect:'manual',method:'POST',
    headers:{Origin:app.url,...headers},body:new URLSearchParams(input)});
  try{
    const refs=[];
    for(const [kind,path] of [['article','/contribute'],['experiment','/de/contribute'],['repository','/contribute'],['campus','/de/contribute']]){
      const html=await (await get(path+'?kind='+kind)).text();
      assert.match(html,path.startsWith('/de')?/<html lang="de"/:/Submit for editorial review/);
      const token=html.match(/name="token" value="([^"]+)"/)?.[1];
      assert.ok(token);
      const input={token,kind,title:'FROSTED_CAMPUS_PRIVATE_'+kind,description:'A campus pitch with a question to examine.',contact:'Test <name>',email:"editor+qa?&'@example.invalid",language:'de',
        ...(kind==='repository'?{repository:'https://github.com/simonw/datasette',relationship:'reader'}:{})};
      const missing=await post(path,{...input,email:'bad address'});
      assert.equal(missing.status,422);
      assert.match(await missing.text(),new RegExp(input.title));
      assert.equal((await post(path,input,{Origin:'https://elsewhere.invalid'})).status,403);
      const [a,b]=await Promise.all([post(path,input),post(path,input)]);
      assert.ok([a.status,b.status].every(x=>x===200||x===201));
      const ref=(await a.text()).match(/PL-[A-F0-9]{20}/)?.[0];
      assert.ok(ref);
      assert.match(await b.text(),new RegExp(ref));
      refs.push(ref);
    }
    await app.close();
    app=await start(opts);
    const path='/moderation/contributions';
    assert.equal((await get(path)).status,401);
    assert.equal((await get(path,{Authorization:auth.slice(0,-2)+'xx'})).status,401);
    const queue=await get(path+'?kind=campus&status=received',{Authorization:auth});
    assert.equal(queue.status,200);
    assert.equal(queue.headers.get('cache-control'),'private, no-store');
    assert.match(await queue.text(),new RegExp(refs[3]));
    const detail=path+'/'+refs[3];
    assert.equal((await get(detail)).status,401);
    assert.equal((await post(detail,{status:'accepted'})).status,401);
    assert.equal((await post(detail,{status:'accepted',note:'Keep original material privately.'},{Authorization:auth})).status,303);
    const page=await (await get(detail,{Authorization:auth})).text();
    assert.match(page,/Accepted/);
    assert.match(page,/editor\+qa\?&amp;&#39;@example\.invalid/);
    assert.match(page,/Test &lt;name&gt;/);
    assert.match(page,/mailto:editor%2Bqa%3F%26%27@example\.invalid\?subject=/);
    for(const route of ['/journal?q=FROSTED_CAMPUS_PRIVATE','/rss.xml','/sitemap.xml','/','/radar','/contribute/'+refs[3]]){
      const res=await get(route);
      assert.doesNotMatch(await res.text(),/FROSTED_CAMPUS_PRIVATE_campus|editor(?:@|\+qa)/);
    }
    assert.equal((await post(detail,{action:'archive'},{Authorization:auth})).status,303);
    assert.doesNotMatch(await (await get(path,{Authorization:auth})).text(),new RegExp(refs[3]));
  }finally{await app.close();await rm(dir,{recursive:true,force:true});}
});
