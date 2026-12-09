import {lookup} from 'node:dns';
import {request} from 'node:https';
import {Readable} from 'node:stream';
import {isIP} from 'node:net';

export function publicAddress(address,family){
  if(isIP(address)!==family)return false;
  if(family===6){
    if(!/^[23][a-f0-9]{3}:/i.test(address))return false;
    return !/^(?:2001:(?:db8|0|2|10|20):|2002:|3fff:)/i.test(address);
  }
  if(family!==4)return false;
  const [a,b,c]=address.split('.').map(Number);
  return a>0&&a<224&&a!==10&&a!==127&&!(a===100&&b>=64&&b<=127)&&
    !(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&(b===168||b===0&&[0,2].includes(c)||b===88&&c===99))&&
    !(a===198&&[18,19].includes(b))&&!(a===198&&b===51&&c===100)&&!(a===203&&b===0&&c===113);
}
export function pinnedLookup(resolveName=lookup){
 return (host,options,callback)=>resolveName(host,{all:true,order:'verbatim'},(error,addresses)=>{
    if(error)return callback(error);
    const matching=addresses.filter(entry=>!options.family||options.family===entry.family);
    if(!matching.length||addresses.some(entry=>!publicAddress(entry.address,entry.family)))
      return callback(new Error('GitHub resolved to an address outside public network policy'));
    if(options.all)return callback(null,matching);
    return callback(null,matching[0].address,matching[0].family);
  });
}
const publicLookup=pinnedLookup();
export function readGitHub(url,{headers,signal}){
  const gateway=process.env.POSTLOGIC_GITHUB_GATEWAY;
  if(gateway)return fetch(new URL(url.pathname+url.search,gateway),{method:'GET',headers,signal,redirect:'manual'});
  return new Promise((resolve,reject)=>{
    const req=request(url,{method:'GET',headers,signal,agent:false,lookup:publicLookup},res=>{
      const status=res.statusCode??502;
      const body=[204,205,304].includes(status)?null:Readable.toWeb(res);
      if(!body)res.resume();
      resolve(new Response(body,{status,headers:res.headers}));
    });
    req.on('error',reject);
    req.end();
  });
}
