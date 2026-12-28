import { openRepair, repairLabel } from './reconcile-ui.mjs';
import { node, photo } from './office-elements.mjs';
import { consequence, motive, retaliation, rumour } from './fallout.mjs';
import { schemes } from './plot-lines.mjs';
import { standing } from './relationships.mjs';

const $ = (id) => document.getElementById(id);
const value = (n) => (n > 0 ? '+' + n : String(n).replace('-', '−'));
const action = {
  proof: 'Shared the original',
  private: 'Called privately',
  public: 'Corrected the team chat',
  silence: 'Left it unanswered',
};
export function decision(m, e) {
  const box = node('section', null, 'hrNotice');
  const head = node('header');
  head.append(node('small', 'HR decision'), node('span', 'Day ' + e.day));
  box.append(head);
  for (const [i, id] of e.groups.exposed.ids.entries()) {
    const p = m.people.roster.get(id),
      row = node('div'),
      copy = node('div');
    row.dataset.order = e.orders[i];
    copy.append(node('b', p.name), node('span', consequence(e, i)));
    row.append(photo(p), copy, node('strong', e.orders[i] === 'fired' ? 'Fired' : 'Demoted'));
    box.append(row);
  }
  return box;
}
function outcome(e, p) {
  if (e.turned) return p.first + ' switched sides';
  if (e.after < e.before) return p.first + ' has doubts';
  return p.first + ' stands by you';
}
function recap(e, roster) {
  const p = roster.get(e.target);
  return action[e.reply] + ' · ' + p.first + '’s trust ' + value(e.before) + ' → ' + value(e.after);
}

export function officeFallout(m, area, updated) {
  const { fallout, roster } = m.people;
  if (!fallout.history.length) return;
  const e = fallout.history.at(-1);
  if (e.target !== undefined) {
    const p = roster.get(e.target);
    const button = node('button', null, 'privateTip revengeTip');
    button.id = 'readRevenge';
    const text = node('span');
    text.append(
      node('small', e.repair ? repairLabel(m, e) : e.reply ? outcome(e, p) : p.name + ' · Private message'),
      node(
        'strong',
        e.repair?.stage === 'filed'
          ? 'HR · ' + roster.get(e.ally).name + ' · ' + e.repair.order
          : e.turned && !e.repair
            ? 'Confront ' + p.first + ' about the objection'
            : e.reply
              ? recap(e, roster)
              : rumour(e).claim,
      ),
    );
    button.append(photo(p), text, node('b', '›'));
    button.onclick = () =>
      e.turned && !e.unread ? openRepair(m, e, 'read', updated) : openRevenge(m, e, updated);
    area.append(button);
  }
  const log = node('details', null, 'hrLog');
  const summary = node('summary');
  summary.append(node('b', 'HR decisions'), node('span', String(fallout.history.length)));
  log.append(summary);
  for (const record of [...fallout.history].reverse()) {
    const item = node('section');
    item.append(node('h4', schemes[record.groups.exposed.kind].title), decision(m, record));
    if (record.reply) {
      const review = node('button', recap(record, roster) + '  ›');
      review.onclick = () => openRevenge(m, record, updated);
      item.append(review);
      if (record.repair?.stage === 'filed') {
        const r = record.repair;
        const statement = node('button', repairLabel(m, record) + ' · ' + r.order + '  ›');
        statement.onclick = () => openRepair(m, record);
        item.append(statement);
      }
    }
    log.append(item);
  }
  area.append(log);
}

