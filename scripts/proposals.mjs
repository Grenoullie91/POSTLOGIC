import {readFile,readdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const textFields=['name','description','topic','benefit','owner','attribution','maintainers','license','licenseSource','limitations','conflicts'];
const fields=new Set([...textFields,'url','commit','checked','evidence']);
const repoPattern=/^https:\/\/github\.com\/([a-z0-9](?:[a-z0-9-]{0,38}))\/([a-z0-9_.-]{1,100})$/i;

/** @param {unknown} value */
function https(value){
  if(typeof value!=='string'||value.length>500) return false;
  try {
    const url=new URL(value);
    return url.protocol==='https:'&&!url.username&&!url.password;
  }catch{return false;}
}

/** @param {unknown} value */
export function repositoryProposal(value){
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid proposal fields');
  /** @type {Record<string,unknown>} */
  const row=/** @type {Record<string,unknown>} */ (value);
  if(Object.keys(row).length!==fields.size||Object.keys(row).some(key=>!fields.has(key)))throw new Error('Invalid proposal fields');
  for(const key of textFields){
    const text=row[key];
    if(typeof text!=='string'||text.trim()!==text||text.length<1||text.length>500||/[\u0000-\u001f]/u.test(text)) throw new Error('Invalid '+key);
  }
  const repo=typeof row.url==='string'&&repoPattern.exec(row.url);
  if(!repo||repo[2]==='.'||repo[2]==='..'||repo[2].toLowerCase().endsWith('.git'))throw new Error('Invalid repository URL');
  if(typeof row.commit!=='string'||!(/^[a-f0-9]{40}$/.test(row.commit)))throw new Error('Invalid commit revision');
  if(typeof row.checked!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(row.checked)||new Date(row.checked).toJSON()?.slice(0,10)!==row.checked)
    throw new Error('Invalid check date');
  if(!Array.isArray(row.evidence)||row.evidence.length<1||row.evidence.length>8||!row.evidence.every(https))
    throw new Error('Invalid evidence URLs');
  const licenseSource=row.licenseSource;
  if(typeof licenseSource!=='string'||!https(licenseSource)||!licenseSource.startsWith(row.url+'/blob/'+row.commit+'/'))
    throw new Error('Invalid license evidence');
  return (repo[1]+'/'+repo[2]).toLowerCase();
}

/** @param {Iterable<[string,unknown]>} entries */
export function validateProposals(entries){
  const found=new Set();
  for(const [name,row] of entries){
    const key=repositoryProposal(row);
    if(found.has(key))throw new Error('Repository proposal duplicate');
    if(name!==key.replace('/','--')+'.json')throw new Error('Proposal filename does not match canonical identity');
    found.add(key);
  }
  return found.size;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const folder=new URL('../proposals/',import.meta.url);
  /** @type {[string,unknown][]} */
  const entries=[];
  for(const file of await readdir(folder,{withFileTypes:true})){
    if(file.name==='README.md'&&file.isFile())continue;
    if(!file.isFile()||!file.name.endsWith('.json'))throw new Error('Unexpected entry in proposals');
    const text=await readFile(new URL(file.name,folder),'utf8');
    if(text.length>20_000)throw new Error('Proposal too large');
    entries.push([file.name,JSON.parse(text)]);
  }
  console.log(validateProposals(entries)+' repository proposal(s) valid.');
}
