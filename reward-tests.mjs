import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {GIFTS,CATEGORIES,GIFT_BY_ID} from './dist/reward-catalog.mjs';
import {renderGift,PROP_NAMES,escapeXML} from './dist/reward-art.mjs';
import {RewardSession,STORAGE_KEY,parseAward,uniformIndex} from './dist/reward-state.mjs';
import {GameEngine} from './dist/platformer.mjs';
import {ROUTES,solveLevel} from './test-routes.mjs';
const test=(name,fn)=>{fn();console.log(`✓ ${name}`);};
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};};
const sequence=values=>{let i=0;return {get calls(){return i;},getRandomValues:word=>{assert.ok(i<values.length,'Unexpected random draw');word[0]=values[i++];return word;}};};
const finish=s=>{for(let i=0;i<9;i++)s.completeLevel(i,i===8?'win':'clear');return s.award;};
test('300 unique authored concepts, six collections of 50, supported custom art',()=>{
 assert.equal(GIFTS.length,300);
 for(const field of ['id','title','caption'])assert.equal(new Set(GIFTS.map(g=>g[field])).size,300,field);
 for(const category of Object.keys(CATEGORIES)){
  const gifts=GIFTS.filter(g=>g.category===category);assert.equal(gifts.length,50);
  assert.equal(new Set(gifts.map(g=>`${g.prop}/${g.companion}/${g.pose}`)).size,50,'Distinct art direction within collection');
 }
 const illustrations=new Set();
 for(const gift of GIFTS){
  assert.ok(PROP_NAMES.includes(gift.prop)&&PROP_NAMES.includes(gift.companion),gift.id);
  assert.ok(gift.caption.length>25&&gift.title.length>10);
  if(gift.category==='comic')assert.equal(gift.caption.split(' / ').length,3);
  const svg=renderGift(gift);assert.match(svg,/<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(svg,/<title id="giftTitle">/);assert.ok(svg.includes(escapeXML(gift.title)));
  assert.doesNotMatch(svg,/<script|<foreignObject|<image|\son\w+=|(?:href|src)=/i,'Self-contained non-executable SVG');
  assert.doesNotMatch(svg,/undefined|NaN/);
  illustrations.add(createHash('sha256').update(svg.replace(/<text[\s\S]*?<\/text>|<title[\s\S]*?<\/title>|<desc[\s\S]*?<\/desc>/g,'' )).digest('hex'));
 }
 assert.equal(illustrations.size,300,'Distinct illustration geometry, excluding all text');
 assert.equal(GIFT_BY_ID.size,300);
});
test('uniform sampling rejects all 196 excess Uint32 values; every index is reachable equally',()=>{
 const limit=4294967100;
 for(let excess=limit;excess<0x100000000;excess++){
  const rng=sequence([excess,599]);assert.equal(uniformIndex(300,rng),299);assert.equal(rng.calls,2);
 }
 const rng=sequence([0xffffffff,limit,limit-1]);assert.equal(uniformIndex(300,rng),299);assert.equal(rng.calls,3);
 const bins=Array(300).fill(0);for(let i=0;i<900;i++)bins[uniformIndex(300,sequence([i]))]++;assert.ok(bins.every(n=>n===3));
 assert.throws(()=>uniformIndex(0,sequence([0])),RangeError);assert.throws(()=>uniformIndex(300,{}),/Secure randomness/);
});
test('award is chosen once at completion; reveal, reopen and reload never reroll',()=>{
 const storage=memory(),rng=sequence([77]);const s=new RewardSession({storage,cryptoSource:rng});
 assert.equal(s.reveal(),null);assert.equal(rng.calls,0);
 for(let i=0;i<8;i++){assert.equal(s.completeLevel(i,'clear'),null);assert.equal(rng.calls,0);}
 const award=s.completeLevel(8,'win');assert.equal(award.giftId,GIFTS[77].id);assert.equal(award.revealed,false);
 const sealedReload=new RewardSession({storage,cryptoSource:sequence([])});assert.equal(sealedReload.award.giftId,award.giftId);assert.equal(sealedReload.award.revealed,false);
 for(let i=0;i<5;i++){assert.equal(s.completeLevel(8,'win'),award);assert.equal(s.reveal().id,award.giftId);}
 assert.equal(rng.calls,1);const reloaded=new RewardSession({storage,cryptoSource:sequence([])});assert.equal(reloaded.award.giftId,award.giftId);assert.equal(reloaded.award.revealed,true);assert.equal(reloaded.reveal().id,award.giftId);
});
test('viewing, out-of-order clears, level shortcuts and a final-level replay cannot claim',()=>{
 for(const attempt of [s=>s.completeLevel(8,'win'),s=>{s.completeLevel(0,'clear');s.completeLevel(2,'clear');finish(s);},s=>{s.useLevelShortcut();finish(s);},s=>s.completeLevel(0,'win')]){
  const rng=sequence([]),s=new RewardSession({storage:memory(),cryptoSource:rng});attempt(s);assert.equal(s.award,null);assert.equal(s.reveal(),null);assert.equal(rng.calls,0);
 }
});
test('replay keeps the previous card and requires another complete run; repeats are allowed',()=>{
 const rng=sequence([4,4,9]),s=new RewardSession({storage:memory(),cryptoSource:rng});finish(s);s.reveal();s.beginRun();
 assert.equal(s.runAward,null);assert.equal(s.gift.id,GIFTS[4].id);assert.equal(rng.calls,1);finish(s);assert.equal(s.gift.id,GIFTS[4].id);assert.equal(rng.calls,2);
 s.beginRun();s.completeLevel(0,'clear');s.beginRun();assert.equal(s.gift.id,GIFTS[4].id);finish(s);assert.equal(s.gift.id,GIFTS[9].id);assert.equal(rng.calls,3);
});
test('versioned state rejects corrupt/untrusted IDs and preserves safe session fallback',()=>{
 for(const bad of [null,'oops','{}','null','[]','{"v":2,"giftId":"art-01","revealed":true}','{"v":1,"giftId":"<script>","revealed":true}','{"v":1,"giftId":"art-01","revealed":"yes"}','x'.repeat(257)])assert.equal(parseAward(bad),null);
 const corrupt=memory();corrupt.setItem(STORAGE_KEY,'broken');const s=new RewardSession({storage:corrupt,cryptoSource:sequence([10])});assert.equal(s.award,null);finish(s);assert.equal(parseAward(corrupt.getItem(STORAGE_KEY)).giftId,GIFTS[10].id);
 for(const storage of [undefined,{getItem(){throw Error('denied');},setItem(){throw Error('denied');}},{getItem:()=>null,setItem(){throw Error('quota');}}]){
  const fallback=new RewardSession({storage,cryptoSource:sequence([12])});finish(fallback);assert.equal(fallback.reveal().id,GIFTS[12].id);assert.equal(fallback.persistent,false);assert.equal(fallback.reveal().id,GIFTS[12].id);
 }
});
test('actual engine progression earns only after nine completed routes and two final retries',()=>{
 const game=new GameEngine(),session=new RewardSession({storage:memory(),cryptoSource:sequence([299])});game.start();
 for(let level=0;level<9;level++){
  if(level===8){
   const refused=solveLevel(game,ROUTES[level],1/120,true);assert.equal(refused.events.at(-1).type,'deniedgoal');assert.equal(session.award,null);game.retry();
  }
  const route=level===8?ROUTES[level].filter(point=>point.takeoff>=game.player.x):ROUTES[level];
  const result=solveLevel(game,route);for(const event of result.events)if(event.type==='clear'||event.type==='win')session.completeLevel(level,event.type);
  assert.equal(game.mode,level===8?'won':'cleared');assert.equal(!!session.award,level===8);
  if(level<8)game.nextLevel();
 }
 assert.equal(game.stageRetries,2);assert.equal(session.gift.id,'postcard-50');
});
test('SVG text and accessible descriptions are XML-escaped, filenames use fixed IDs',()=>{
 const hostile={...GIFTS[0],title:'<script> & "test"',caption:"<img src=x onerror='bad'> & goodbye"};const svg=renderGift(hostile);
 assert.ok(svg.includes('&lt;script&gt; &amp; &quot;test&quot;'));assert.doesNotMatch(svg,/<script>|<img/);
 assert.ok(GIFTS.every(g=>/^[a-z]+-\d\d$/.test(g.id)));
});
