import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {Secret,TOTP} from 'otpauth';

const name='__Host-postlogic-admin';
const duration=30*60;
const cookie=(value,seconds)=>name+'='+value+'; Path=/; Max-Age='+seconds+'; Secure; HttpOnly; SameSite=Strict';
const digest=value=>createHash('sha256').update(value).digest();

export function adminFactor(secret){
  if(!secret)return null;
  if(!/^[A-Z2-7]{32,64}$/.test(secret))throw new Error('Invalid administrator authenticator encoding');
  const totp=new TOTP({algorithm:'SHA1',digits:6,period:30,secret:Secret.fromBase32(secret)});
  let active;
  return {
    authenticated(header=''){
      if(!active||active.expires<=Date.now())return false;
      const match=header.split(/;\s*/).find(value=>value.startsWith(name+'='))?.slice(name.length+1);
      return Boolean(match&&/^[\w-]{43}$/.test(match)&&timingSafeEqual(active.hash,digest(match)));
    },
    verify(code,consume){
      if(typeof code!=='string'||!/^\d{6}$/.test(code))return null;
      const timestamp=Date.now();
      const delta=totp.validate({token:code,window:1,timestamp});
      if(delta===null||!consume(Math.floor(timestamp/30000)+delta))return null;
      const token=randomBytes(32).toString('base64url');
      active={hash:digest(token),expires:timestamp+duration*1000};
      return cookie(token,duration);
    },
    logout(){active=null;return cookie('',0);},
  };
}
