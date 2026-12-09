import {DatabaseSync,backup} from 'node:sqlite';

export async function snapshotRadar(sourcePath,destinationPath){
  const source=new DatabaseSync(sourcePath,{readOnly:true});
  try{await backup(source,destinationPath);}finally{source.close();}
  const snapshot=new DatabaseSync(destinationPath);
  try{
    snapshot.exec('PRAGMA journal_mode=DELETE');
    if(snapshot.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('Invalid Radar snapshot');
  }finally{snapshot.close();}
}
