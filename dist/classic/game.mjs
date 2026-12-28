import {GameEngine,LEVELS} from './platformer.mjs';
import {RewardSession} from './reward-state.mjs';
import {createRewardUI} from './reward-ui.mjs';
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),engine=new GameEngine();
let rewardStorage;try{rewardStorage=window.localStorage;}catch{}
const rewards=new RewardSession({storage:rewardStorage});
const rewardUI=createRewardUI(rewards,()=>{clearInput();if(engine.mode==='playing'&&!paused)pause();});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let camera=0,viewW=960,paused=false,raf=0,lastTime=0,pendingJump=false,toastTime=0,playTime=0,previousTrace=[],lastTrace=[];
const unlocked=new Set([0]);
const keys=new Set(),touch={left:false,right:false,jump:false};
const quips=['The floor has made its position clear.','Unexpected behaviour. Very on brand.','Okay. Slightly different idea this time.','A bold approach. Briefly.','One thing fixed. Two things discovered.'];
function controls(){return {left:keys.has('arrowleft')||keys.has('a')||touch.left,right:keys.has('arrowright')||keys.has('d')||touch.right,jump:keys.has(' ')||keys.has('w')||keys.has('arrowup')||touch.jump,jumpPressed:pendingJump};}
function clearInput(){keys.clear();touch.left=touch.right=touch.jump=false;pendingJump=false;document.querySelectorAll('.pressed').forEach(e=>e.classList.remove('pressed'));}
function say(s){$('status').textContent=s;}
function current(){return LEVELS[engine.levelIndex];}
function updateHUD(){const level=current();$('owlMood').textContent=engine.mode==='won'?'You both made it.':engine.mode==='cleared'?'A little more convinced.':engine.deaths>0?'Still here. A bit scruffier.':'A pencil. A plan. Sort of.';unlocked.add(engine.levelIndex);document.querySelectorAll('#levelList button').forEach((b,i)=>{b.disabled=!unlocked.has(i);b.setAttribute('aria-current',i===engine.levelIndex?'step':'false');b.title=LEVELS[i].name+(unlocked.has(i)?'':' — not reached yet');});$('levelLabel').textContent=`0${engine.levelIndex+1} / ${level.name.toUpperCase()}`;$('attemptCount').textContent=String(engine.stageAttempts||1).padStart(2,'0');$('checkpointLabel').textContent=level.requiredRetries?`${Math.min(engine.stageRetries,level.requiredRetries)}/${level.requiredRetries} RETRIES · ${engine.checkpointIndex>=0?'SAVED':'NO SAVE'}`:`CHECKPOINT ${engine.checkpointIndex+1}/${level.checkpoints.length}`;$('deskThought').textContent=engine.attempts===1?'starting anyway.':engine.attempts===2?'another go, then.':`${engine.attempts-1} retries. still here.`;canvas.setAttribute('aria-label',`Level ${engine.levelIndex+1}: ${level.name}. Stage attempt ${engine.stageAttempts||1}. Checkpoint ${engine.checkpointIndex+1} of ${level.checkpoints.length}. Move with A and D or arrow keys, jump with Space, W or up arrow. R retries. P pauses.`);$('pause').disabled=engine.mode==='ready'||engine.mode==='won'||engine.mode==='cleared';$('pause').setAttribute('aria-label',paused?'Resume game':'Pause game');$('pause').textContent=paused?'▶':'II';}
function overlay(kind){
  const data=kind==='deniedgoal'?['YES, YOU REACHED THE FLAG.','The flag says no.',`That was a real finish. This last flag is just stubborn.<br>${engine.retriesRemaining?`${engine.retriesRemaining} more ${engine.retriesRemaining===1?'retry':'retries'} before it cooperates.`:'Two retries done. Next time, it will count.'}<br>Checkpoint kept. No, this isn’t a bug.`,'Back to the checkpoint','THE THIRD ATTEMPT CAN WIN. YOU STILL HAVE TO REACH IT.']:kind==='ready'?['I’M AWAY. MIWL VOLUNTEERED.','Keep him company?','Get this little owl to the orange flag.<br>He’ll need a few goes. So will you.','Play','9 LEVELS. NOTHING TO PROVE. AS MANY GOES AS YOU NEED.']:kind==='paused'?['PAUSED. EXCELLENT BOUNDARY.','Take your<br>time.','The owl will wait. Probably the most<br>patient thing in your browser.','Keep going','REST IS NOT A FAILED ATTEMPT.']:kind==='cleared'?['CHECKPOINT: A LITTLE WISER.',engine.levelIndex===0?'A start.':engine.levelIndex<5?'Still winging it.':'Getting somewhere.',`Level ${engine.levelIndex+1} done.<br>${LEVELS[engine.levelIndex+1]?.subtitle||'Keep what you learned.'}`,'Next level','SAME OWL. SLIGHTLY BETTER INFORMATION.']:['TURNS OUT THE NEXT ATTEMPT WAS WORTH IT.','Well, that <br>worked.',`${LEVELS.length} levels. ${engine.attempts} attempts.<br>Not always the smartest. Sometimes just the one who tried again.`,'Play again','NOW IS ALSO A PERFECTLY GOOD TIME FOR A BREAK.'];
  $('overlayEyebrow').textContent=data[0];$('overlayTitle').innerHTML=data[1];$('overlayText').innerHTML=data[2];$('primaryAction').innerHTML=`${data[3]} <span aria-hidden="true">→</span>`;$('overlayFoot').textContent=data[4];$('winSocialLinks').hidden=kind!=='won';rewardUI.update();$('winReward').hidden=kind!=='won'||!rewards.runAward;$('overlay').dataset.state=kind;$('overlay').hidden=false;updateHUD();draw();
}
function hideOverlay(){$('overlay').hidden=true;}
function focusGame(){canvas.focus({preventScroll:true});}
function start(){
  clearInput();
  if(engine.mode==='ready'){engine.start();say('First, get your feet under you. Reach the orange flag. Green beacons save your progress.');}
  else if(engine.mode==='cleared'){engine.nextLevel();engine.start();camera=0;previousTrace=[];lastTrace=[];say(current().subtitle||'A new route. Keep what you learned.');}
  else if(engine.mode==='won'){rewards.beginRun();rewardUI.update();engine.reset();engine.start();camera=0;previousTrace=[];lastTrace=[];say('One more round. Entirely optional.');}
  paused=false;hideOverlay();updateHUD();focusGame();run();
}
function pause(){if(engine.mode!=='playing')return;paused=!paused;clearInput();if(paused){cancelAnimationFrame(raf);raf=0;overlay('paused');}else{hideOverlay();focusGame();run();}updateHUD();}
function reset(){rewards.beginRun();rewardUI.update();cancelAnimationFrame(raf);raf=0;engine.reset();paused=false;camera=0;previousTrace=[];lastTrace=[];clearInput();$('checkpointToast').hidden=true;toastTime=0;say('Reach the orange flag. Green lights mark checkpoints. You can take as many tries as you need.');overlay('ready');$('primaryAction').focus({preventScroll:true});}
function retry(){if(engine.mode==='won'||engine.mode==='cleared')return;if(engine.mode==='ready'){start();return;}engine.retry();paused=false;previousTrace=lastTrace.slice(-90);lastTrace=[];clearInput();hideOverlay();updateHUD();say('Same checkpoint. A slightly different plan?');focusGame();run();}
function handleEvent(event){
  if(!event)return;
  if(event.type==='clear'||event.type==='win'){try{rewards.completeLevel(engine.levelIndex,event.type);}catch{say('Your finish counts, but this browser could not select a collectible.');}rewardUI.update();}
  if(event.type==='deniedgoal'){clearInput();lastTrace=[];previousTrace=[];paused=true;overlay('deniedgoal');say(`You reached the flag, but the first two attempts are practice. ${engine.retriesRemaining?engine.retriesRemaining+' retries still needed.':'Two retries complete; your next finish can win.'} Checkpoint kept.`);$('primaryAction').focus({preventScroll:true});}
  if(event.type==='death'){previousTrace=lastTrace.slice(-90);lastTrace=[];say(`${quips[(engine.deaths-1)%quips.length]} Back at your checkpoint.`);}
  if(event.type==='checkpoint'){previousTrace=[];lastTrace=[];say('Checkpoint saved. You get to keep that bit of progress.');$('checkpointToast').hidden=false;toastTime=1.6;}
  if(event.type==='clear'||event.type==='win'){clearInput();overlay(engine.mode);say(event.type==='win'?'All nine done. Turns out the next attempt was worth it. Take a breather.':'Level cleared. Ready when you are.');$('primaryAction').focus({preventScroll:true});}
  if(event.type!=='jump')updateHUD();
}
function run(){if(raf)return;lastTime=0;raf=requestAnimationFrame(frame);}
function frame(now){
  raf=0;if(paused||engine.mode!=='playing'){draw();return;}
  let dt=lastTime?Math.min((now-lastTime)/1000,.04):1/60;lastTime=now;playTime+=dt;
  const input=controls();const parts=Math.ceil(dt/(1/120)),part=dt/parts;
  for(let i=0;i<parts;i++){engine.step(part,{...input,jumpPressed:i===0&&input.jumpPressed});pendingJump=false;const event=engine.event;engine.event=null;handleEvent(event);if(engine.mode!=='playing'||paused)break;}
  if(engine.mode==='playing')lastTrace.push({x:engine.player.x+engine.player.w/2,y:engine.player.y+engine.player.h/2});if(lastTrace.length>180)lastTrace.shift();
  if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('checkpointToast').hidden=true;}
  draw();if(engine.mode==='playing'&&!paused)raf=requestAnimationFrame(frame);
}
function poly(points,fill,stroke,width=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function text(txt,x,y,size=10,color='#abc4ae',align='left',font='Courier New'){ctx.font=`${size}px ${font}`;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(txt,x,y);}
function drawOwl(x,y,w=26,h=32,scale=1,facing=1,air=false){
  ctx.save();ctx.translate(x+w/2,y+h/2);ctx.scale(scale*facing,scale);
  const bob=engine.mode==='playing'&&engine.player.grounded&&Math.abs(engine.player.vx)>5?Math.sin(playTime*24)*1.2:0;ctx.translate(0,bob);
  ctx.fillStyle='#081f20';ctx.beginPath();ctx.ellipse(0,17,15,3,0,0,Math.PI*2);ctx.fill();
  poly([[-12,-7],[-13,-20],[-5,-15],[5,-15],[13,-20],[12,-7]],'#ef823f');
  ctx.fillStyle='#ef823f';ctx.beginPath();ctx.ellipse(0,0,14,17,0,0,Math.PI*2);ctx.fill();
  poly([[-12,0],[-21,air?-11:5],[-15,10],[-9,7]],'#ba4e25');poly([[12,0],[21,air?-11:5],[15,10],[9,7]],'#ba4e25');
  ctx.fillStyle='#f6eac4';ctx.beginPath();ctx.ellipse(-5,-3,8,9,-.3,0,Math.PI*2);ctx.ellipse(5,-3,8,9,.3,0,Math.PI*2);ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle='#102b2b';for(const ox of [-6,6]){ctx.beginPath();ctx.arc(ox,-4,6.5,0,Math.PI*2);ctx.stroke();}
  ctx.beginPath();ctx.moveTo(-1,-4);ctx.lineTo(1,-4);ctx.moveTo(-14,-6);ctx.lineTo(-12,-5);ctx.moveTo(12,-5);ctx.lineTo(14,-6);ctx.stroke();
  ctx.fillStyle='#102b2b';for(const ox of [-4,8]){ctx.beginPath();ctx.arc(ox,-3,1.5,0,Math.PI*2);ctx.fill();}
  if(engine.deaths>0){ctx.save();ctx.rotate(-.3);rect(-12,8,9,4,'#e5dab7');rect(-8,8,2,4,'#bf9c76');ctx.restore();}
  poly([[-3,4],[3,4],[0,8]],'#b64924');ctx.strokeStyle='#eeb86e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-7,15);ctx.lineTo(-7,19);ctx.moveTo(7,15);ctx.lineTo(7,19);ctx.stroke();ctx.restore();
}
function draw(){
  const cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;
  viewW=Math.min(960,cw/ch*420);const dpr=Math.min(devicePixelRatio||1,2),pw=Math.round(cw*dpr),ph=Math.round(ch*dpr);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  ctx.setTransform(pw/viewW,0,0,ph/420,0,0);ctx.clearRect(0,0,viewW,420);
  const desired=Math.max(0,Math.min(960-viewW,engine.player.x-viewW*.31));camera=reduced?desired:camera+(desired-camera)*.16;if(engine.mode==='ready')camera=0;
  rect(0,0,viewW,420,'#173c3c');
  ctx.save();ctx.translate(-camera*.18,0);
  ctx.fillStyle='#d6e694';ctx.beginPath();ctx.arc(790,92,49,0,Math.PI*2);ctx.fill();
  for(let i=0;i<9;i++)rect(742,58+i*8,98,2,'#173c3c');
  for(const [x,y] of [[37,64],[202,102],[329,43],[464,132],[603,65],[884,156],[118,180],[701,156],[953,36]]){rect(x,y,2,2,'#6f9a84');if(x%2)rect(x-2,y+1,6,1,'#6f9a84');}
  poly([[0,300],[80,250],[130,274],[230,174],[320,267],[395,205],[510,300],[630,218],[745,277],[850,165],[1030,300]],'#1f4947');
  poly([[-50,340],[80,285],[215,340],[340,258],[460,345],[565,283],[710,350],[810,257],[1050,346]],'#285451');
  for(const b of [{x:35,y:265,w:53},{x:175,y:280,w:32},{x:690,y:238,w:44},{x:845,y:278,w:80}]){rect(b.x,b.y,b.w,90,'#1a3e3b');for(let k=0;k<3;k++)rect(b.x+9+k*12,b.y+15,3,7,'#4f7962');}
  ctx.restore();ctx.save();ctx.translate(-camera,0);
  const level=current();
  for(const [i,p] of level.platforms.entries()){
    rect(p.x,p.y+4,p.w,p.h+22,'#45685b');rect(p.x,p.y,p.w,7,'#b6d284');rect(p.x,p.y+7,p.w,4,'#789d6c');
    poly([[p.x,p.y+p.h+22],[p.x+p.w,p.y+p.h+22],[p.x+p.w-9,p.y+p.h+31],[p.x+13,p.y+p.h+31]],'#274c43');
    for(let j=17;j<p.w-10;j+=37){rect(p.x+j,p.y+18,5,4,'#66866a');rect(p.x+j+11,p.y+33,3,3,'#36584d');}
    if(i%2===0&&p.w>90){ctx.strokeStyle='#96bd77';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x+13,p.y);ctx.lineTo(p.x+9,p.y-7);ctx.moveTo(p.x+13,p.y);ctx.lineTo(p.x+16,p.y-10);ctx.stroke();}
  }
  for(const h of engine.hazards){
    if(h.timing){
      ctx.strokeStyle=h.warning?'#ffcc8c':'#819c87';ctx.lineWidth=1;ctx.strokeRect(h.x,h.y,h.w,h.h);
      if(h.active){rect(h.x,h.y,h.w,h.h,'#ff8850');for(let yy=h.y+7;yy<h.y+h.h-4;yy+=12)rect(h.x+3,yy,h.w-6,3,'#173c3c');}
      else if(h.warning){ctx.globalAlpha=.38;rect(h.x,h.y,h.w,h.h,'#ff8850');ctx.globalAlpha=1;}
      rect(h.x-3,h.y+h.h-3,h.w+6,3,h.active?'#ff8850':'#a9c59d');
      text(h.active?'WAIT':h.warning?'SOON':'GO',h.x+h.w/2,h.y-9,8,h.active?'#ffb08a':'#d8ed86','center');
    }else{
      if(h.motion){ctx.strokeStyle='#718c70';ctx.setLineDash([2,4]);ctx.beginPath();ctx.moveTo(h.x-h.motion.distance,h.y+h.h+2);ctx.lineTo(h.x+h.w+h.motion.distance,h.y+h.h+2);ctx.stroke();ctx.setLineDash([]);}
      const count=Math.max(1,Math.floor(h.w/13));for(let i=0;i<count;i++){const a=h.x+i*h.w/count;poly([[a,h.y+h.h],[a+h.w/count*.5,h.y],[a+h.w/count,h.y+h.h]],'#ff8850','#0d2b2b',1);}
    }
  }
  for(const [i,c] of level.checkpoints.entries()){
    const cx=c.x+c.w/2,base=c.y+c.h;ctx.strokeStyle='#7fa98c';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx,base);ctx.lineTo(cx,c.y-9);ctx.stroke();poly([[cx,c.y-21],[cx+9,c.y-12],[cx,c.y-3],[cx-9,c.y-12]],engine.checkpointIndex>=i?'#d8ed86':'#457966','#b8de9a',2);text(engine.checkpointIndex>=i?'SAVED':'SAVE',cx,c.y-31,8,'#b2d2ab','center');}
  const g=level.goal;ctx.strokeStyle='#eeefcd';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(g.x+10,g.y+g.h);ctx.lineTo(g.x+10,g.y-15);ctx.stroke();poly([[g.x+11,g.y-15],[g.x+54,g.y-15],[g.x+43,g.y+1],[g.x+11,g.y+1]],'#ff8850');text('DONE',g.x+29,g.y-4,7,'#173c3c','center');
  if(previousTrace.length&&!reduced){ctx.strokeStyle='rgba(215,237,134,.15)';ctx.lineWidth=2;ctx.setLineDash([2,8]);ctx.beginPath();previousTrace.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.setLineDash([]);}
  const p=engine.player;drawOwl(p.x,p.y,p.w,p.h,1,p.facing||1,!p.grounded);
  ctx.restore();
  if(engine.mode==='ready'&&viewW>600){drawOwl(viewW*.79-13,153,26,32,3.5,1,false);text('MIWL',viewW*.79,249,9,'#afd096','center');text('UNLICENSED OPTIMIST',viewW*.79,265,6,'#87a48d','center');}
  if(engine.mode==='playing'&&g.x>camera+viewW-40)text('FLAG →',viewW-18,26,8,'#d8ed86','right');
  rect(0,411,viewW,9,'#102e2e');text('NO LIVES LOST. JUST A THEORY.',15,401,6,'#789482');
}
$('primaryAction').addEventListener('click',start);$('pause').addEventListener('click',pause);$('retry').addEventListener('click',retry);$('reset').addEventListener('click',reset);
$('gentle').addEventListener('change',()=>{engine.setAssist?.($('gentle').checked);say($('gentle').checked?'Gentle mode on. A little more lift, a little more room to learn.':'Standard jumps restored. Same unlimited retries.');draw();});
for(const name of ['left','right','jump']){
  const button=$(name);button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);if(rewardUI.isOpen()||engine.mode!=='playing'||paused)return;focusGame();if(name==='jump'&&!controls().jump)pendingJump=true;touch[name]=true;button.classList.add('pressed');run();});
  const release=()=>{touch[name]=false;button.classList.remove('pressed');};button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
  button.addEventListener('click',e=>{if(e.detail!==0||rewardUI.isOpen()||engine.mode!=='playing'||paused)return;if(name==='jump')pendingJump=true;else{touch[name]=true;setTimeout(()=>{touch[name]=false;},130);}focusGame();run();});
}
canvas.addEventListener('keydown',e=>{if(rewardUI.isOpen())return;const k=e.key.toLowerCase();if(!['a','d','w','arrowleft','arrowright','arrowup',' ','r','p','escape'].includes(k))return;e.preventDefault();if(k==='r'){if(!e.repeat)retry();return;}if(k==='p'||k==='escape'){if(!e.repeat)pause();return;}if(engine.mode==='ready'&&k===' '){start();return;}if(rewardUI.isOpen()||engine.mode!=='playing'||paused)return;if([' ','w','arrowup'].includes(k)&&!controls().jump&&!e.repeat)pendingJump=true;keys.add(k);run();});
canvas.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(keys.has(k)){e.preventDefault();keys.delete(k);}});
canvas.addEventListener('blur',()=>{clearInput();});
canvas.addEventListener('pointerdown',focusGame);
window.addEventListener('blur',()=>{if(engine.mode==='playing'&&!paused)pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&engine.mode==='playing'&&!paused)pause();});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#arcade')&&engine.mode==='playing'&&!paused)pause();});
new ResizeObserver(()=>draw()).observe($('screen'));
for(const [i,level] of LEVELS.entries()){const li=document.createElement('li'),b=document.createElement('button');b.innerHTML=`<span>${String(i+1).padStart(2,'0')}</span>${level.name}`;b.setAttribute('aria-label',`Level ${i+1}: ${level.name}`);b.addEventListener('click',()=>{if(!unlocked.has(i))return;rewards.useLevelShortcut();cancelAnimationFrame(raf);raf=0;engine.selectLevel(i);paused=false;camera=0;clearInput();previousTrace=[];lastTrace=[];hideOverlay();say(level.subtitle);updateHUD();focusGame();run();});li.append(b);$('levelList').append(li);}
updateHUD();overlay('ready');
