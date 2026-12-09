import {createPrivateKey,createPublicKey,sign,verify} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {articleHash} from './editorial.mjs';

// Keys are deployed separately. The public web runner only has verification keys.
export function editorialKeys(env=process.env){
  const publicKey=file=>file?createPublicKey(readFileSync(file)):null;
  const privateKey=file=>file?createPrivateKey(readFileSync(file)):null;
  const keys={checked:publicKey(env.POSTLOGIC_CHECK_PUBLIC_KEY),published:publicKey(env.POSTLOGIC_PUBLISH_PUBLIC_KEY),
    checker:privateKey(env.POSTLOGIC_CHECK_SIGNING_KEY),publisher:privateKey(env.POSTLOGIC_PUBLISH_SIGNING_KEY)};
  if(env.POSTLOGIC_REQUIRE_APPROVAL_SIGNATURES==='1'&&(!keys.checked||!keys.published))throw new Error('Editorial verification keys are required');
  return keys.checked||keys.published?keys:null;
}
function proofPayload(row,analysis,protocol,stage,at=null){
  if(!analysis||!protocol)return null;
  const {checkProof,publishProof,bilingual,...review}=protocol;
  if(stage==='publish'&&bilingual)review.bilingual=bilingual;
  return Buffer.from(articleHash({stage,at,article:row.hash,slug:row.slug,repository:row.repository,review,analysis},row.commit_sha),'hex');
}
export function makeProof(row,analysis,protocol,stage,key,at=null){
  const payload=key&&proofPayload(row,analysis,protocol,stage,at);
  return payload?sign(null,payload,key).toString('base64url'):null;
}
export function validProof(row,analysis,stage,key){
  const proof=stage==='check'?row.protocol?.checkProof:row.protocol?.publishProof;
  if(!key||!proof||!/^[A-Za-z0-9_-]{86}$/.test(proof)||articleHash(row.body,row.commit_sha)!==row.hash)return false;
  const payload=proofPayload(row,analysis,row.protocol,stage,stage==='publish'?row.published:null);
  return Boolean(payload&&verify(null,payload,key,Buffer.from(proof,'base64url')));
}
