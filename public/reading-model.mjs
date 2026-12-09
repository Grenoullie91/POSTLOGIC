const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const validSlug=value=>typeof value==='string'&&value.length<=150&&slugPattern.test(value);
export const validCollectionName=value=>typeof value==='string'&&value===value.trim()&&value.length>0&&value.length<=60&&!/[\u0000-\u001f]/.test(value);
export function readCollections(raw){
  if(typeof raw!=='string'||raw.length>180000)throw Error('Invalid collection file.');
  const result=JSON.parse(raw);
  if(result?.v!==1||!Array.isArray(result.collections)||result.collections.length>24||Object.keys(result).some(k=>!['v','collections'].includes(k)))
    throw Error('Invalid collection file.');
  const names=new Set();
  for(const entry of result.collections){
    if(!validCollectionName(entry?.name)||names.has(entry.name)||!Array.isArray(entry.slugs)||entry.slugs.length>40||
        !entry.slugs.every(validSlug)||Object.keys(entry).some(k=>!['name','slugs'].includes(k)))throw Error('Invalid collection file.');
    names.add(entry.name);
  }
  return result.collections.map(({name,slugs})=>({name,slugs:[...new Set(slugs)]}));
}

export function citation({title,author,published,updated,url},accessed){
  return `${author}. “${title}.” POSTLOGIC. Published ${published}.${updated&&updated!==published?' Updated '+updated+'.':''} ${url}. Accessed ${accessed}.`;
}
