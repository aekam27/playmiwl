const $ = (id) => document.getElementById(id);
const label = (el, value) => {
  if (el.textContent !== value) el.textContent = value;
};

// Use an otherwise unbound letter, so entering a code never makes
// Miwl move, speak or spend money. A real input handles phone keyboards.
export function cheatControls(ui, getCity, getView, pause, sound, keys) {
  const form = $('cheatForm'),
    input = $('cheatEntry'),
    prompt = $('cheatPrompt');
  const panel = $('oooPanel'),
    aim = $('oooAim'),
    button = $('oooFire');
  const ammo = $('oooAmmo'),
    name = $('oooLabel'),
    heat = $('oooHeat');
  let typed = 0,
    lastKey = -Infinity,
    announced = -Infinity;
  for (let i = 0; i < 6; i++) ammo.append(document.createElement('i'));
  function close() {
    typed = 0;
    keys.delete('x');
    input.value = '';
    form.hidden = true;
    prompt.setAttribute('aria-expanded', 'false');
  }
  function toggle() {
    const m = getCity();
    if (!m) return;
    sound.unlock();
    m.toggleGun();
    announced = m.time;
    pause(false);
  }
  prompt.addEventListener('click', () => {
    if (!form.hidden) return close();
    form.hidden = false;
    prompt.setAttribute('aria-expanded', 'true');
    label(
      $('cheatResult'),
      getCity().gun ? 'OOO is on. Enter it again to holster.' : 'Codes last until you quit or reload.',
    );
    input.focus();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (input.value.trim().toUpperCase() === 'OOO') return toggle();
    label($('cheatResult'), 'Unknown code. Try again.');
    input.select();
  });
  function fire(x, y) {
    const gun = getCity()?.gun,
      view = getView()?.gunView;
    if (!gun?.armed) return false;
    if (!view || gun.cooldown) return true;
    let target;
    if (x != null) {
      const box = ui.getBoundingClientRect();
      target = view.aim(gun, (x - box.left) / box.width, (y - box.top) / box.height);
    } else target = view.aim(gun);
    gun.fire(target);
    return true;
  }
  button.addEventListener('click', () => {
    sound.unlock();
    fire();
    ui.focus({ preventScroll: true });
  });
  $('oooOff').addEventListener('click', toggle);
  function key(e, k, paused) {
    if (form.contains(e.target)) {
      if (k === 'escape') {
        e.preventDefault();
        close();
        prompt.focus();
      }
      return true;
    }
    if (e.isComposing || e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return false;
    const m = getCity();
    if (!e.repeat && k !== 'o') typed = 0;
    if (k === 'o') {
      e.preventDefault();
      if (!e.repeat) {
        const now = performance.now();
        typed = now - lastKey < 1250 ? typed + 1 : 1;
        lastKey = now;
        if (typed === 3) toggle();
      }
      return true;
    }
    if (!paused && k === 'x' && m.gun?.armed) {
      e.preventDefault();
      if (!e.repeat) {
        sound.unlock();
        keys.add('x');
        fire();
      }
      return true;
    }
    return false;
  }
  function hud() {
    const m = getCity(),
      gun = m?.gun;
    if (!gun && panel.hidden && aim.hidden) return;
    const armed = !!gun?.armed;
    if (!armed) keys.delete('x');
    ui.classList.toggle('armed', armed);
    panel.toggleAttribute('hidden', !armed && (!gun || m.time - announced > 2.4));
    aim.toggleAttribute('hidden', !armed || !gun.focus);
    if (panel.hidden) return;
    const shot = gun.shot;
    const hit = shot?.hit && shot.age < 0.23;
    const reload = !gun.rounds;
    if (!aim.hidden) {
      const focus = hit && shot.sx != null ? shot : gun.focus;
      aim.style.left = focus.sx * 100 + '%';
      aim.style.top = focus.sy * 100 + '%';
      aim.classList.toggle('locked', !!focus.actor);
      aim.classList.toggle('confirmed', !!hit);
    }
    button.toggleAttribute('hidden', !armed);
    button.toggleAttribute('disabled', reload);
    label(
      name,
      !armed
        ? 'OOO · On foot only'
        : reload
          ? 'Reloading…'
          : gun.stars >= 2
            ? m.office
              ? 'HR is typing…'
              : 'Wanted'
            : 'OOO · Armed',
    );
    label(heat, '★'.repeat(gun.stars) + '☆'.repeat(3 - gun.stars));
    panel.classList.toggle('hot', gun.stars >= 2);
    if (ammo.dataset.rounds !== String(gun.rounds)) {
      ammo.dataset.rounds = gun.rounds;
      ammo.setAttribute('aria-label', gun.rounds + ' rounds left');
      for (let i = 0; i < 6; i++) ammo.children[i].classList.toggle('empty', i >= gun.rounds);
    }
  }
  return { key, fire, hud, close };
}
