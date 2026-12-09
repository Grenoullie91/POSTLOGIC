import {createHmac} from 'node:crypto';
import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';

const address=value=>{
  const ip=typeof value==='string'?value.trim().toLowerCase().replace(/^::ffff:(?=\d)/,''):'';
  return isIP(ip)?ip:'';
};
export function clientAddress(peer,forwarded,trusted){
  const remote=address(peer);
  if(!trusted.has(remote)||typeof forwarded!=='string'||forwarded.length>512)return remote;
  return address(forwarded.split(',').at(-1))||remote;
}
export function requester(secret,proxyName){
  if(proxyName&&!/^[a-z0-9][a-z0-9.-]{0,62}$/i.test(proxyName))throw new Error('Invalid trusted proxy hostname');
  let trusted=new Set(),pending=false;
  const refresh=async()=>{
    if(pending||!proxyName)return;
    pending=true;
    try{trusted=new Set((await lookup(proxyName,{all:true})).map(row=>address(row.address)).filter(Boolean));}
    catch{trusted=new Set();}
    finally{pending=false;}
  };
  const interval=proxyName?setInterval(refresh,30_000).unref():null;
  void refresh();
  return {
    close:()=>clearInterval(interval),
    fingerprint(req){
      const client=clientAddress(req.socket.remoteAddress,req.headers['x-forwarded-for'],trusted);
      return createHmac('sha256',secret).update('site-client\n'+client).digest('hex');
    },
  };
}
