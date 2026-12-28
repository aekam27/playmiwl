import { groupNotes } from './alliance-ui.mjs';
import { crew, jobs } from './career.mjs';

const $ = (id) => document.getElementById(id);
function node(tag, text) {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  return n;
}
function stats(s, container) {
  const bar = node('section');
  bar.className = 'shiftStats';
  const metric = (label, value, tone = '') => {
    const group = node('section');
    group.className = tone;
    group.append(node('small', label), node('b', value));
    bar.append(group);
  };
  if (s.lead) {
    const { checked, morale, double } = s.staffing;
    metric('Verified', checked + ' / 12', checked === 12 ? 'safe' : '');
    metric('Morale', morale + ' / 5', morale <= 1 ? 'risk' : 'safe');
    metric('Extra jobs', double, double ? 'risk' : '');
  } else {
    const e = s.evidence;
    metric('Records', s.pins.length + ' / 2');
    metric('File', s.fileStatus, s.sealed ? 'safe' : s.leaked ? 'risk' : '');
    if (s.filed) metric('Case', e.strong ? 'Strong' : 'Thin', e.strong ? 'safe' : 'risk');
    else metric('Witness', e.witness ? 'Yes' : 'None', e.witness ? 'safe' : '');
  }
  container.replaceChildren(bar);
}

function rota(s, pick) {
  const board = node('section');
  board.className = 'rota';
  board.append(node('small', 'Assign to →'));
  for (const [i, name] of crew.entries()) {
    const column = node('section');
    const photo = node('i');
    photo.className = 'badgePhoto';
    if (i === 1) photo.classList.add('pipBadge');
    else photo.style.setProperty('--portrait', i === 0 ? '0%' : '16.6667%');
    column.append(photo, node('strong', name), node('span', ['Payroll', 'Testing', 'Support'][i]));
    board.append(column);
  }
  for (const [j, task] of jobs.entries()) {
    const label = node('b', task);
    if (j === s.plan.indexOf(null)) label.className = 'upNext';
    board.append(label);
    for (const [i, name] of crew.entries()) {
      const selected = s.plan[j] === i;
      const btn = node('button', selected ? '✓' : i === j ? '+2' : '·');
      btn.dataset.job = j;
      btn.dataset.owner = i;
      btn.setAttribute('aria-pressed', String(selected));
      btn.setAttribute('aria-label', task + ' · ' + name + (i === j ? ' · specialist' : ''));
      btn.addEventListener('click', () => pick(i, j));
      board.append(btn);
    }
  }
  const tip = node('span');
  tip.className = 'planInfo';
  tip.textContent = s.completeBoard
    ? crew.map((name, i) => name + ' × ' + s.workload[i]).join('   ·   ')
    : 'Tap a cell or use 1, 2, 3 to assign the next task.';
  board.append(tip);
  return board;
}

function records(s, pick) {
  const list = node('section');
  list.className = 'paperTrail';
  s.exhibits.forEach(([from, line], i) => {
    const b = node('button'),
      body = node('section');
    const checked = s.pins.includes(i);
    b.setAttribute('aria-pressed', String(checked));
    b.dataset.record = i;
    b.disabled = !checked && s.completeBoard;
    body.append(node('b', from), node('span', line));
    b.append(node('kbd', checked ? '✓' : i + 1), body);
    b.addEventListener('click', () => pick(i));
    list.append(b);
  });
  return list;
}

export function careerUI({ getCity, clear }) {
  const section = $('careerWork'),
    submit = $('submitWork'),
    board = $('careerBoard');
  let previous;
  function apply(action) {
    const m = getCity();
    if (!m || m.story !== m.career || !m.career.board || !m.career.dialogue) return;
    clear();
    action(m.career);
    $('city').focus({ preventScroll: true });
  }
  const pick = (i, row) => apply((s) => s.pick(i, row));
  const undo = () => apply((s) => s.undo());
  const commit = () => apply((s) => s.submit());
  $('clearWork').addEventListener('click', undo);
  submit.addEventListener('click', commit);
  function key(k) {
    if (k === 'enter') commit();
    else if (k === 'backspace') undo();
    else pick(Number(k) - 1);
  }
  function draw(m) {
    const s = m.career;
    const visible = m.story === s && !!s.dialogue;
    if (!visible) {
      if (previous !== null) section.hidden = true;
      previous = null;
      return;
    }
    // While seated, only board inputs can change the draft.
    const state = [s.lead, +s.done, s.chapter, ...s.plan, ...s.pins].join('|');
    if (previous === state) return;
    previous = state;
    section.hidden = false;
    section.dataset.kind = s.lead ? 'team' : 'case';
    $('careerActions').hidden = board.hidden = !s.board;
    stats(s, $('careerStats'));
    if (!s.board) return;
    board.replaceChildren(s.lead ? rota(s, pick) : records(s, pick));
    submit.disabled = !s.completeBoard;
    submit.textContent = s.lead ? 'Send assignments' : 'File both records';
  }
  return { draw, key };
}

export function chapterNotes(m) {
  const s = m.career,
    file = $('careerNotes'),
    next = $('nextChapter');
  next.hidden = m.story !== m.review || !m.review.done || !!m.job || !!m.transition || !!m.office?.ride;
  if (!next.hidden) next.textContent = (s.done ? 'Read recap · ' : 'Continue · ') + s.title + ' →';
  file.hidden = m.story !== s;
  if (file.hidden) return;
  $('bookTip').textContent = s.hint;
  $('bookCount').textContent = s.done ? 'Chapter complete · ' + s.title : s.role + ' · ' + s.week.name;
  stats(s, file);
  const list = $('logbook');
  for (const [day, label, line] of s.journal) {
    const row = node('li');
    row.append(node('strong', 'Day ' + (day + 1) + ' · ' + label), line);
    list.append(row);
  }
  if (!s.done && s.board) {
    const draft = s.lead
      ? s.plan.map((p, i) => (p === null ? '' : crew[p] + ' · ' + jobs[i])).filter(Boolean)
      : s.pins.map((i) => s.exhibits[i][0]);
    if (draft.length) {
      const row = node('li');
      row.append(node('strong', 'Draft · not submitted'), draft.join(' / '));
      list.append(row);
    }
  }
  const support = [];
  for (let i = 0; i <= s.chapter; i++) {
    if (s.help & (1 << i)) support.push(s.contacts[i] + ' helped');
    if (s.hall[i] !== null) support.push(s.hallSummary(i));
  }
  if (s.ally) support.push(s.ally.name + ' backs you');
  if (s.critic) support.push(s.critic.name + ' briefed Vesper');
  support.push(...groupNotes(m.people.roster, s.groups, s.sealed));
  if (support.length) {
    const row = node('li');
    row.append(node('strong', 'Around the office'), support.join(' · '));
    list.append(row);
  }
}
