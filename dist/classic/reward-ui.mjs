import {CATEGORIES} from './reward-catalog.mjs';
import {renderGift} from './reward-art.mjs';
export function createRewardUI(session,beforeOpen){
 const $=id=>document.getElementById(id),dialog=$('rewardDialog');
 let imageURL=null,returnFocus=null;
 function update(){
  $('rewardOpen').hidden=!session.award;
  $('rewardOpen').textContent=session.award?.revealed?'Your last collectible ↗':'An envelope from Miwl ↗';
  $('winReward').hidden=!session.runAward;
  $('winReward').textContent=session.runAward?.revealed?'See your collectible':'Open your mystery envelope';
 }
 function render(){
  const gift=session.gift;if(!gift)return;
  const revealed=session.award.revealed;
  $('rewardEnvelope').hidden=revealed;$('rewardResult').hidden=!revealed;
  $('rewardTitle').textContent=revealed?gift.title:'A small, unnecessary surprise.';
  $('rewardCategory').textContent=revealed?CATEGORIES[gift.category]:'MIWL’S CABINET OF CURIOSITIES';
  $('rewardStorage').textContent=session.persistent?'Your latest gift is saved only in this browser. Reopening or refreshing keeps it. Clearing browser data removes it. No account is needed to claim your gift.':'This browser cannot save the gift. It stays available in this tab for now; download it before leaving.';
  if(revealed){
   if(imageURL)URL.revokeObjectURL(imageURL);
   imageURL=URL.createObjectURL(new Blob([renderGift(gift)],{type:'image/svg+xml;charset=utf-8'}));
   $('rewardImage').src=imageURL;$('rewardImage').alt=`${gift.title}. ${gift.caption}`;
   $('rewardDownload').href=imageURL;$('rewardDownload').download=`miwl-${gift.id}.svg`;
   $('rewardCaption').textContent=gift.caption;
  }
  update();
 }
 function open(){
  if(!session.award||dialog.open)return;
  returnFocus=document.activeElement;beforeOpen();render();dialog.showModal();
  (session.award.revealed?$('rewardClose'):$('rewardReveal')).focus();
 }
 $('rewardOpen').addEventListener('click',open);$('winReward').addEventListener('click',open);
 $('rewardReveal').addEventListener('click',()=>{session.reveal();render();$('rewardDownload').focus();});
 $('rewardClose').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(returnFocus?.isConnected&&!returnFocus.hidden)returnFocus.focus({preventScroll:true});});
 dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
 // Native showModal supplies focus containment and makes the game/background inert.
 update();return {update,open,isOpen:()=>dialog.open};
}
