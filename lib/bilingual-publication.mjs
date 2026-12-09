import {join} from 'node:path';
import {digest,putJournalFile,readJournalFile} from './journal/approval.mjs';
import {bilingualDocument} from './localization-sources.mjs';
import {validTranslation} from './localization.mjs';

const pairId=/^pair:[a-z0-9]+(?:-[a-z0-9]+)*:[a-f0-9]{64}$/;
export {bilingualDocument};
function pairPath(dir,id){
  return join(dir,digest(id)+'.json');
}
function readPair(dir,id){
  if(!dir||!pairId.test(id))return null;
  try{return readJournalFile(pairPath(dir,id));}
  catch(error){
    if(error instanceof SyntaxError)return null;
    throw error;
  }
}
export function revokeBilingual(dir,id){
  if(!dir||!pairId.test(id))return false;
  const record=readPair(dir,id);
  if(!record?.content)return false;
  return putJournalFile(dir,digest(id)+'.json',{id,revoked:true});
}
export function prepareBilingual(dir,doc,translation){
  if(!dir||doc.visibility!=='private'||!pairId.test(doc.id)||!validTranslation(doc.strings,translation))return false;
  const record={id:doc.id,source:digest(doc.strings),content:digest(translation),translation};
  if(putJournalFile(dir,digest(doc.id)+'.json',record,{exclusive:true}))return true;
  return digest(readPair(dir,doc.id))===digest(record);
}
export function readBilingual(dir,article){
  if(!dir)return null;
  const doc=bilingualDocument(article);
  if(!doc)return null;
  const record=readPair(dir,doc.id);
  if(record?.id!==doc.id||record.source!==digest(doc.strings)||
    !validTranslation(doc.strings,record.translation)||record.content!==digest(record.translation))return null;
  return record;
}
