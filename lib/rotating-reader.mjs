import {statSync} from 'node:fs';

// The publisher replaces the whole file. Existing readers finish on their old inode.
export function rotatingReader(path,open){
  let current,identity;
  function reader(){
    const file=statSync(path,{bigint:true});
    const next=`${file.dev}:${file.ino}`;
    if(identity!==next){
      const replacement=open(path);
      current?.close();
      current=replacement;
      identity=next;
    }
    return current;
  }
  reader();
  return new Proxy({close:()=>current?.close()},{get(target,key){
    if(key==='close')return target.close;
    return (...args)=>reader()[key](...args);
  }});
}
