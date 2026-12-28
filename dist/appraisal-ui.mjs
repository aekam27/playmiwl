import { pressureSummary } from './pressure.mjs';
import { groupNotes } from './alliance-ui.mjs';
import { money, salary } from './wallet.mjs';
const $ = (id) => document.getElementById(id);

function node(tag, text) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  return el;
}

// The meeting and the signed record use the same data, including the
// names of the people on each side when the panel voted.
function voteSheet(a, target) {
  const filed = a.result;
  const list = node('ol');
  list.className = 'panelSheet';
  if (target === $('panelVotes') && a.round === 1) list.classList.add('rollCall');
  list.setAttribute('aria-label', filed ? 'Final votes' : 'Current support');
  for (const v of filed?.votes ?? a.ballots) {
    const row = node('li');
    row.dataset.vote = v.yes ? 'yes' : 'no';
    const label = filed ? (v.yes ? 'Miwl' : 'Vesper') : v.yes ? 'Backing you' : 'At risk';
    row.append(node('b', v.name), node('strong', label), node('span', v.reason));
    list.append(row);
  }
  target.append(list);
}

export function progressAtMeeting(m, talk) {
  const a = m.review,
    s = m.story;
  const sheet = $('panelVotes');
  sheet.hidden = !talk || s !== a;
  sheet.replaceChildren();
  if (!sheet.hidden) voteSheet(a, sheet);
  const next = $('followWork');
  if (talk && m.career.done && (s === m.career || (s === m.tenure && s.done))) {
    const t = m.tenure;
    next.hidden = false;
    $('followNote').textContent = t.final?.fired
      ? 'A second chance'
      : t.done
        ? 'Next review · In three weeks'
        : 'Career · ' + t.role;
    $('followMessage').textContent = t.final?.fired
      ? 'Your past reviews and contacts stay on file.'
      : t.done
        ? 'Your next project starts now.'
        : 'Payroll award · ' + money(m.wallet.payroll) + ' once. Reviews are every three weeks.';
    $('followTitle').textContent = t.done && s !== t ? 'View latest review' : t.nextTitle;
    return;
  }
  const after = s === a && a.done && !m.career.done;
  next.hidden = !talk || s.week.page !== 'won' || (a.done && !after);
  if (!next.hidden && after) {
    $('followNote').textContent =
      m.career.role +
      ' · ' +
      money(m.wallet.salary) +
      '/week' +
      (a.result.promoted ? ' · Bonus ' + money(salary[0]) : '');
    $('followMessage').textContent = m.career.message;
    $('followTitle').textContent = 'Continue · ' + m.career.title;
    return;
  }
  if (next.hidden) return;
  $('followNote').textContent = a.ready
    ? 'Promotion panel · Harbour Hall L5'
    : 'Appraisal · ' + a.count + ' of 3 complete';
  $('followMessage').textContent = a.message + ' · First completion ' + money(salary[0]);
  $('followTitle').textContent = a.ready ? 'Track your performance appraisal' : 'Next · ' + a.next.title;
}

function entry(parent, title, line) {
  const item = node('section');
  item.append(node('b', title), node('span', line));
  parent.append(item);
}

export function reviewNotes(m) {
  const a = m.review,
    result = a.result;
  const file = $('reviewFile');
  $('reviewBook').open = m.story === a;
  $('reviewLabel').textContent = result
    ? (m.career.done ? 'First appraisal · ' : 'Head of Delivery · ') + result.winner + ' won ' + result.split
    : 'Performance appraisal · ' + a.count + ' of 3 complete';
  file.replaceChildren();
  if (a.ready) voteSheet(a, file);
  else
    file.append(
      node(
        'p',
        'One Head of Delivery role. Finish the three projects in any order to face Vesper at Harbour Hall.',
      ),
    );
  for (const [i, line] of a.file.entries()) {
    entry(file, m.stories[i].title, line);
  }
  if (a.ready)
    for (const text of groupNotes(m.people.roster, a.groups, a.audited))
      entry(file, result ? 'Signed statements' : 'Office alliances', text);
  if (a.pressure.closed)
    for (const row of a.pressure.rows) entry(file, 'Before the vote', pressureSummary(m.people.roster, row));
  if (a.exhibit !== null)
    entry(
      file,
      'Attached to the review',
      a.exhibit === 0 ? 'Rider petition' : 'Release logs from both fixes',
    );
  if (result) {
    const { friends, critics, reply } = a.record;
    const names = (ids) => ids.map((id) => m.people.roster.get(id).name).join(', ');
    if (friends.length) entry(file, 'Spoke for Miwl', names(friends));
    if (critics.length) entry(file, 'Objected to Miwl', names(critics));
    entry(
      file,
      'Final response',
      reply === 1
        ? 'Challenged Byte with the original logs.'
        : a.witness || a.pip
          ? 'Called ' + (a.witness?.name ?? 'Pip') + ' to testify.'
          : 'Left it to the team.',
    );
  }
  const rules = node('details');
  rules.append(node('summary', 'How to win two votes'));
  entry(
    rules,
    'Operations',
    'Document the shuttle count. Scan a stop, talk to Nia, collect every signature or win an appeal. You can also submit the petition or ask Al in Legal for the minutes.',
  );
  entry(
    rules,
    'Engineering',
    'Get three checks. Earn one each for clearing Pip, keeping both demo credits, fixing both bugs on the first try, attaching the release logs and challenging Byte. A leak blocks this vote unless the panel sees the original thread.',
  );
  entry(
    rules,
    'Team',
    'Two net endorsements win. Up to two friends back you and up to two critics object. Stand up for Pip in two projects for his vote. Calling a supporter adds one endorsement. A joint statement adds one and a joint objection costs one. Check the original logs to overturn the objection.',
  );
  file.append(rules);
  if (m.story !== a) return;
  $('bookDay').textContent = a.title + ' · Harbour Hall';
  $('bookTip').textContent = result ? a.talk.detail : a.hint;
  $('bookCount').textContent = result
    ? 'Final vote · Miwl ' + result.total + ' · Vesper ' + (3 - result.total)
    : 'Harbour Hall · Level 5';
}
