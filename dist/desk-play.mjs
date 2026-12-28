import { node } from './office-elements.mjs';

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const smooth = (t) => t * t * (3 - 2 * t);
const FILE_TIME = 2.15;

export function draftAt(second) {
  const angry = 'I HAVE A LIFE OUTSIDE THIS DECK',
    safe = 'Sure, noted.';
  if (second < 1.35) return angry.slice(0, Math.floor(second * 32));
  if (second < 1.91) return angry.slice(0, Math.ceil((angry.length * (1.91 - second)) / 0.56));
  return safe.slice(0, Math.floor((second - 1.91) * 17));
}

// A single primary pointer per scene, with the same actions available as
// regular buttons. Never treat a cancelled gesture as a career decision.
function drag(el, signal, move, end, cancel = () => {}) {
  let start;
  const on = (type, listener) => el.addEventListener(type, listener, { signal });
  on('pointerdown', (e) => {
    if (start || !e.isPrimary || e.button !== 0) return;
    start = e;
    el.setPointerCapture(e.pointerId);
  });
  on('pointermove', (e) => {
    if (start?.pointerId === e.pointerId) move(e.clientX - start.clientX, e.clientY - start.clientY, e);
  });
  on('pointerup', (e) => {
    if (start?.pointerId !== e.pointerId) return;
    const prev = start;
    start = null;
    end(e.clientX - prev.clientX, e.clientY - prev.clientY, e);
  });
  function reset(e) {
    if (start?.pointerId === e.pointerId) {
      start = null;
      cancel();
    }
  }
  on('pointercancel', reset);
  on('lostpointercapture', reset);
}

