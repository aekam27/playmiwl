import assert from 'node:assert/strict';
import { City, CITY_SAVE } from './dist/roam.mjs';
import {
  dailyCase,
  originalTime,
  trustNeeded,
  review,
  firstDifference,
  begin,
  answer,
  challenger,
  grade,
  linkFor,
  replay,
  scene,
  CASES,
  FINISH,
} from './dist/survival.mjs';
import { draftAt } from './dist/desk-play.mjs';
import { makeReport } from './dist/survival-card.mjs';
import { careerFacts } from './dist/first-shift.mjs';
import { start } from './tenure-fixtures.mjs';
import qr from './dist/vendor/qrcode.mjs';

function store() {
  const data = new Map();
  return { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
}
const root = 'https://one-more-trie-3d.vercel.app/';
const good = (seed, friend = 0) => {
  const early = replay(seed, '1' + friend);
  const proof = scene(early).options.findIndex((o) => o.proof);
  return early.code + proof + (seed === 3 ? '32201' : '31201');
};
// The draft is local stage business. A pause, a repeated frame and the
// reduced-motion pose must all agree on what the player is looking at.
assert.equal(draftAt(0), '');
assert.match(draftAt(1.25), /LIFE OUTSIDE THIS DECK/);
assert.ok(draftAt(1.78).length < draftAt(1.25).length);
assert.equal(draftAt(1.91), '');
assert.equal(draftAt(3), 'Sure, noted.');
assert.equal(draftAt(86400), draftAt(3));
const week = Array.from({ length: CASES }, (_, i) => dailyCase(new Date(2026, 2, 6 + i)));
assert.equal(new Set(week).size, CASES);
assert.equal(dailyCase(new Date(2026, 2, 8, 0, 5)), dailyCase(new Date(2026, 2, 8, 23, 59)));
assert.equal(week[0], dailyCase(new Date(2026, 2, 6 + CASES)));
const titles = new Set(),
  jobs = new Set();
for (let seed = 0; seed < CASES; seed++) {
  const fresh = begin(seed);
  assert.equal(fresh.code, '');
  assert.equal(scene(fresh).who, 'Vesper');
  const path = good(seed) + '000';
  const kinds = ['post', 'lunch', 'files', 'agenda', 'gossip', 'phone', 'pressure', 'vote'];
  for (const [turn, kind] of kinds.entries()) {
    const beat = scene(replay(seed, path.slice(0, turn)));
    assert.equal(beat.kind, kind);
    assert(beat.line.length < 110);
    assert(beat.aside.length < 85);
  }
  const files = scene(replay(seed, path.slice(0, 2))).options;
  assert.deepEqual(
    files.filter((f) => f.proof).map((f) => f.title),
    ['Miwl · ' + originalTime(fresh)],
  );
  assert.equal(scene(replay(seed, path.slice(0, 10))).kind, 'mirror');
  assert.equal(linkFor(fresh), null);
  assert.equal(grade(fresh), null);
  assert.equal(answer(fresh, -1), null);
  assert.equal(answer(fresh, 3), null);
  assert.equal(answer(fresh, '1'), null);
  const first = answer(fresh, 1);
  assert.equal(fresh.code, '');
  assert.equal(first.receipt, true);
  const calendar = scene(replay(seed, good(seed).slice(0, 3)));
  assert.deepEqual(
    calendar.options.map((o) => o.duration),
    [0, 15, 15, 30, 30, 45, 45, 60],
  );
  assert.equal(calendar.options[7].minutes, 30);
  const privateChat = scene(replay(seed, good(seed).slice(0, 6)));
  assert.equal(privateChat.who, 'Ren');
  assert.match(privateChat.channel, seed < 3 ? /bribe/ : /threat/);
  for (const code of [good(seed), good(seed, 1), '01000012', '01171111', '00002102', '11250002']) {
    const s = replay(seed, code);
    assert(s);
    assert.equal(scene(s).options.length, 3);
    for (let route = 0; route < 3; route++)
      for (let deal = 0; deal < 3; deal++)
        for (let last = 0; last < 3; last++) {
          const n = answer(answer(answer(s, route), deal), last);
          assert.equal(n.code.length, FINISH);
          assert.equal(answer(n, 0), null);
          assert.equal(scene(n), undefined);
          assert.deepEqual(challenger(linkFor(n)), n);
          const result = grade(n);
          assert(result.score >= 0 && result.score <= 100);
          assert(result.wellbeing >= 0 && result.wellbeing <= 100);
          assert.equal(result.betrayals, Number(s.betrayed));
          assert.equal(last === 1, result.title === 'Vesper 2.0');
          jobs.add(result.job);
          titles.add(result.title);
        }
  }
  const win = replay(seed, good(seed) + '100');
  assert.equal(grade(win).hike, 35);
  assert.equal(grade(win).job, 'Team lead');
  assert.equal(grade(win).friends, 2);
  assert.equal(grade(win).betrayals, 0);
  const lose = replay(seed, '01000012101');
  assert(lose.betrayed && !lose.credit);
  assert(grade(win).score > grade(lose).score);
  const link = makeReport(root, win);
  assert.equal(link.url, root + linkFor(win));
  assert.equal(link.score, grade(win).score);
  assert.match(link.text, /Miwl – Survive Corporate Life/);
  assert.match(link.text, /Ren backed me up/);
  assert.match(makeReport(root, lose).text, /Rue sided with him/);
  assert.equal(firstDifference(win, win), null);
  assert.equal(firstDifference(win, lose).turn, 1);
  assert.equal(firstDifference(win, replay((seed + 1) % CASES, win.code)), null);
  const clearAgenda = replay(seed, win.code.slice(0, 3) + '0' + win.code.slice(4));
  const split = firstDifference(win, clearAgenda);
  assert.equal(split.turn, 4);
  assert.match(split.me, /Cover a call.*demo/);
  assert.equal(split.friend, 'Keep the slot free');
  const sameTillBoss = replay(seed, win.code.slice(0, -1) + '1');
  assert.equal(firstDifference(win, sameTillBoss).turn, 11);
  const qrCode = qr(0, 'M');
  qrCode.addData(link.url);
  qrCode.make();
  assert(qrCode.getModuleCount() > 20);
}
assert(jobs.size >= 7);
assert(titles.size >= 6);
for (const hash of [
  '#survival',
  '#survival/v3/3/11231201100',
  '#survival/v1/3/11231201',
  '#survival/v2/3/112312010',
  '#survival/v1/3/112312011000',
  '#survival/v1/6/01231201100',
  '#survival/v1/0/01231201100?name=X',
  '#survival/v1/0/01831201100',
  '#survival/v1/0/07231201100',
  '#survival/v1/0/-1231201100',
  null,
])
  assert.equal(challenger(hash), null);
for (const invalid of [
  [6, ''],
  [null, ''],
  [0, '2#'],
  [0, '07'],
  [2, '012345678901'],
  [2, [0, 1]],
])
  assert.equal(replay(...invalid), null);

// Play the real morning twice, rehydrating after each decision. Trust and
// money are awarded once. A different future can't rewrite the actual week.
for (const friend of [0, 1]) {
  const storage = store();
  let m = new City(storage);
  m.routine.firstMorning();
  assert(m.firstShift.due);
  m.firstShift.see();
  assert(!m.firstShift.due);
  const seed = m.firstShift.state.seed;
  const ally = friend === 0 ? 11 : 0;
  const code = good(seed, friend);
  for (const digit of code.slice(0, 6)) {
    assert(m.firstShift.choose(Number(digit)));
    const snap = m.firstShift.snapshot();
    const trust = m.people.roster.get(ally).trust;
    m = new City(storage);
    assert.deepEqual(m.firstShift.snapshot(), snap);
    assert.equal(m.firstShift.interrupted, [1, 2, 4, 5].includes(snap.code.length));
    assert.equal(m.people.roster.get(ally).trust, trust);
    if (snap.code.length === 3) {
      assert.equal(m.after.guestId, ally);
      m.routine.done = 7;
      assert(m.firstShift.due);
      m.firstShift.see();
    }
  }
  assert(!m.firstShift.due);
  assert.equal(m.wallet.balance, 0);
  m.enter(m.shuttle.site);
  assert.equal(m.plots.sofa[0].staffId, ally);
  assert.equal(m.plots.sofa[1].boss, 'vesper');
  assert.match(m.plots.instruction[0], /Vesper/);
  Object.assign(m.office.p, { x: 3.4, z: 4 });
  assert.equal(m.action, 'Confront');
  assert(m.plots.inspect());
  assert(m.events.some((e) => e[0] === 'inspectFirstDay'));
  m.firstShift.see();
  assert(m.firstShift.choose(0));
  assert(m.firstShift.choose(1));
  assert.equal(m.wallet.balance, 1500);
  assert.equal(careerFacts(m).friends, 2);
  const friends = m.people.snapshot();
  const actual = careerFacts(m);
  for (const n of [2, 0, 1]) m.firstShift.choose(n);
  assert.equal(m.firstShift.choose(0), false);
  assert.equal(grade(m.firstShift.state).title, 'Vesper 2.0');
  const restored = new City(storage);
  assert.deepEqual(restored.people.snapshot(), friends);
  assert.deepEqual(careerFacts(restored), actual);
  assert.equal(restored.wallet.balance, 1500);
  assert.equal(restored.firstShift.witness.id, ally);
  assert.match(restored.shuttle.talk.detail, /topped up your turbo/);
  assert.match(restored.shuttle.talk.quote, [/midnight bookings/, /42 names/, /double fares/][seed % 3]);
  assert.equal(restored.shuttle.fuelBonus, 1);
  restored.after.trust(restored.firstShift.witness, -4);
  assert.equal(restored.shuttle.fuelBonus, 0);
  assert.equal(restored.firstShift.active, false);
  assert.equal(restored.firstShift.state.code, code + '201');
  assert.equal(
    makeReport(root, restored.firstShift.state, actual).url,
    root + linkFor(restored.firstShift.state),
  );
}
{
  const storage = store(),
    m = new City(storage);
  for (const d of '01000012') m.firstShift.choose(Number(d));
  assert.equal(m.wallet.balance, 0);
  assert.equal(careerFacts(m).betrayals, 1);
  assert.equal(careerFacts(new City(storage)).betrayals, 1);
  const raw = JSON.parse(storage.getItem(CITY_SAVE));
  raw.firstShift = { code: '02223330555', seed: 1, v: 1, bonus: 3000 };
  storage.setItem(CITY_SAVE, JSON.stringify(raw));
  const restored = new City(storage);
  assert.equal(restored.firstShift.state, null);
  assert.equal(restored.wallet.balance, 0);
}
for (const won of [true, false]) {
  const m = start(won);
  assert.equal(m.firstShift.state, null);
  const facts = careerFacts(m);
  assert.equal(facts.appraisal, (won ? 'Miwl' : 'Vesper') + ' got the job');
  assert.equal(facts.week, won ? 27000 : 18000);
  assert.equal(makeReport(root, null, facts).url, root + '#survival');
}
{
  const m = new City(store());
  const run = replay(3, good(3, 1) + '100');
  assert(!m.firstShift.continueFrom({ ...run, code: '33333333333' }));
  assert(m.firstShift.continueFrom(run));
  assert.equal(m.wallet.balance, 1500);
  assert.equal(m.after.guestId, 0);
  assert.equal(m.wallet.role, 'Analyst');
  const old = new City(m.storage);
  assert(!old.firstShift.continueFrom(replay(0, '00000000000')));
  assert.deepEqual(old.firstShift.state, run);
  assert.equal(old.wallet.balance, 1500);
}
console.log(
  'Six first-day cases, lobby confrontation, witness turns, pay, career saves and replayable survival reports passed.',
);
// Enumerate combinations by their meaning, including the three file types.
// A single sequence of moves must never beat all six offices. The same
// sequence on a friend's link must still give exactly the same outcome.
{
  const types = Array.from({ length: CASES }, () => new Set());
  const outcomes = Array.from({ length: CASES }, () => [0, 0, 0]);
  const routes = new Map();
  const printouts = new Set(),
    titlesSeen = new Map(),
    quotes = new Set();
  let count = 0,
    denied = 0,
    accepted = 0;
  function visit(s, actions) {
    if (s.code.length === 8) {
      count++;
      const move = Number(s.code[7]);
      const verdict = !!s.credit;
      if (s.proof && move === 0) {
        if (verdict) accepted++;
        else denied++;
      }
      if (verdict) {
        outcomes[s.seed][move]++;
        routes.set(actions, (routes.get(actions) || 0) + 1);
      }
      const result = grade(s);
      types[s.seed].add(result.title);
      titlesSeen.set(result.title, (titlesSeen.get(result.title) ?? 0) + 1);
      quotes.add(result.quote);
      const ticket = makeReport(root, s);
      assert.equal(ticket.moves.length, 2);
      const detail = ticket.moves.join(' / ');
      assert(!detail.includes('undefined'));
      assert(!printouts.has(detail), 'Two reports share the same moves ' + detail);
      printouts.add(detail);
      assert.equal(ticket.score, result.score);
      return;
    }
    const beat = scene(s);
    for (const [index, opt] of beat.options.entries()) {
      const semantic =
        beat.kind === 'files'
          ? opt.proof
            ? 'P'
            : opt.title.startsWith('Vesper')
              ? 'V'
              : 'C'
          : String(index);
      visit(answer(s, index), actions + semantic);
    }
  }
  for (let seed = 0; seed < CASES; seed++) {
    visit(begin(seed), '');
    const morning = replay(seed, good(seed));
    assert.deepEqual(challenger(linkFor(morning)), morning);
    assert.match(linkFor(morning), /^#survival\/v2\//);
    assert.equal(morning.credit, true);
    assert.equal(review(morning).demo, true);
    assert(types[seed].size >= 6);
    assert(outcomes[seed].every((value) => value > 0));
    const card = makeReport(root, morning);
    assert(card.today && card.url.endsWith(morning.code) && card.text.includes(card.quote));
    const first = replay(seed, '10', 1);
    const original = scene(first).options.findIndex((o) => o.proof);
    const legacy = replay(seed, '10' + original + '00000100', 1);
    assert.equal(legacy.credit, true);
    assert.equal(originalTime(first), '06:12');
    assert.equal(trustNeeded(first), 2);
    assert.match(linkFor(legacy), /^#survival\/v1\//);
    assert.deepEqual(challenger(linkFor(legacy)), legacy);
    const m = new City(store());
    assert(m.firstShift.continueFrom(legacy));
    assert.equal(m.firstShift.snapshot().v, 1);
    assert.equal(m.firstShift.bonus, 1500);
    const save = store();
    const old = new City(save);
    old.firstShift.state = legacy;
    old.save();
    assert.deepEqual(new City(save).firstShift.state, legacy);
  }
  assert.equal(count, 69984);
  assert.equal(printouts.size, count);
  assert(titlesSeen.size >= 30 && quotes.size >= 60);
  assert(Math.max(...titlesSeen.values()) < count * 0.15);
  console.log(
    printouts.size,
    'distinct printed paths,',
    titlesSeen.size,
    'titles,',
    quotes.size,
    'punchlines.',
  );
  const pair = ['00021020', '10102212'].map((code) => makeReport(root, replay(0, code)));
  assert.equal(pair[0].score, pair[1].score);
  assert.notDeepEqual(pair[0].moves, pair[1].moves);
  assert.notEqual(pair[0].quote, pair[1].quote);
  const endings = new Set();
  for (let a = 0; a < 3; a++)
    for (let b = 0; b < 3; b++)
      for (let c = 0; c < 3; c++) {
        const run = replay(0, '00271200' + a + b + c);
        const report = makeReport(root, run);
        endings.add(report.moves[2]);
        assert.equal(report.score, grade(challenger(linkFor(run))).score);
      }
  assert.equal(endings.size, 27);
  assert(denied > 0 && accepted > 0);
  assert(Math.max(...routes.values()) < CASES);
  console.log(
    count +
      ' day-one routes. Original + evidence won ' +
      accepted +
      ' and lost ' +
      denied +
      '. No universal winning sequence.',
  );
}
