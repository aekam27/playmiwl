import { CATEGORIES, GIFT_BY_ID } from './reward-catalog.mjs';
import { renderGift } from './reward-art.mjs';

export function createRewardUI(session, onReveal) {
  const $ = (id) => document.getElementById(id),
    dialog = $('rewardDialog');
  let imageURL = null,
    returnFocus = null;
  function update() {
    $('rewardOpen').hidden = !session.award;
    $('rewardOpen').textContent = session.award?.revealed ? 'See latest card' : 'Open Miwl’s envelope';
    $('winReward').hidden = !session.runAward;
    $('winReward').textContent = session.runAward?.revealed ? 'See your card' : 'Open Miwl’s envelope';
  }
  function render(archived) {
    const gift = archived || session.gift;
    const revealed = archived || session.award.revealed;
    $('rewardEnvelope').hidden = !!revealed;
    $('rewardResult').hidden = !revealed;
    $('rewardTitle').textContent = revealed ? gift.title : 'A little surprise';
    $('rewardCategory').textContent = revealed ? CATEGORIES[gift.category] : 'A LETTER FROM MIWL';
    $('rewardStorage').textContent = session.persistent
      ? 'Saved in this browser. Download to keep a copy.'
      : 'Download before leaving. This browser cannot save your gift.';
    if (revealed) {
      if (imageURL) URL.revokeObjectURL(imageURL);
      imageURL = URL.createObjectURL(new Blob([renderGift(gift)], { type: 'image/svg+xml;charset=utf-8' }));
      $('rewardImage').src = imageURL;
      $('rewardImage').alt = gift.title;
      $('rewardDownload').href = imageURL;
      $('rewardDownload').download = 'miwl-' + gift.id + '.svg';
      $('rewardCaption').textContent = gift.caption;
    }
    update();
  }
  function open(id) {
    const archived = GIFT_BY_ID.get(id);
    if ((!session.award && !archived) || dialog.open) return;
    returnFocus = document.activeElement;
    render(archived);
    dialog.showModal();
    $('rewardClose').focus({ preventScroll: true });
  }
  $('rewardOpen').addEventListener('click', () => open());
  $('winReward').addEventListener('click', () => open());
  $('rewardReveal').addEventListener('click', () => {
    const gift = session.reveal();
    onReveal(gift.id);
    render();
    $('rewardDownload').focus({ preventScroll: true });
  });
  $('rewardClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = null;
    if (returnFocus?.isConnected && !returnFocus.hidden) returnFocus.focus({ preventScroll: true });
  });
  update();
  return { update, open, isOpen: () => dialog.open };
}