export function deskPlay({ studio, shot, reduced, sound, button, next }) {
  const controls = new AbortController();
  const { signal } = controls;
  let onTick, onKey;
  const look = (e) => {
    if (shot.reduced || shot.resolved) return;
    const rect = studio.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    shot.cursorX = clamp((2 * (e.clientX - rect.left)) / rect.width - 1, -1, 1);
    shot.cursorY = clamp(1 - (2 * (e.clientY - rect.top)) / rect.height, -1, 1);
  };
  studio.addEventListener('pointermove', look, { signal });
  const centre = () => {
    shot.cursorX = shot.cursorY = 0;
  };
  for (const ev of ['pointerleave', 'pointerup', 'pointercancel'])
    studio.addEventListener(ev, centre, { signal });
  // Aim across the desk. Up selects the middle move. A return to the
  // neutral zone cancels the shot, like lifting a thumb off a stick.
  function steer(list) {
    list.classList.add('steerable');
    const buttons = [...list.children];
    const set = (i) => {
      if (shot.resolved) return;
      shot.aim = i;
      shot.targetMood = i === undefined ? 0 : i - 1;
      buttons.forEach((b, j) => b.classList.toggle('aimed', i === j));
      update();
    };
    for (const [i, b] of buttons.entries()) {
      b.addEventListener('pointerenter', () => set(i), { signal });
      b.addEventListener('pointerleave', () => set(), { signal });
      b.addEventListener(
        'focus',
        () => {
          if (b.matches(':focus-visible')) set(i);
        },
        { signal },
      );
      b.addEventListener('blur', () => set(), { signal });
    }
    if (shot.kind === 'pressure') return;
    const el = surface('grab');
    // Tap the slide, lift the phone, close the lid or throw the mic.
    // Directional and keyboard alternatives still use the same saved moves.
    const hand = (dx, dy) => {
      shot.handX = clamp(dx / (el.clientWidth * 0.28), -1, 1);
      shot.handY = clamp(-dy / (el.clientHeight * 0.3), -1, 1);
      set(point(dx, dy));
    };
    function point(dx, dy) {
      const radius = Math.min(52, el.clientWidth * 0.105);
      if (Math.hypot(dx, dy) < radius) return;
      if (shot.kind === 'phone' && dy > Math.abs(dx)) return 0;
      if (-dy > Math.abs(dx) * 0.93) return 1;
      if (Math.abs(dx) > Math.abs(dy) * 0.8) return dx < 0 ? 0 : 2;
    }
    drag(
      el,
      signal,
      hand,
      (dx, dy, event) => {
        const bounds = el.getBoundingClientRect();
        const tap = Math.hypot(dx, dy) < 10;
        const onSlide =
          Math.abs((event.clientX - bounds.left) / bounds.width - 0.5) < 0.24 &&
          (event.clientY - bounds.top) / bounds.height > 0.39;
        const i = tap && onSlide && shot.kind === 'post' ? 1 : point(dx, dy);
        if (i === undefined) hand(0, 0);
        else {
          set(i);
          next(i);
        }
      },
      () => hand(0, 0),
    );
  }
  function surface(icon) {
    const el = node('div', '', 'deskGesture');
    el.dataset.cursor = icon;
    studio.append(el);
    signal.addEventListener('abort', () => el.remove(), { once: true });
    return el;
  }
  function effect(event) {
    sound.unlock();
    sound.play(event);
  }
  function update() {
    shot.revision++;
  }
  function pull(container, chat, friend, show) {
    const target = surface('grab');
    const strip = node('div', '', 'deskReveal');
    const prompt = button(
      chat ? 'Uncover the missing word' : 'Peel off his name ↖',
      reveal,
      'shiftGold deskPeel',
    );
    const label = node('span', chat ? 'never' : '', 'deskTape');
    const quote = node('div', '', 'deskQuote');
    if (chat) {
      quote.append(friend + '   “Miwl ', label, ' copied Byte’s code.”');
      quote.setAttribute('aria-label', friend + ' said “Miwl [hidden word] copied Byte’s code.”');
      strip.append(quote);
    }
    strip.append(prompt);
    container.append(strip);
    let done = false,
      finishing = false;
    function paint(v) {
      shot.pull = v;
      label.style.setProperty('--pull', v * 100 + '%');
      prompt.style.setProperty('--pull', v * 100 + '%');
      update();
    }
    function finish() {
      if (done) return;
      done = true;
      if (!chat && !reduced) shot.peeledAt = shot.age;
      paint(1);
      target.remove();
      if (chat) {
        quote.removeAttribute('aria-label');
        quote.setAttribute('role', 'status');
        prompt.remove();
      } else strip.remove();
      show();
      if (
        !container.contains(document.activeElement) &&
        document.activeElement?.id !== 'shiftClose' &&
        document.activeElement?.id !== 'shiftVoice'
      )
        container.querySelector('.shiftOption')?.focus({ preventScroll: true });
    }
    function reveal() {
      if (done || finishing) return;
      finishing = true;
      effect('peel');
      if (reduced) finish();
    }
    const move = (dx, dy) => {
      if (!finishing) paint(clamp(Math.hypot(dx, dy) / Math.max(85, target.clientWidth * 0.295), 0, 0.975));
    };
    const release = () => reveal();
    for (const el of [target, prompt, ...(chat ? [quote] : [])])
      drag(el, signal, move, release, () => {
        if (!finishing) paint(0);
      });
    onTick = (dt) => {
      if (finishing && !done) {
        paint(clamp((shot.pull || 0) + dt * 3.8));
        if (shot.pull >= 1) finish();
      }
    };
    onKey = (key) => {
      if (done || ![' ', 'Enter', '1'].includes(key)) return false;
      reveal();
      return true;
    };
  }

  function lunch() {
    const target = surface('grab');
    function place(x) {
      shot.slide = clamp(x, -1, 1);
      update();
    }
    drag(
      target,
      signal,
      (dx) => {
        place(Math.abs(dx) > 12 ? dx / (target.clientWidth * 0.259) : 0);
      },
      (dx, dy, e) => {
        const bounds = target.getBoundingClientRect();
        const x = Math.abs(dx) > 12 ? dx : e.clientX - bounds.left - bounds.width * 0.5;
        if (Math.abs(x) > 10) next(x < 0 ? 0 : 1);
        else place(0);
      },
      () => place(0),
    );
    onKey = (key) => {
      if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
      next(key === 'ArrowLeft' ? 0 : 1);
      return true;
    };
  }

  // Push back the envelope, raise the chat or take the mic yourself.
  function pressure() {
    const el = surface('grab');
    const aim = (dx, dy) => {
      if (shot.resolved) return;
      const x = clamp(dx / (el.clientWidth * 0.3), -1, 1);
      const y = clamp(-dy / (el.clientHeight * 0.3));
      shot.handX = x;
      shot.handY = y;
      shot.shove = Math.max(0, x);
      shot.aim = y > 0.55 && y > Math.abs(x) ? 1 : x > 0.61 ? 0 : x < -0.61 ? 2 : undefined;
      shot.targetMood = (shot.aim ?? 1) - 1;
      update();
    };
    drag(
      el,
      signal,
      aim,
      (dx, dy) => {
        aim(dx, dy);
        if (shot.aim !== undefined) next(shot.aim);
        else aim(0, 0);
      },
      () => aim(0, 0),
    );
  }

  function files(container, beat) {
    const target = surface('pin');
    const deck = node('div', '', 'deskDeck');
    const title = node('strong'),
      detail = node('span'),
      bar = node('i'),
      card = node('div', '', 'deskFile');
    card.append(title, detail, bar);
    card.setAttribute('aria-live', 'off');
    let index = 0,
      elapsed = 0;
    shot.manual = reduced;
    const back = button('←', () => select(-1), 'deskArrow'),
      fwd = button('→', () => select(1), 'deskArrow');
    back.setAttribute('aria-label', 'Previous file and pause');
    fwd.setAttribute('aria-label', 'Next file and pause');
    const pin = button('Pin this file', () => next(index), 'shiftGold deskPin');
    const pause = button('Pause', toggle, 'shiftGhost deskPause');
    function display() {
      const opt = beat.options[index];
      title.textContent = shot.file = opt.title;
      detail.textContent = opt.detail;
      pin.setAttribute('aria-label', 'Pin ' + opt.title);
      pause.textContent = shot.manual ? 'Resume' : 'Pause';
      card.classList.toggle('manual', shot.manual);
      elapsed = shot.reel = 0;
      bar.style.transform = 'scaleX(1)';
      update();
    }
    function select(step) {
      shot.manual = true;
      index = (index + step + beat.options.length) % beat.options.length;
      display();
      effect('click');
    }
    function toggle() {
      shot.manual = !shot.manual;
      display();
      effect('click');
    }
    // Hold the paper at pointer down, so the target cannot change between
    // pressing the screen and releasing a finger.
    for (const el of [pin, target]) {
      el.addEventListener(
        'pointerdown',
        () => {
          shot.manual = true;
          display();
        },
        { signal },
      );
    }
    const pullPaper = (dx, dy) => {
      if (shot.resolved) return;
      shot.drift = clamp((dx / target.clientWidth) * 3, -1, 1);
      shot.grip = clamp((-dy / target.clientHeight) * 4);
      update();
    };
    drag(
      target,
      signal,
      pullPaper,
      (dx, dy) => {
        if (Math.hypot(dx, dy) < 12 || dy < -target.clientHeight * 0.115) next(index);
        else pullPaper(0, 0);
      },
      () => pullPaper(0, 0),
    );
    onTick = (dt) => {
      if (shot.manual || shot.resolved) return;
      elapsed += dt;
      if (elapsed >= FILE_TIME) {
        index = (index + 1) % beat.options.length;
        display();
      }
      if (shot.age < FILE_TIME * 3 && shot.reel < 0.76 && elapsed >= FILE_TIME * 0.76) sound.play('shred');
      shot.reel = elapsed / FILE_TIME;
      bar.style.transform = 'scaleX(' + (1 - shot.reel) + ')';
    };
    onKey = (key) => {
      if (key === 'ArrowLeft' || key === 'ArrowRight') select(key === 'ArrowLeft' ? -1 : 1);
      else if (key === ' ' || key === 'Enter') next(index);
      else return false;
      return true;
    };
    deck.append(back, card, fwd, pin);
    if (!reduced) deck.append(pause);
    container.append(deck);
    display();
  }

  function agenda(rows, slots, send) {
    // Sweep up the desk to toss the unbooked stack out of frame.
    const el = surface('grab');
    function fling(dx, dy) {
      shot.toss = clamp(-dy / (el.clientHeight * 0.3));
      slots.classList.toggle('drop', shot.toss >= 0.6);
      update();
    }
    drag(
      el,
      signal,
      fling,
      (dx, dy) => {
        if (-dy > el.clientHeight * 0.18 && -dy > Math.abs(dx) * 0.7) send.click();
        else fling(0, 0);
      },
      () => fling(0, 0),
    );
    for (const row of rows) {
      let moved = false;
      const clear = () => {
        row.style.removeProperty('transform');
        row.classList.remove('picked');
        slots.classList.remove('drop');
      };
      // Native clicks cover taps, keyboard commands and screen readers.
      row.addEventListener(
        'click',
        (e) => {
          if (moved && e.detail) {
            e.stopImmediatePropagation();
            e.preventDefault();
          }
          moved = false;
        },
        { capture: true, signal },
      );
      row.addEventListener(
        'pointerdown',
        () => {
          moved = false;
        },
        { signal },
      );
      drag(
        row,
        signal,
        (dx, dy) => {
          if (Math.hypot(dx, dy) < 9 && !moved) return;
          moved = true;
          row.classList.add('picked');
          slots.classList.add('drop');
          row.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(-2deg)';
        },
        (dx, dy, e) => {
          clear();
          if (!moved) return;
          const bounds = slots.getBoundingClientRect();
          if (
            e.clientY >= bounds.top - 22 &&
            e.clientY <= bounds.bottom + 27 &&
            e.clientX >= bounds.left - 10 &&
            e.clientX <= bounds.right + 10 &&
            row.getAttribute('aria-pressed') !== 'true'
          ) {
            row.click();
            moved = true;
          }
        },
        clear,
      );
    }
  }

  function phone(container) {
    const line = node('div', '', 'deskDraft'),
      draft = node('b');
    line.setAttribute('aria-hidden', 'true');
    line.append('Draft to HR  ', draft);
    container.append(line);
    onTick = () => {
      const value = draftAt(shot.age);
      if (
        value.length < draft.textContent.length &&
        Math.ceil(value.length / 6) !== Math.ceil(draft.textContent.length / 6)
      )
        sound.play('backspace');
      if (draft.textContent !== value) draft.textContent = value;
    };
  }

  return {
    pull,
    lunch,
    files,
    agenda,
    phone,
    pressure,
    steer,
    key: (e) => onKey?.(e.key),
    tick(dt) {
      const amount = shot.reduced ? 1 : 1 - Math.exp(-dt * 14);
      shot.gazeX += (shot.cursorX - shot.gazeX) * amount;
      shot.gazeY += (shot.cursorY - shot.gazeY) * amount;
      shot.mood += (shot.targetMood - shot.mood) * amount;
      if (!shot.resolved) onTick?.(dt);
      if (shot.kind === 'lunch' && shot.resolved) {
        shot.slide =
          shot.from +
          (shot.action === 0 ? -1 - shot.from : 1 - shot.from) * smooth(clamp(shot.progress * 1.65));
      }
      if (shot.kind === 'agenda') {
        shot.fullFor = shot.folders > 7 ? (shot.fullFor || 0) + dt : 0;
        const diff = shot.targetFolders - shot.folders;
        shot.folders += reduced ? diff : clamp(diff, -dt * 10, dt * 7);
      }
    },
    dispose: () => controls.abort(),
  };
}
// The three response buttons, a gesture on the desk and the number keys
// all commit through next(). Keep the gesture preview reversible until lift.
const icons = {
  mic: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0V6M5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6',
  snap: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 10h.1',
  heart: 'M12 21 3.5 12A5.6 5.6 0 0 1 12 4.8 5.6 5.6 0 0 1 20.5 12Z',
  send: 'M2 10 22 2l-8 20-3-9-9-3ZM11 13 22 2',
  phone: 'M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 2-3 2A18 18 0 0 1 3 6q0-3 2-3Z',
  log: 'M5 3h14v10M10 21H5V3M9 7h6M9 11h3M20 17a4 4 0 1 1-8 0 4 4 0 1 1 8 0M19 20l3 2',
  meal: 'M5 3v6q0 3 3 3t3-3V3M8 3v18M18 21V3q-4 2-4 10h4',
  demo: 'M2 4h20v14H2ZM7 21h10M12 18v3M10 8l5 3-5 3Z',
  protect: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 6-7',
  pen: 'M16 5l3-3 3 3-3 3M16 5 4 17l-1 4 4-1L19 8ZM14 20h7',
  star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
};
const padIcons = {
  chat: ['pen', 'star', 'send'],
  post: ['mic', 'snap', 'heart'],
  gossip: ['send', 'phone', 'log'],
  phone: ['phone', 'pen', 'meal'],
  pressure: ['protect', 'demo', 'mic'],
  vote: ['log', 'demo', 'mic'],
  mirror: ['star', 'pen', 'send'],
};
export function padsFor(kind, index) {
  const item = padIcons[kind]?.[index];
  if (!item) return;
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg'),
    path = document.createElementNS(ns, 'path');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', icons[item]);
  icon.append(path);
  return icon;
}

