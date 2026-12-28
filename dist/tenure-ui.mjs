import { pressureSummary } from './pressure.mjs';
import { groupNotes } from './alliance-ui.mjs';
import { plans, week } from './bills.mjs';
import { money, change } from './wallet.mjs';
import { ranks, impact } from './tenure.mjs';
const $ = (id) => document.getElementById(id);
function node(tag, text, style) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (style) e.className = style;
  return e;
}
function ladder(s) {
  const bar = node('ol', null, 'careerLadder');
  bar.setAttribute('aria-label', 'Career ladder');
  const level = s.final?.fired ? -1 : (s.final?.to ?? s.rank);
  ['Analyst', 'Lead', 'Head', 'Director', 'VP', 'COO', 'CEO'].forEach((short, i) => {
    const slot = node('li', short);
    slot.title = ranks[i];
    slot.setAttribute('aria-label', ranks[i]);
    if (i === level) slot.setAttribute('aria-current', 'step');
    if (i < level) slot.className = 'passed';
    bar.append(slot);
  });
  return bar;
}
function payReview({ pay, gapCost }) {
  const { before, next, bonus, delta, shared, fund } = pay;
  return node(
    'div',
    money(before) +
      ' → ' +
      money(next) +
      ' / week · ' +
      (!next
        ? 'Pay stopped'
        : delta
          ? (delta > 0 ? 'Raise ' : 'Pay cut ') + change(delta)
          : 'Pay unchanged') +
      ' · Bonus ' +
      money(bonus) +
      (shared ? ' · ' + fund + ' ' + money(shared) : '') +
      (gapCost ? ' · 10 unpaid days cost ' + money(gapCost) : ''),
    delta < 0 ? 'payReview loss' : 'payReview',
  );
}
function scorecard(s) {
  const wrap = node('section', null, 'scorecard');
  const heading = node('header');
  const warn = s.done ? s.final.warning : s.warning;
  heading.append(
    node('strong', s.done ? s.role : s.role + ' → ' + s.nextRole),
    node(
      'b',
      warn
        ? 'Final warning'
        : s.done
          ? 'Filed'
          : s.chapter === 3
            ? 'Board vote'
            : 'Week ' + (s.chapter + 1) + ' / 3',
      warn ? 'warn' : '',
    ),
  );
  const metrics = node('section', null, 'shiftStats');
  function meter(label, value, target, risk) {
    const item = node('section', null, risk ? 'risk' : value >= target ? 'safe' : '');
    item.append(node('small', label), node('b', value + ' / ' + target));
    metrics.append(item);
  }
  const { work, trust, risks } = s.score;
  meter('Delivery', work, s.thresholds.work, s.chapter === 3 && work < 3);
  meter('Trust', trust, s.thresholds.trust, trust < 0 || (s.chapter === 3 && trust < 1));
  meter('Misconduct', risks, 2, risks > 0);
  wrap.append(heading, metrics);
  const w = s.city.wallet;
  const absences = s.done ? s.final.absences : s.city.clock.penalty;
  const custody = s.done ? s.final.custody : s.city.clock.custody;
  if (absences)
    wrap.append(
      node(
        'div',
        (custody === 1 ? 'Host covered during custody' : 'Missed meetings') + ' · Trust −' + absences,
        'payReview loss',
      ),
    );
  if (custody === 2) wrap.append(node('div', 'Caught up after custody · Notes delivered', 'payReview'));
  const fights = s.done ? s.final.conduct : s.city.after.pending;
  if (fights)
    wrap.append(
      node(
        'div',
        'HR · ' + fights + ' fight report' + (fights === 1 ? '' : 's') + ' included in misconduct',
        'payReview loss',
      ),
    );
  if (s.done) wrap.append(payReview(s.final));
  if (w.pressure) wrap.append(node('div', w.pressure + ' · Wallet → Bills', 'payReview loss'));
  else if (s.done && s.final.pay.delta < 0)
    wrap.append(node('div', change(w.monthNet) + ' after four weeks of bills', 'payReview'));
  else if (!s.done && s.chapter === 3)
    wrap.append(
      node('div', 'If fired · 10 days without pay cost ' + money(w.bills.forecast(week * 2)), 'payReview'),
    );
  if (!s.done && s.chapter === 0)
    wrap.append(
      node(
        'div',
        'Next payday · ' + money(w.salary) + ' pay − ' + money(w.bills.forecast(week)) + ' bills',
        'payReview',
      ),
    );
  const plan = s.chapter ? s.openingPlan : w.bills.plan;
  if (plan !== 1)
    wrap.append(node('div', plans[plan].impact + ' · Week 1', plan === 0 ? 'payReview loss' : 'payReview'));
  return wrap;
}
function plan(s, adjust) {
  const list = node('section', null, 'dayList');
  const header = node('header');
  header.append(
    node('strong', 'Allocate ' + s.budget + ' workdays' + (s.homeDay ? ' · Home office +1' : '')),
    node('b', s.left ? s.left + ' left' : 'Plan ready'),
  );
  list.append(header);
  const rewards = ['Delivery +3', 'Trust +3', 'Both +1 · Seal records'];
  s.assignment.tasks.forEach((task, i) => {
    const row = node('section', null, 'dayTask');
    const text = node('section');
    const full = s.days[i] === s.costs[i];
    text.append(node('strong', task), node('span', (full ? '✓ ' : '') + rewards[i]));
    row.classList.toggle('funded', full);
    const button = (delta) => {
      const b = node('button', delta > 0 ? '+' : '−');
      b.setAttribute('aria-label', (delta > 0 ? 'Add a day · ' : 'Remove a day · ') + task);
      b.dataset.task = i;
      b.dataset.delta = delta;
      b.disabled = delta > 0 ? !s.left || full : !s.days[i];
      b.addEventListener('click', () => adjust(i, delta));
      return b;
    };
    row.append(text, button(-1), node('b', s.days[i] + ' / ' + s.costs[i]), button(1));
    list.append(row);
  });
  list.append(node('span', 'Fill a row for its reward. Partial work on the first two earns +1 each.'));
  return list;
}
export function tenureUI({ getCity, clear }) {
  const box = $('tenureWork'),
    board = $('sprintBoard'),
    file = $('fileDays');
  let current = null,
    lastPlan,
    lastDay,
    lastBalance;
  function apply(change) {
    const m = getCity();
    if (!m || m.story !== m.tenure || !m.tenure.board || !m.tenure.dialogue) return;
    clear();
    change(m.tenure);
    $('city').focus({ preventScroll: true });
  }
  const adjust = (i, delta) => apply((s) => s.adjust(i, delta));
  const undo = () => apply((s) => s.undo()),
    submit = () => apply((s) => s.submit());
  $('clearDays').addEventListener('click', undo);
  file.addEventListener('click', submit);
  function key(k, shift) {
    if (k === 'enter') submit();
    else if (k === 'backspace') undo();
    else adjust(Number(k) - 1, shift ? -1 : 1);
  }
  function draw(m) {
    const s = m.tenure;
    const scene = m.story === s ? s.dialogue : null;
    const { bills, net } = m.wallet;
    if (scene === current && bills.plan === lastPlan && bills.days === lastDay && net === lastBalance) return;
    current = scene;
    lastPlan = bills.plan;
    lastDay = bills.days;
    lastBalance = net;
    box.hidden = !scene;
    box.classList.toggle('pitch', !!scene && s.chapter === 3 && !s.done);
    if (!scene) return;
    const stats = $('tenureStats');
    stats.replaceChildren(scorecard(s));
    if (s.done) stats.append(ladder(s));
    else if (s.chapter === 3) stats.append(node('aside', s.rules));
    else if (s.score.risks)
      stats.append(node('aside', 'One finding blocks promotion. Two cost you the job.', 'warn'));
    $('sprintActions').hidden = board.hidden = !s.board;
    if (!s.board) return;
    board.replaceChildren(plan(s, adjust));
    file.disabled = !!s.left;
    file.textContent = 'Commit the plan';
  }
  return { draw, key };
}
function history(t, box) {
  const record = node('details', null, 'careerHistory');
  const reviews = t.done ? [...t.records, t.final] : t.records;
  if (!reviews.length) return;
  record.append(node('summary', 'Review history · ' + reviews.length));
  for (const r of reviews.slice().reverse()) {
    const item = node('article');
    const { work, trust, risks } = r.score;
    item.append(
      node('small', 'Weeks ' + (r.number * 3 - 2) + '–' + r.number * 3 + ' · ' + r.title),
      node('strong', r.label),
      node(
        'span',
        ranks[r.from] + ' · ' + work + ' delivery · ' + trust + ' trust · ' + risks + ' misconduct',
      ),
      node('span', r.reason),
      payReview(r),
    );
    if (r.absences) item.append(node('span', 'Missed meetings · Trust −' + r.absences));
    if (r.conduct)
      item.append(node('span', 'HR · ' + r.conduct + ' fight report' + (r.conduct === 1 ? '' : 's')));
    const why = node('details');
    why.append(node('summary', 'Decisions and witnesses'));
    for (const [i, action] of r.decisions.entries()) {
      why.append(node('span', (i < 3 ? 'Week ' + (3 * r.number - 2 + i) : 'Pitch') + ' · ' + action));
    }
    const roster = t.city.people.roster;
    for (const row of r.pressure ?? []) why.append(node('span', pressureSummary(roster, row)));
    for (const text of groupNotes(roster, r.groups, r.sealed)) why.append(node('span', text));
    if (r.ally !== null) why.append(node('span', roster.get(r.ally).name + ' endorsed you.'));
    if (r.critic !== null) why.append(node('span', roster.get(r.critic).name + ' spoke against Miwl.'));
    item.append(why);
    record.append(item);
  }
  box.append(record);
}
export function tenureNotes(m) {
  const s = m.tenure,
    box = $('tenureNotes'),
    next = $('nextPeriod');
  const busy = m.job || m.transition || m.office?.ride;
  const active = m.story === s;
  next.hidden = !!busy || !(active ? s.done : m.story === m.career && m.career.done);
  if (!next.hidden) next.textContent = !active && s.done ? 'View latest review →' : s.nextTitle + ' →';
  box.hidden = !active;
  if (!active) return;
  $('bookDay').textContent = 'Career · ' + s.role + ' · ' + s.week.name;
  $('bookTip').textContent = s.hint;
  $('bookCount').textContent = s.done
    ? s.final.label
    : 'Next appraisal · Week ' + s.reviewNo * 3 + ' · The Exchange, L32';
  box.replaceChildren(scorecard(s), ladder(s));
  if (!s.done) box.append(node('aside', s.rules));
  history(s, box);
  const list = $('logbook');
  function add(title, line) {
    const row = node('li');
    row.append(node('strong', title), line);
    list.append(row);
  }
  add(s.title, s.opening);
  const start = s.reviewNo * 3 - 2;
  for (let i = 0; i <= s.chapter; i++) {
    if (i === 1 && (s.filed || s.days.some(Boolean)))
      add(
        'Week ' + (start + i) + ' · ' + (s.filed ? 'Work plan' : 'Draft'),
        s.project.weeks[1].tasks.map((task, j) => task + ' ' + s.days[j] + '/' + s.costs[j]).join(' · '),
      );
    const choice = i === 0 ? s.firstOption : i === 2 ? s.lastOption : null;
    if (choice) add('Week ' + (start + i) + ' · ' + choice[1], impact(choice[0]) + ' · ' + choice[2]);
    if (s.hall[i] !== null) add('In the hallway', s.hallRecord(i));
    if (s.help & (1 << i)) add('Desk support', s.deskRecord(i));
  }
  for (const text of groupNotes(m.people.roster, s.groups, s.sealed)) add('Office alliances', text);
  if (s.ally) add(s.ally.name + ' · Trust +1', 'Backed Miwl’s work.');
  if (s.critic)
    add(
      s.critic.name + (s.sealed ? ' · Leak stopped' : ' · Trust −1'),
      s.sealed ? 'The panel has the originals.' : 'Sent Vesper an edited thread.',
    );
  if (s.done) add('Final pitch', s.final.pitch ? 'Staff feedback · Trust +1' : 'Delivery log · Delivery +1');
}
