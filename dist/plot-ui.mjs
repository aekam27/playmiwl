import { decision } from './fallout-ui.mjs';
import { node, photo } from './office-elements.mjs';
import { schemes, stations } from './plot-lines.mjs';
import { names } from './alliances.mjs';

const $ = (id) => document.getElementById(id);
const count = (f) => (f.mask === 3 ? 2 : f.mask ? 1 : 0);
const known = (f) => f.tip !== null || f.heard;
function witness(m, f) {
  const friend = m.people.roster.get(f.tip);
  if (friend) return friend;
  return m.people.roster.get(f.ids[0]);
}
function lead(m, f) {
  if (f.exposed) return 'Objection withdrawn';
  if (f.mask === 3) return 'Proof ready';
  if (f.mask) return 'Proof · 1/2';
  if (f.heard) return 'Case file';
  if (f.tip !== null) return witness(m, f).first + ' · Private';
  return 'Lobby whispers';
}
export function caseHud(m) {
  const r = m.office,
    f = r && !r.seated && !r.ride && !m.people.current && m.plots.here;
  const b = $('plotBadge');
  const { fallout } = m.people;
  const repair = fallout.repair.reminder;
  const revenge = fallout.notice ?? repair;
  const pressure = m.story.pressure;
  const show =
    (revenge || pressure?.pending) &&
    !r?.seated &&
    !r?.ride &&
    !m.routine.locked &&
    !m.job &&
    !m.story.race &&
    !m.people.current &&
    !m.story.floor &&
    !m.story.inHearing &&
    m.mode === 'walk';
  if (show && (!r?.upper || !f || f.exposed)) {
    if (!revenge && pressure.pending && !pressure.backed) {
      b.hidden = false;
      const label = pressure.seen ? 'Before voting' : 'Under pressure';
      if ($('plotLead').textContent !== label) $('plotLead').textContent = label;
      if (b.dataset.state !== 'pressure') b.dataset.state = 'pressure';
      return;
    }
  }
  if (show && revenge && (!r?.upper || !f || f.exposed)) {
    const follow = revenge === repair && !revenge.unread;
    const label = follow
      ? revenge.repair
        ? revenge.repair.stage === 'asked'
          ? 'Get record'
          : 'Show proof'
        : 'Talk to ' + m.people.roster.get(revenge.target).first
      : m.people.roster.get(revenge.target).first + (revenge.reply ? ' · Update' : ' · Rumour');
    b.hidden = false;
    if ($('plotLead').textContent !== label) $('plotLead').textContent = label;
    const state = follow ? 'repair' : 'revenge';
    if (b.dataset.state !== state) b.dataset.state = state;
    return;
  }
  b.hidden = !f || f.exposed;
  if (b.hidden) return;
  const label = lead(m, f);
  if ($('plotLead').textContent !== label) $('plotLead').textContent = label;
  const state = f.mask === 3 ? 'ready' : 'pending';
  if (b.dataset.state !== state) b.dataset.state = state;
}

