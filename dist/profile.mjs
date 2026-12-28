import { BOSSES } from './boss.mjs';
import { STAGES, trails, count } from './adventure.mjs';
import { GIFT_BY_ID } from './reward-catalog.mjs';
export const SAVE = 'one-more-try.adventure.v2';
const valid = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
const empty = () => ({ mask: 0, best: 0, cup: false });
function record(data, stride = 3) {
  const result = empty();
  if (!data) return result;
  if (valid(data.mask, 0, 7)) result.mask = data.mask;
  if (Number.isFinite(data.best) && data.best > 0 && data.best < 1e6) result.best = data.best;
  if (
    Array.isArray(data.log) &&
    data.log.length <= 2400 * stride &&
    data.log.length % stride === 0 &&
    data.log.every((n) => valid(n, -3000, 13000))
  )
    result.log = data.log;
  result.cup = data.cup === true;
  return result;
}
export class Profile {
  constructor(storage, preferences = {}, depth = false) {
    this.key = depth ? 'one-more-try.adventure.3d' : SAVE;
    const stride = depth ? 4 : 3;
    this.storage = storage;
    this.persistent = !!storage;
    let saved;
    try {
      saved = JSON.parse(storage?.getItem(this.key) || '{}');
    } catch {}
    if (saved?.version !== 2) saved = {};
    this.settings = {
      sfx: true,
      music: true,
      gentle: false,
      ghost: true,
      reduced: false,
      showTouch: false,
      ...preferences,
    };
    for (const key of Object.keys(this.settings)) {
      if (typeof saved.settings?.[key] === 'boolean') this.settings[key] = saved.settings[key];
    }
    this.muted = saved.muted === true;
    this.skyBest = depth && valid(saved.skyBest, 0, 42000) ? saved.skyBest : 0;
    this.records = STAGES.map((_, i) => record(saved.records?.[i], stride));
    this.crowns = Object.keys(BOSSES).filter(
      (key) => Array.isArray(saved.crowns) && saved.crowns.includes(key),
    );
    this.cards = Array.isArray(saved.cards)
      ? [...new Set(saved.cards.filter((id) => GIFT_BY_ID.has(id)))]
      : [];
    this.trail =
      valid(saved.trail, 0, trails.length - 1) && trails[saved.trail].need <= this.gold ? saved.trail : 0;
    this.daily = {
      day: valid(saved.daily?.day, 1, 1e6) ? saved.daily.day : 0,
      rally: record(saved.daily?.rally, stride),
      bike: record(saved.daily?.bike, stride),
    };
    this.run = null;
    const r = saved.run;
    if (
      r &&
      valid(r.index, 0, 8) &&
      valid(r.checkpoint, -1, (STAGES[r.index].checkpoints?.length || 0) - 1) &&
      valid(r.attempts, 1, 1e6) &&
      valid(r.feathers, 0, 7) &&
      Number.isFinite(r.seconds) &&
      r.seconds >= 0 &&
      this.records.slice(0, r.index).every((a) => a.best > 0)
    )
      this.run = r;
  }
  get gold() {
    return this.records.reduce((sum, r) => sum + count(r.mask), 0);
  }
  save() {
    if (!this.persistent) return;
    const { records, cards, run, settings, trail, muted, daily, crowns, skyBest } = this;
    try {
      this.storage.setItem(
        this.key,
        JSON.stringify({
          version: 2,
          records,
          cards,
          run,
          settings,
          trail,
          muted,
          daily,
          crowns,
          skyBest: skyBest || undefined,
        }),
      );
    } catch {
      this.persistent = false;
    }
  }
  best(stage) {
    if (stage.index >= 0) return this.records[stage.index];
    if (stage.day !== this.daily.day) this.daily = { day: stage.day, rally: empty(), bike: empty() };
    return this.daily[stage.vehicle];
  }
  finish(stage, game) {
    const rec = this.best(stage),
      pb = !rec.best || game.elapsed < rec.best;
    rec.mask |= game.feathers;
    if (stage.vehicle && game.ahead) rec.cup = true;
    if (pb) {
      rec.best = game.elapsed;
      if (stage.vehicle) rec.log = game.elapsed < 120 ? game.log : undefined;
    }
    return pb;
  }
  remember(id) {
    if (GIFT_BY_ID.has(id) && !this.cards.includes(id)) {
      this.cards.unshift(id);
      this.save();
    }
  }
}
