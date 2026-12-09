import {DatabaseSync,backup} from 'node:sqlite';
import {chmodSync,renameSync,unlinkSync,existsSync} from 'node:fs';
import {randomUUID} from 'node:crypto';

export async function copySnapshot(source,target,{validate}={}){
  const temp=target+'.'+randomUUID()+'.next';
  try{
    const original=new DatabaseSync(source,{readOnly:true});
    try{await backup(original,temp);}finally{original.close();}
    const snapshot=new DatabaseSync(temp);
    try{
      snapshot.exec('PRAGMA journal_mode=DELETE');
      if(snapshot.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('Invalid public snapshot');
    }finally{snapshot.close();}
    validate?.(temp);
    chmodSync(temp,0o444);
    renameSync(temp,target);
  }finally{if(existsSync(temp))unlinkSync(temp);}
}
