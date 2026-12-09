import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Secret,TOTP} from 'otpauth';
import {start} from '../server.mjs';

test('optional operator second factor protects HTML and APIs, prevents reuse and supports logout',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'postlogic-admin-'));
  const password='local-admin-fixture-password';
  const secret=new Secret({size:20});
  const app=await start({port:0,production:true,dbPath:join(dir,'fixture.sqlite'),moderationPassword:password,adminFactorSecret:secret.base32});
  const auth='Basic '+Buffer.from('moderator:'+password).toString('base64');
  const code=new TOTP({algorithm:'SHA1',digits:6,period:30,secret}).generate();
  const request=(path,options={})=>fetch(app.url+path,{redirect:'manual',...options});
  const form=(body,headers={})=>request('/moderation/factor',{method:'POST',body:new URLSearchParams(body),headers:{authorization:auth,origin:app.url,...headers}});
  try{
    assert.equal((await request('/radar/admin')).status,401);
    assert.equal((await request('/moderation/contributions')).status,401);
    const contributionGate=await request('/moderation/contributions',{headers:{authorization:auth}});
    assert.equal(contributionGate.status,303);
    assert.equal(contributionGate.headers.get('cache-control'),'private, no-store');
    assert.equal((await request('/radar/admin',{headers:{authorization:auth}})).status,303);
    assert.match(await (await request('/moderation/factor',{headers:{authorization:auth}})).text(),/Authenticator code/);
    const action=await request('/api/notices/admin',{method:'POST',body:'{}',headers:{authorization:auth,origin:app.url,'content-type':'application/json'}});
    assert.equal(action.status,403);
    assert.equal((await form({code},{origin:'https://origin.invalid'})).status,403);
    const verified=await form({code});
    assert.equal(verified.status,303);
    const cookie=verified.headers.get('set-cookie');
    assert.match(cookie,/Max-Age=1800; Secure; HttpOnly; SameSite=Strict/);
    const session=cookie.split(';')[0];
    assert.equal((await request('/radar/admin',{headers:{authorization:auth,cookie:session}})).status,200);
    assert.equal((await request('/moderation/contributions',{headers:{authorization:auth,cookie:session}})).status,200);
    assert.equal((await request('/radar/admin',{headers:{cookie:session}})).status,401);
    assert.equal((await form({code})).status,403);
    const logout=await form({action:'logout'},{cookie:session});
    assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
    assert.equal((await request('/radar/admin',{headers:{authorization:auth,cookie:session}})).status,303);
  }finally{await app.close();await rm(dir,{recursive:true,force:true});}
});

test('only a fresh signature records monitoring health and repeated signals are idempotent',async()=>{
  const {generateKeyPairSync,sign}=await import('node:crypto');
  const {DatabaseSync}=await import('node:sqlite');
  const dir=await mkdtemp(join(tmpdir(),'postlogic-heartbeat-'));
  const file=join(dir,'fixture.sqlite');
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const app=await start({port:0,production:true,dbPath:file,heartbeatKey:publicKey});
  const now=Math.floor(Date.now()/1000);
  const proof=stamp=>sign(null,Buffer.from('postlogic-external-monitor:v1:'+stamp),privateKey).toString('base64url');
  const send=(stamp,signature)=>fetch(app.url+'/api/operations/heartbeat',{method:'POST',
    headers:{'content-type':'application/json'},body:JSON.stringify({stamp,proof:signature})});
  try{
    assert.equal((await send(now-180,proof(now-180))).status,403);
    assert.equal((await send(now,proof(now+1))).status,403);
    assert.equal((await send(now,proof(now))).status,204);
    assert.equal((await send(now,proof(now))).status,204);
    const db=new DatabaseSync(file,{readOnly:true});
    try{
      assert.deepEqual({...db.prepare("SELECT count(*) AS n,max(period) AS stamp FROM quota WHERE bucket='external-monitor-heartbeat'").get()},{n:1,stamp:now});
    }finally{db.close();}
  }finally{await app.close();await rm(dir,{recursive:true,force:true});}
});
