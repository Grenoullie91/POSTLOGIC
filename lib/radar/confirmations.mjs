import {lstatSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';

export function publicationConfirmation(directory,hash){
  if(!directory||typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash))return null;
  try{
    const marker=lstatSync(join(directory,hash));
    return marker.isDirectory()?marker.mtime.toISOString():null;
  }catch(error){
    if(error.code==='ENOENT')return null;
    throw error;
  }
}

export function confirmPublication(directory,hash){
  mkdirSync(directory,{recursive:true,mode:0o700});
  try{mkdirSync(join(directory,hash),{mode:0o700});}
  catch(error){if(error.code!=='EEXIST')throw error;}
  return publicationConfirmation(directory,hash);
}
