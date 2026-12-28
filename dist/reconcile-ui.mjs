import { node, photo } from './office-elements.mjs';
import { evidenceFor } from './reconcile.mjs';
import { schemes } from './plot-lines.mjs';

const $ = (id) => document.getElementById(id);
const number = (n) => (n > 0 ? '+' + n : String(n).replace('-', '−'));

function choice(id, label, click) {
  const b = node('button', label);
  b.id = id;
  b.onclick = click;
  return b;
}
function speech(p, text, tag) {
  const box = node('section', null, 'caseMessage');
  const lines = node('div');
  lines.append(node('b', p.name + ' · ' + tag), node('q', text));
  box.append(photo(p), lines);
  return box;
}
function exhibits(e, ally) {
  const file = evidenceFor(e);
  const docs = node('div', null, 'caseDocs');
  for (const [tag, copy] of [
    [ally.first + '’s copy', file.copy],
    ['Certified original', file.original],
  ]) {
    const card = node('article');
    card.dataset.collected = 'true';
    card.append(node('small', tag), node('b', file.title), node('p', copy));
    docs.append(card);
  }
  return docs;
}
function message(m, e) {
  const roster = m.people.roster;
  const a = roster.get(e.ally),
    source = roster.get(e.link);
  const box = node('section', null, 'plotLink');
  const head = node('div');
  head.append(photo(a), node('b', a.name + ' · Private group'));
  box.append(
    node('small', 'Forwarded by ' + roster.get(e.target).first),
    head,
    node('q', 'This is payback for ' + source.first + '. ' + evidenceFor(e).order),
  );
  return box;
}
function verdict(m, e) {
  const r = e.repair,
    a = m.people.roster.get(e.ally);
  const box = node('section', null, 'hrNotice');
  const head = node('header'),
    row = node('div'),
    copy = node('div');
  head.append(node('small', 'HR · Retaliation'), node('span', 'Day ' + r.day + ' · ' + r.venue));
  copy.append(
    node('b', a.name),
    node('span', r.order === 'Already dismissed' ? 'Finding added to file' : 'Junior role · No solo vote'),
  );
  row.append(photo(a), copy, node('strong', r.order));
  box.append(head, row);
  return box;
}
export function repairLabel(m, e) {
  const p = m.people.roster.get(e.target),
    a = m.people.roster.get(e.ally);
  if (e.repair?.paused) return 'Resume with ' + p.first;
  switch (e.repair?.stage) {
    case 'asked':
      return 'Get the original for ' + p.first;
    case 'found':
      return 'Show ' + p.first + ' the original';
    case 'witness':
      return p.first + (p.trust >= 2 ? ' will testify against ' + a.first : ' needs to trust you again');
    case 'filed':
      return p.first + ' exposed ' + a.first;
    default:
      return 'Confront ' + p.first;
  }
}
export function openRepair(m, e, mode = 'read', updated) {
  const { fallout, roster } = m.people,
    repair = fallout.repair;
  if (!e?.turned) return;
  const p = roster.get(e.target),
    a = roster.get(e.ally),
    file = evidenceFor(e);
  const dialog = $('caseDialog'),
    body = $('caseBody'),
    close = $('caseClose');
  function draw() {
    const r = e.repair,
      stage = r?.stage;
    const daily = mode === 'daily' && stage === 'witness';
    const show =
      mode === 'reconcile' && stage === 'found' && repair.active === e && m.plots.target === 'reconcile';
    dialog.dataset.phase = show ? 'reunion' : 'repair';
    $('caseLabel').textContent = 'Day ' + e.day + '  /  ' + schemes[e.groups.exposed.kind].title;
    $('caseTitle').textContent =
      stage === 'filed'
        ? 'Retaliation exposed'
        : daily
          ? 'A witness at ' + m.clock.next.title
          : stage === 'witness'
            ? '“I’ll put my name to it.”'
            : show
              ? 'Both sides of the story'
              : stage === 'found'
                ? 'The original is yours'
                : stage === 'asked'
                  ? '“Show me the original.”'
                  : '“You signed against me.”';
    body.replaceChildren();
    close.textContent = 'Back to the city';
    if (stage === 'filed') {
      body.append(
        speech(
          p,
          'I signed because of what ' +
            a.first +
            ' sent me. I’ve handed over the chat and the original. Please put my correction on the record.',
          'Signed statement',
        ),
        message(m, e),
        verdict(m, e),
      );
      close.textContent =
        mode === 'meeting' ? 'Back to the meeting' : mode === 'daily' ? 'Back to today' : 'Close file';
    } else if (!repair.available(e)) {
      body.append(
        node(
          'p',
          p.fired
            ? p.first + ' has left the company.'
            : 'Check the most recent message from ' + p.first + '.',
          'caseNext',
        ),
      );
    } else if (!stage) {
      const note =
        e.reply === 'silence'
          ? 'You never answered.'
          : e.reply === 'public'
            ? 'I asked you to keep it private.'
            : 'You called me, but nobody corrected the group.';
      body.append(
        speech(
          p,
          note + ' Then ' + a.first + ' sent me this. What was I supposed to think?',
          'Trust ' + number(p.trust),
        ),
      );
      body.append(speech(a, file.copy, 'Forwarded excerpt'));
      const replies = node('div', null, 'friendReplies');
      const feedback = node('p', null, 'caseNext');
      feedback.setAttribute('role', 'status');
      if (repair.canTalk)
        replies.append(
          choice('demandRetraction', 'Take your name off that letter. Now.', () => {
            feedback.textContent = p.first + ' · “You can’t order me to trust you. Ask me what happened.”';
          }),
          choice('hearFriend', 'I should’ve listened. Can we check the original together?', () => {
            if (!repair.track(e)) return;
            updated?.();
            draw();
          }),
          feedback,
        );
      else {
        feedback.textContent = 'Finish your current activity or stand up to talk privately.';
        replies.append(feedback);
      }
      body.append(replies);
      close.textContent = 'Give them space';
    } else if (show) {
      body.append(speech(p, file.question, 'At the lobby sofa'), exhibits(e, a));
      const task = node('section', null, 'caseQuestion'),
        feedback = node('p', 'Point to the difference in the two copies.');
      feedback.setAttribute('role', 'status');
      file.answers.forEach((line, i) =>
        task.append(
          choice('explain' + i, line, (event) => {
            if (repair.show(e, i)) {
              updated?.();
              draw();
              return;
            }
            event.currentTarget.classList.add('unsupported');
            feedback.textContent = p.first + ' · “That’s not what this says. Read the original with me.”';
          }),
        ),
      );
      task.append(feedback);
      body.append(task);
      close.textContent = 'Talk later';
    } else if (stage === 'witness') {
      body.append(
        speech(
          p,
          daily
            ? 'I signed the letter. I also saved the chat that shows why.'
            : file.apology + ' They added me to the group after I signed. Look what I found.',
          'Witness',
        ),
      );
      body.append(message(m, e));
      const ready = node('section', null, 'friendVerdict');
      ready.setAttribute('role', 'status');
      ready.append(
        node('small', 'Objection withdrawn'),
        node('b', p.first + ' · Trust ' + number(r.before) + ' → ' + number(r.after)),
      );
      if (daily) {
        ready.append(
          choice('fileDailyTestimony', 'Submit both records with ' + p.first + '  →', () => {
            if (!repair.report(e, true)) return;
            updated?.();
            draw();
          }),
        );
      } else
        ready.append(
          node(
            'span',
            p.trust < 2
              ? 'Rebuild trust to +2 before asking for testimony.'
              : 'Call ' +
                  p.first +
                  ' at a project meeting or appraisal, or open the clock at work to testify at stand-up or handover.',
          ),
        );
      body.append(ready);
      close.textContent = daily ? 'Hold the evidence' : 'Keep the message';
    } else {
      const found = stage === 'found';
      body.append(
        speech(
          p,
          found
            ? 'Meet me by the sofa. Just us. I’ve got the copy ' + a.first + ' sent me.'
            : 'I’ll hear you out. Reception can print a certified copy. Bring it to me.',
          found ? 'Waiting for Miwl' : 'Private message',
        ),
      );
      if (found) body.append(exhibits(e, a));
      const task = node('section', null, 'repairRoute');
      task.append(
        node('small', 'Any office lobby   /   ' + (found ? '2 of 2' : '1 of 2')),
        node('b', found ? 'Sofa on the right  →' : '←  Reception desk on the left'),
        node(
          'span',
          found
            ? 'Walk up to ' + p.first + ' and choose Show proof.'
            : 'Choose Get record at the desk to collect the original.',
        ),
      );
      const tracking = repair.active === e;
      if (repair.canTalk)
        task.append(
          choice('trackRepair', tracking ? 'Pause this conversation' : 'Resume in the lobby', () => {
            if (!repair.track(e, !tracking)) return;
            updated?.();
            draw();
          }),
        );
      body.append(task);
      close.textContent = 'Got it';
    }
    dialog.scrollTop = 0;
    if (dialog.open) close.focus({ preventScroll: true });
  }
  draw();
  close.onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

export function witnessLabel(m, e) {
  const roster = m.people.roster;
  return 'Call ' + roster.get(e.target).first + ' · Expose ' + roster.get(e.ally).first;
}
// Let the witness take the floor in the same 3D room as the other speakers.
// Holding the message hands the floor back without recording a finding.
export function witnessButton(m, panel) {
  const { fallout, roster } = m.people,
    repair = fallout.repair;
  if (!repair.venue(false)) return;
  const witnesses = repair.witnesses;
  if (!witnesses.length) return;
  panel.hidden = false;
  panel.prepend(
    ...witnesses.map((e, i) =>
      choice(i ? 'callWitness' + i : 'callWitness', witnessLabel(m, e) + '  →', () => present(e)),
    ),
  );
  function present(e) {
    if (!repair.canTestify(e) || !repair.venue(false)) return;
    const p = roster.get(e.target),
      ally = roster.get(e.ally);
    m.office.debate = {
      docket: [{ members: [p], positive: true, ids: [p.id] }],
      speaker: p,
      active: 0,
      index: 0,
      size: 1,
      due: Infinity,
    };
    const line = node('section'),
      copy = node('section');
    line.dataset.stance = 'friend';
    copy.append(
      node('b', p.name + ' · On the record'),
      node(
        'q',
        ally.first +
          ' wanted payback for ' +
          roster.get(e.link).first +
          '. I signed after seeing the edited copy. I saved this from our group.',
      ),
    );
    line.append(photo(p), copy);
    const excerpt = node('aside', null, 'witnessExcerpt');
    excerpt.append(node('b', ally.name + ' · Private group'), node('q', evidenceFor(e).order));
    const buttons = node('div', null, 'witnessButtons');
    buttons.append(
      choice('holdTestimony', 'Hold it', () => {
        m.people.alliances.version++;
      }),
      choice('fileTestimony', 'Submit with ' + p.first + '  →', () => {
        if (repair.report(e)) openRepair(m, e, 'meeting');
      }),
    );
    panel.replaceChildren(line, excerpt, buttons);
    buttons.lastElementChild.focus({ preventScroll: true });
    buttons.scrollIntoView({ block: 'nearest' });
  }
}
