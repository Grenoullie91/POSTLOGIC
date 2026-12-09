import {setTimeout as delay} from 'node:timers/promises';
import {readGitHub} from './github-transport.mjs';
const api='https://api.github.com';
export function permitted(url){
  if(url.origin!==api||url.username||url.password)return false;
  if(url.pathname==='/search/repositories'||/^\/users\/[a-z0-9-]+$/i.test(url.pathname))return true;
  return /^\/(?:repos\/[a-z0-9-]+\/[a-z0-9._-]+|repositories\/\d+)(?:\/(?:license|readme|releases|languages|contents(?:\/[^?#]+)?|git\/ref\/heads\/[^?#]+))?$/i.test(url.pathname);
}
export class GitHubError extends Error {
  constructor(code,retryAt=0){super('GitHub API status '+code);this.status=code;this.retryAt=retryAt;}
}

async function bodyLimit(response,limit) {
  const encoding=response.headers.get('content-encoding');
  if(encoding&&encoding.toLowerCase()!=='identity'){
    await response.body?.cancel();
    throw new GitHubError(415);
  }
  const size=Number(response.headers.get('content-length'));
  if(size>limit) {await response.body?.cancel();throw new GitHubError(413);}
  const parts=[];
  let total=0;
  for await(const part of response.body) {
    total+=part.length;
    if(total>limit) throw new GitHubError(413);
    parts.push(Buffer.from(part));
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}
export function createGitHub(store,{token='',fetcher=readGitHub,maxRequests=token?450:50,sleep=delay,requestTimeout=13000}={}) {
  let count=0;
  const waitUntil=new Map();
  async function get(path,{limit=6500000,cache=false,optional=false}={}) {
    let url=new URL(path,api);
    if(!permitted(url))throw new GitHubError(400);
    const bucket=path.startsWith('/search/')?'search':'core';
    const cached=cache?store.cache(path):null;
    const headers={'Accept':'application/vnd.github+json','Accept-Encoding':'identity','X-GitHub-Api-Version':'2022-11-28','User-Agent':'POSTLOGIC-Repo-Radar'};
    if(token) headers.Authorization='Bearer '+token;
    if(cached?.etag) headers['If-None-Match']=cached.etag;
    for(let i=0;i<4;i++){
      if(!permitted(url)) throw new GitHubError(400);
      if(count++>=maxRequests) throw new GitHubError(429);
      const wait=(waitUntil.get(bucket)??0)-Date.now();
      if(wait>70000) throw new GitHubError(429,Date.now()+wait);
      if(wait>0) await sleep(wait);
      let response;
      try {response=await fetcher(url,{headers,signal:AbortSignal.timeout(requestTimeout),redirect:'manual'});}
      catch(error){if(i===3) throw error;await sleep(250*2**i);continue;}
      if([301,302,307,308].includes(response.status)){
        const location=response.headers.get('location');
        await response.body?.cancel();
        if(!location) throw new GitHubError(response.status);
        url=new URL(location,url);continue;
      }
      if(response.status===304&&cached) return JSON.parse(cached.payload);
      const retry=Number(response.headers.get('retry-after'))*1000;
      const reset=Number(response.headers.get('x-ratelimit-reset'))*1000;
      const exhausted=response.headers.get('x-ratelimit-remaining')==='0';
      if(exhausted) waitUntil.set(bucket,Math.max(reset+250,Date.now()+1000));
      if(response.status===429||response.status===403&&(retry||exhausted)){
        await response.body?.cancel();
        const retryAt=Math.max(reset&&exhausted?reset+250:0,Date.now()+(retry||60000));
        waitUntil.set(bucket,retryAt);
        if(i===3||retryAt-Date.now()>70000) throw new GitHubError(response.status,retryAt);
        continue;
      }
      if(response.status>=500&&i<3){
        await response.body?.cancel();await sleep(300*2**i);continue;
      }
      if(!response.ok){
        await response.body?.cancel();
        if(optional&&[404,409,451].includes(response.status)) return null;
        throw new GitHubError(response.status);
      }
      const result=await bodyLimit(response,limit);
      const etag=response.headers.get('etag');
      // Repository metadata for private repositories is never cached.
      if(cache&&etag&&result.private!==true&&result.visibility!=='private') store.remember(path,etag,result);
      return result;
    }
    throw new GitHubError(503);
  }
  return {get,count:()=>count};
}

export function searchQuery(rule) {
  const parts=['is:public',rule.archived?'archived:true':'archived:false',rule.fork?'fork:true':'fork:false'];
  for(const keyword of rule.keywords??[]) parts.push(String(keyword).replace(/[^\w -]/g,'').slice(0,55).trim().replace(/ +/g,' '));
  for (const [field,q] of [['topic','topic'],['language','language'],['license','license'],['created','created'],['pushed','pushed']]) {
    const value=rule[field];
    if(value&&/^[\w.><=+# -]{1,60}$/.test(value)) parts.push(q+':'+(value.includes(' ')?'"'+value+'"':value));
  }
  if(Number.isInteger(rule.minStars)&&Number.isInteger(rule.maxStars)) parts.push('stars:'+rule.minStars+'..'+rule.maxStars);
  else if(Number.isInteger(rule.minStars)) parts.push('stars:>='+rule.minStars);
  else if(Number.isInteger(rule.maxStars)) parts.push('stars:<='+rule.maxStars);
  return parts.filter(Boolean).join(' ');
}
