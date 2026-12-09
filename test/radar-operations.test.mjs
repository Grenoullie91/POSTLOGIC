import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import {mkdtemp,stat,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openRadar} from '../lib/radar/store.mjs';

const instant='2026-12-07T08:00:00.000Z';
const storeModule=new URL('../lib/radar/store.mjs',import.meta.url).href;
const child=(command,args)=>new Promise((resolve,reject)=>{
  const p=spawn(command,args,{stdio:['ignore','pipe','pipe']});
  let error='';
  p.stderr.on('data',data=>{error+=data;});
  p.stdout.resume();
  p.on('error',reject);
  p.on('exit',code=>code===0?resolve():reject(new Error(error)));
});

test('isolated monitor and quota writers share WAL across restarts without changing ownership',async()=>{
 const work=await mkdtemp(join(tmpdir(),'postlogic-ops-test-'));
 const path=join(work,'operations.sqlite');
 const now=new Date().toISOString();
 const initialize=openRadar(path);initialize.close();
 const monitor=`import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
for(let i=0;i<25;i++){
 const db=new DatabaseSync(process.argv[1],{readOnly:true});
 try{
   const total=db.prepare('SELECT coalesce(sum(coalesce(actual,reserved)),0) AS total FROM radar_usage').get().total;
   assert.ok(total>=0);
 }finally{db.close();}
 await new Promise(resolve=>setTimeout(resolve,7));
}`;
 const writer=`import assert from 'node:assert/strict';
import {openRadar} from ${JSON.stringify(storeModule)};
const at=process.argv[2];
const db=openRadar(process.argv[1]);
for(let i=0;i<20;i++){
 const id=db.reserve({at,weekStart:at,monthStart:at,weekLimit:10000,monthLimit:10000,article:'fixture',articleLimit:10000,model:'fixture',operation:'verify',cost:5});
 assert.ok(id);db.record(id,3,1,1);
 await new Promise(resolve=>setTimeout(resolve,7));
}
db.close();`;
 try{
   for(let round=0;round<2;round++){
     const anchor=new DatabaseSync(path);
     try{
       anchor.exec('PRAGMA journal_mode=WAL');
       anchor.prepare('SELECT count(*) FROM radar_usage').get();
       await Promise.all([
         child(process.execPath,['--input-type=module','-e',monitor,path]),
         child(process.execPath,['--input-type=module','-e',writer,path,now]),
       ]);
       for(const file of [path,path+'-wal',path+'-shm']){
         assert.equal((await stat(file)).uid,process.getuid());
         assert.equal((await stat(file)).gid,process.getgid());
       }
     }finally{anchor.close();}
   }
   const db=new DatabaseSync(path);
   try{
     assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
     assert.equal(db.prepare('SELECT sum(actual) AS charged FROM radar_usage').get().charged,120);
     db.exec('BEGIN IMMEDIATE');
     const contender=new DatabaseSync(path);
     try{
       contender.exec('PRAGMA busy_timeout=100');
       const start=Date.now();
       assert.throws(()=>contender.exec('BEGIN IMMEDIATE'),/locked/);
       assert.ok(Date.now()-start>=80);
       db.exec('ROLLBACK');
       contender.exec('BEGIN IMMEDIATE; ROLLBACK');
     }finally{contender.close();}
   }finally{db.close();}
 }finally{await rm(work,{recursive:true,force:true});}
});

test('interrupted worker job can resume after the stale-lock threshold',async()=>{
 const work=await mkdtemp(join(tmpdir(),'postlogic-crash-test-'));
 const path=join(work,'radar.sqlite');
 const store=openRadar(path);
 try{
   const first=store.beginJob('check',{at:instant});
   assert.ok(first);
   assert.equal(store.beginJob('publish',{}),0);
   const child=new DatabaseSync(path);
   try{child.prepare('UPDATE radar_run SET started=? WHERE id=?').run('2020-01-01T00:00:00.000Z',first);}finally{child.close();}
   assert.ok(store.beginJob('publish',{}));
   assert.equal(store.runs().find(row=>row.id===first).status,'abandoned');
 }finally{store.close();await rm(work,{recursive:true,force:true});}
});
