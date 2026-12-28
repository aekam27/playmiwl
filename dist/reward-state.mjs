import {GIFTS,GIFT_BY_ID} from './reward-catalog.mjs';
export const STORAGE_KEY='one-more-try.reward.v1';
const UINT32_RANGE=0x100000000;
// Reject the short tail: each accepted residue has exactly the same number of inputs.
export function uniformIndex(count,cryptoSource=globalThis.crypto){
 if(!Number.isSafeInteger(count)||count<1||count>UINT32_RANGE)throw new RangeError('Invalid gift count');
 if(!cryptoSource?.getRandomValues)throw new Error('Secure randomness unavailable');
 const limit=Math.floor(UINT32_RANGE/count)*count,word=new Uint32Array(1);
 do{cryptoSource.getRandomValues(word);}while(word[0]>=limit);
 return word[0]%count;
}
export function parseAward(raw){
 try{
  if(typeof raw!=='string'||raw.length>256)return null;
  const value=JSON.parse(raw);
  if(!value||value.v!==1||!GIFT_BY_ID.has(value.giftId)||typeof value.revealed!=='boolean')return null;
  return {v:1,giftId:value.giftId,revealed:value.revealed};
 }catch{return null;}
}
export class RewardSession{
 constructor({storage,cryptoSource=globalThis.crypto}={}){
  this.storage=storage;this.cryptoSource=cryptoSource;this.persistent=!!storage;this.award=null;
  try{this.award=parseAward(storage?.getItem(STORAGE_KEY));}catch{this.persistent=false;}
  this.beginRun();
 }
 beginRun(){this.nextLevel=0;this.eligible=true;this.runAward=null;this.finished=false;}
 useLevelShortcut(){this.eligible=false;}
 // Called only for the engine's clear/win events, never by reveal or download.
 completeLevel(index,type){
  if(this.finished)return this.runAward;
  if(!this.eligible||index!==this.nextLevel||type!==(index===8?'win':'clear')){this.eligible=false;return null;}
  this.nextLevel++;
  if(index!==8)return null;
  this.finished=true;
  this.runAward={v:1,giftId:GIFTS[uniformIndex(GIFTS.length,this.cryptoSource)].id,revealed:false};
  this.award=this.runAward;this.save();return this.award;
 }
 save(){try{if(!this.persistent) return;this.storage.setItem(STORAGE_KEY,JSON.stringify(this.award));}catch{this.persistent=false;}}
 reveal(){if(!this.award)return null;this.award.revealed=true;this.save();return GIFT_BY_ID.get(this.award.giftId);}
 get gift(){return this.award?GIFT_BY_ID.get(this.award.giftId):null;}
}