export function stageCue(s) {
  const a = s.age,
    p = s.progress || 0;
  switch (s.kind) {
    case 'post':
      if (s.resolved)
        return [
          p < 0.36 ? 'CEO liked your reply ♥' : p < 0.68 ? 'CEO unliked your reply' : 'CEO liked it again ♥',
          'Saved to “Just in case”',
          'You are now a top fan ♥',
        ][s.action];
      if (s.peeledAt !== undefined && a - s.peeledAt > 0.33 && a - s.peeledAt < 1.75 && s.aim === undefined)
        return 'Credit returned to sender.';
      if (s.pull >= 1)
        return s.aim !== undefined
          ? ['“Nice slide, sir. Mine.”', 'Save the evidence', 'Smile like rent is due'][s.aim]
          : 'Tap the slide to snap proof';
      if (s.pull > 0) return 'There’s my name!';
      return a < 0.74 ? 'Vesper is presenting…' : 'Peel the yellow sticker  ↖';
    case 'lunch':
      return s.resolved
        ? s.action
          ? 'Rue kept the ticket!'
          : 'Ren brings the curd!'
        : 'Ren     ←     Slide lunch     →     Rue';
    case 'files':
      return s.resolved
        ? s.caught
          ? 'Saved the original!'
          : 'Wrong file. Find a witness.'
        : s.grip
          ? 'Pull up to save  ↑'
          : s.manual
            ? 'Paused   ·   Step through the files'
            : 'Pull the file out  ↑';
    case 'agenda':
      if (s.toss > 0.6) return 'Release to send!';
      if (s.fullFor > 0 && s.fullFor < 1) return 'I live here now.';
      return 'Fling the stack up to finish  ↑';
    case 'gossip':
      return s.pull >= 1
        ? s.aim === 2
          ? 'Get the log'
          : s.aim === 0
            ? 'Forward to everyone?'
            : 'Lift the phone to call  ↑'
        : 'Rub off the black strip';
    case 'phone':
      return s.aim === 0
        ? 'Closing time!'
        : s.aim === 1
          ? 'There goes dinner'
          : s.aim === 2
            ? 'Make it dinner for two'
            : 'Pull the lid down to leave  ↓';
    case 'pressure':
      return s.aim === 1
        ? 'Put the chat on screen'
        : s.aim === 2
          ? 'I’ll go first'
          : s.shove > 0.33
            ? 'Send it back!'
            : 'Swipe → to protect ' + s.who;
    case 'vote':
      return s.resolved
        ? s.won
          ? 'Credit restored'
          : 'Credit goes to Vesper'
        : s.aim === 0
          ? 'Show the evidence'
          : s.aim === 1
            ? 'Going live…'
            : s.aim === 2
              ? 'Over to the witness'
              : 'Drag the mic ←   ↑   →';
    case 'verdict':
      if (a >= 1.65)
        return s.credit ? 'HR thinks there’s room to grow.' : 'Vesper endorsed you for teamwork.';
      return s.credit ? 'Vesper has left the meeting' : 'Vesper would like you to take notes';
    case 'chat':
      return 'Swipe  ←   ↑   →   or tap a move';
    case 'mirror':
      return 'Same slide. Your call.';
  }
  return '';
}