function speaker(p, text, note) {
  const line = node('section', null, 'caseMessage');
  const copy = node('div');
  copy.append(node('b', p.name + ' · ' + note), node('q', text));
  line.append(photo(p), copy);
  return line;
}
function link(m, e) {
  const roster = m.people.roster,
    a = roster.get(e.ally),
    p = roster.get(e.target);
  const box = node('section', null, 'plotLink');
  const intro = node('div');
  intro.append(photo(a), node('b', a.name + ' ' + motive(e, roster) + '.'));
  box.append(node('small', e.heard ? 'Overheard in reception' : 'Behind the rumour'), intro);
  if (e.heard) {
    const script = rumour(e);
    for (const [person, line] of [
      [a, retaliation(e, roster)],
      [p, script.doubt],
    ]) {
      const text = node('p');
      text.append(node('b', person.first + '  '), node('q', line));
      box.append(text);
    }
  } else
    box.append(node('p', 'To get back at Miwl, ' + a.first + ' told ' + p.first + ' to pull their support.'));
  return box;
}
function result(m, e) {
  const roster = m.people.roster,
    p = roster.get(e.target);
  const box = node('section', null, 'friendVerdict');
  box.setAttribute('role', 'status');
  box.dataset.result = e.after < e.before ? 'loss' : 'win';
  const line =
    e.reply === 'proof'
      ? rumour(e).cleared
      : e.turned
        ? 'I gave you a chance to explain. I’m signing with ' + roster.get(e.ally).first + '.'
        : e.after < e.before
          ? e.reply === 'silence'
            ? 'I waited for your call. I need some space.'
            : p.id % 2
              ? 'I asked you in private. Now the whole team knows.'
              : 'You told me, but everyone else still believes it.'
          : e.reply === 'public'
            ? 'Thank you for clearing that up in front of everyone. I’ll back you.'
            : 'I’m glad you called me first. You still have my support.';
  box.append(
    node('small', action[e.reply]),
    node('q', line),
    node(
      'b',
      p.first + ' · ' + standing(e.after) + '   /   Trust ' + value(e.before) + ' → ' + value(e.after),
    ),
  );
  if (e.reply === 'proof') box.append(node('span', rumour(e).evidence));
  if (e.turned)
    box.append(node('span', p.first + ' joined ' + roster.get(e.ally).first + ' in a joint objection.'));
  return box;
}
export function openRevenge(m, e = m.people.fallout.notice, updated) {
  if (!e || e.target === undefined) return;
  const { fallout, roster } = m.people,
    p = roster.get(e.target),
    script = rumour(e);
  const dialog = $('caseDialog'),
    body = $('caseBody'),
    close = $('caseClose');
  if (e.unread) {
    e.unread = false;
    m.save();
    updated?.();
  }
  function draw() {
    dialog.dataset.phase = 'revenge';
    $('caseLabel').textContent = 'Private message  /  ' + schemes[e.groups.exposed.kind].title;
    $('caseTitle').textContent = e.reply ? outcome(e, p) : e.heard ? 'Caught in the lobby' : '“Can we talk?”';
    body.replaceChildren();
    if (e.heard || e.reply) body.append(link(m, e));
    if (e.reply) {
      body.append(result(m, e));
      if (e.turned && (fallout.repair.available(e) || e.repair?.stage === 'filed')) {
        const b = node('button', repairLabel(m, e) + '  →');
        b.id = 'confrontFriend';
        b.onclick = () => openRepair(m, e, 'read', updated);
        body.append(b);
      }
      close.textContent = 'Done';
    } else {
      if (!e.heard) body.append(speaker(p, script.claim, standing(p.trust) + ' ' + value(p.trust)));
      const answer = node('section', null, 'friendReplies');
      const hint =
        p.id % 2 ? 'Please keep this between us.' : 'Everyone heard it. They need to hear your side too.';
      const cue = node('div');
      if (e.heard) cue.append(photo(p));
      cue.append(node('q', hint));
      answer.append(cue);
      if (fallout.canReply) {
        function option(id, title) {
          const b = node('button', title);
          b.id = 'revenge-' + id;
          b.onclick = () => {
            if (e !== fallout.pending || !fallout.answer(id)) return;
            updated?.();
            draw();
            close.focus({ preventScroll: true });
          };
          answer.append(b);
        }
        if (e.heard) option('proof', script.proof + '  →');
        option('private', 'Call ' + p.first + ' in private');
        option('public', 'Correct the rumour in team chat');
        option('silence', 'Say nothing · Risk losing ' + p.first);
      } else answer.append(node('p', 'Finish your current activity or stand up to reply.'));
      body.append(answer);
      const note = node('div', null, 'replyDeadline');
      if (!e.heard)
        note.append(
          node('b', 'Find out who started it'),
          node(
            'span',
            'Go to the sofa in any office lobby and choose Listen in to unlock a reply with proof.',
          ),
        );
      note.append(
        node(
          'span',
          'Reply before your next story meeting or the end of day ' +
            (e.sent + 1) +
            ', whichever comes first.',
        ),
      );
      body.append(note);
      close.textContent = 'Decide later';
    }
    dialog.scrollTop = 0;
  }
  draw();
  close.onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
}