// The warning stays private. The public record contains the documents and
// the names of the people who changed them, never the informant.
export function casePreview(m, area) {
  const f = m.plots.current;
  if (!f) return;
  const s = schemes[f.kind],
    b = node('button', null, 'privateTip');
  b.id = 'readTip';
  const label = node('span');
  label.append(
    node('small', lead(m, f)),
    node(
      'strong',
      f.exposed
        ? s.title
        : f.mask
          ? 'Review the evidence'
          : known(f)
            ? s.warning
            : 'Something’s going on by the sofa in reception.',
    ),
  );
  if (known(f)) b.append(photo(witness(m, f)));
  b.append(label, node('b', '›'));
  b.onclick = () => openCase(m);
  area.append(b);
}
export function caseButton(m, panel) {
  const f = m.plots.here;
  if (!f || !m.plots.canPresent()) return;
  const button = node('button');
  button.id = 'presentProof';
  button.dataset.state = f.exposed ? 'cleared' : f.mask === 3 ? 'ready' : 'pending';
  const title = f.exposed
    ? 'Objection struck'
    : f.mask === 3
      ? 'Present evidence'
      : known(f)
        ? 'Review tip'
        : 'Check the complaint';
  button.append(
    node('b', title),
    node('span', f.exposed ? 'On record ✓' : f.mask === 3 ? '2 of 2  →' : count(f) + ' of 2  →'),
  );
  button.onclick = () => openCase(m, 'meeting');
  panel.append(button);
}
function direction(m, f) {
  const { building, floor } = m.story.site;
  if (f.exposed) return 'The chair has withdrawn the objection. Your other replies are still available.';
  if (!known(f))
    return 'At ' + building + ', move right toward the lobby sofa and use Listen before you take the lift.';
  if (f.mask === 3)
    return m.plots.canPresent()
      ? 'Present these records before you choose a reply.'
      : 'At ' +
          building +
          ', take your seat on L' +
          floor +
          ' and present both records when the group speaks.';
  const where =
    f.mask === 1
      ? 'the archive on the right'
      : f.mask === 2
        ? 'the print tray on the left'
        : 'the print tray on the left and the archive on the right';
  return (
    (m.office?.seated ? 'Stand up before answering. ' : '') +
    building +
    ' · L' +
    floor +
    ' — check ' +
    where +
    ' next to the lift. Use E or tap the action.'
  );
}
function documents(f, s) {
  const section = node('section', null, 'caseDocs');
  for (const [i, p] of stations.entries()) {
    const collected = !!(f.mask & (1 << i));
    const item = node('article');
    item.dataset.collected = String(collected);
    item.append(node('small', (collected ? '✓  ' : '0' + (i + 1) + '   /   ') + p.label));
    if (collected) {
      const [caption, title, text] = s.documents[i];
      item.append(node('span', caption), node('b', title), node('p', text));
    } else
      item.append(
        node('b', 'Record missing'),
        node('span', p.side === 'left' ? 'Left cubicle' : 'Right cubicle'),
      );
    section.append(item);
  }
  return section;
}
export function openCase(m, mode = 'read', onFiled) {
  const f = m.plots.current;
  if (!f) return;
  const box = $('caseDialog'),
    body = $('caseBody'),
    s = schemes[f.kind],
    roster = m.people.roster;
  const suspects = names(roster, f.ids),
    daily = mode === 'daily';
  const canFile = mode !== 'read' && m.plots.canPresent(daily);
  const close = $('caseClose');
  function render() {
    box.dataset.phase = f.exposed ? 'resolved' : canFile ? 'floor' : 'file';
    $('caseLabel').textContent = f.exposed
      ? 'On the record'
      : canFile
        ? 'Challenge the objection'
        : 'Private case file';
    $('caseTitle').textContent = known(f) ? s.title : 'A quiet conversation';
    body.replaceChildren();
    if (!f.exposed && f.tip !== null && !(canFile && f.mask === 3)) {
      const p = witness(m, f),
        msg = node('section', null, 'caseMessage');
      const text = node('div');
      text.append(node('b', p.name + ' · Just between us'), node('q', s.warning));
      msg.append(photo(p), text);
      body.append(msg);
    }
    if (f.heard && !f.exposed && !(canFile && f.mask === 3)) {
      const chat = node('section', null, 'caseHuddle');
      chat.append(node('small', 'Overheard in reception'));
      f.ids.forEach((id, i) => {
        const p = roster.get(id),
          line = node('p');
        line.append(node('strong', p.first + '  '), node('q', s.whispers[i]));
        chat.append(line);
      });
      body.append(chat);
    }
    if (known(f) && !f.exposed) {
      const heading = node('div', null, 'caseWho');
      const faces = node('span', null, 'allianceFaces');
      for (const id of f.ids) faces.append(photo(roster.get(id)));
      heading.append(faces, node('strong', suspects), node('small', count(f) + ' / 2 records'));
      body.append(heading, documents(f, s));
    }
    if (f.exposed) {
      const result = node('section', null, 'caseFinding');
      result.setAttribute('role', 'status');
      result.append(
        node('small', 'Objection struck'),
        node('b', s.reason),
        node('q', s.response),
        node('span', roster.get(f.ids[0]).name + ' · On the record'),
      );
      body.append(result);
      const ruling = m.people.fallout.lookup(f, m.plots.slot);
      if (ruling) {
        body.append(decision(m, ruling));
        if (m.people.fallout.pending === ruling)
          body.append(
            node(
              'p',
              roster.get(ruling.target).first +
                ' sent a private message. Check Office chat before your next story meeting.',
              'caseNext',
            ),
          );
      }
      const records = node('details', null, 'caseOriginals');
      records.append(node('summary', 'View both records'), documents(f, s));
      body.append(records);
    } else if (canFile && f.mask === 3) {
      const question = node('section', null, 'caseQuestion');
      question.append(node('h3', s.question));
      const feedback = node('p', 'Choose the contradiction you can prove. Your source stays private.');
      feedback.setAttribute('role', 'status');
      s.options.forEach((line, i) => {
        const b = node('button', line);
        b.id = 'proofAnswer' + i;
        b.onclick = () => {
          if (m.plots.expose(i, daily)) {
            onFiled?.();
            render();
            close.focus({ preventScroll: true });
            close.scrollIntoView({ block: 'nearest' });
            return;
          }
          b.classList.add('unsupported');
          feedback.textContent = 'The chair asks for proof. Check the two records again.';
        };
        question.append(b);
      });
      question.append(feedback);
      body.append(question);
    } else body.append(node('p', direction(m, f), 'caseNext'));
    close.textContent = f.exposed
      ? mode === 'read'
        ? 'Close file'
        : daily
          ? 'Back to today'
          : 'Back to the meeting'
      : canFile && f.mask === 3
        ? 'Keep quiet for now'
        : mode === 'meeting'
          ? 'Back to the meeting'
          : 'Got it';
  }
  render();
  close.onclick = () => box.close();
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
