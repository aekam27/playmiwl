import { node, photo } from './office-elements.mjs';
import { tactic, requiredTrust, stands } from './pressure.mjs';

const $ = (id) => document.getElementById(id);
const signed = (n) => (n > 0 ? '+' + n : String(n).replace('-', '−'));

function card(m, pressure, entry, choose) {
  const row = pressure.preview(entry),
    t = tactic(row),
    person = pressure.person(row);
  const loyal = stands(row),
    done = pressure.closed;
  const pane = node('section', null, 'pressureCard');
  pane.dataset.outcome = loyal ? 'stood' : 'risk';
  const head = node('header');
  const portrait = node('i', null, 'instigator');
  portrait.dataset.name = t.boss;
  portrait.setAttribute('aria-hidden', 'true');
  const name = node('div');
  name.append(node('small', t.name + ' · ' + t.type), node('b', t.price));
  head.append(portrait, name);
  const friend = node('section', null, 'pressureFriend');
  const line = node('div');
  const label = done
    ? loyal
      ? 'Stood by Miwl'
      : row.again
        ? 'Betrayed Miwl again'
        : 'Changed sides'
    : loyal
      ? 'Will stand firm'
      : row.again
        ? 'May turn again'
        : 'Wavering';
  line.append(
    node('b', person.name + ' · ' + label),
    node('q', done ? (loyal ? t.loyal : t.turned) : row.backed ? t.reply : t.doubt),
  );
  friend.append(photo(person), line);
  const bar = node('section', null, 'loyalty');
  const meter = node('span');
  meter.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= 4; i++) {
    const seg = node('i');
    if (row.trust >= i) seg.className = 'earned';
    else if (row.backed && row.trust + 1 === i) seg.className = 'extra';
    if (i === requiredTrust(row)) seg.classList.add('threshold');
    meter.append(seg);
  }
  bar.append(
    meter,
    node(
      'b',
      'Trust ' +
        signed(row.trust) +
        (row.backed ? ' +1 backup' : '') +
        '  /  ' +
        requiredTrust(row) +
        ' needed',
    ),
  );
  pane.append(head, node('q', t.offer, 'villainPitch'), friend, bar);
  if (!done && !pressure.backed && choose) {
    const help = node('button', t.help + '  →');
    help.id = 'backFriend' + row.id;
    help.onclick = () => choose(entry);
    pane.append(help);
  }
  return pane;
}
export function openPressure(m, { enter, updated } = {}) {
  const pressure = m.story.pressure;
  if (!pressure?.rows.length) return;
  const dialog = $('caseDialog'),
    body = $('caseBody'),
    close = $('caseClose');
  pressure.read();
  const draw = () => {
    const done = pressure.closed;
    dialog.dataset.phase = 'pressure';
    $('caseLabel').textContent =
      (pressure.period ? 'Review ' + pressure.period : 'Head of Delivery') +
      '  /  ' +
      (done ? 'On the record' : 'Before the vote');
    $('caseTitle').textContent = done
      ? 'Who stood by you?'
      : enter
        ? 'The panel is waiting'
        : 'Behind closed doors';
    body.replaceChildren();
    const info = done
      ? 'These statements went to the panel. Anyone who switched sides now counts as a critic.'
      : pressure.backed
        ? 'You stood up for ' +
          pressure.person(pressure.backed).first +
          '. Friendship is checked when you take your seat.'
        : 'Back one friend for +1 against the pressure. Friends below the mark will switch sides when you sit down.';
    const status = node('p', info, 'pressureGuide');
    status.setAttribute('role', 'status');
    body.append(status);
    const grid = node('section', null, 'pressureGrid');
    const choose = (row) => {
      if (!pressure.back(row.id)) return;
      updated?.();
      draw();
      if (enter) body.lastElementChild.focus({ preventScroll: true });
    };
    for (const row of pressure.rows) grid.append(card(m, pressure, row, choose));
    body.append(grid);
    if (enter) {
      const start = node('button', pressure.backed ? 'Take my seat  →' : 'Let them decide · Take my seat  →');
      start.id = 'startAppraisal';
      start.onclick = () => {
        dialog.close();
        enter();
      };
      body.append(start);
    }
    close.textContent = done
      ? 'Close statements'
      : enter
        ? 'Stay outside'
        : pressure.backed
          ? 'Got it'
          : 'Decide later';
    dialog.scrollTop = 0;
  };
  draw();
  close.onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function verdict(pressure, row) {
  return (
    pressure.person(row).first +
    (stands(row) ? ' stood firm' : row.again ? ' turned again' : ' switched sides')
  );
}
export function pressureChat(m, area, updated) {
  const pressure = m.story.pressure;
  if (!pressure?.rows.length) return;
  const row = pressure.rows.find((r) => !stands(pressure.preview(r))) ?? pressure.rows[0];
  const b = node('button', null, 'privateTip pressureTip');
  const label = node('span');
  const last = pressure.closed;
  const heading = last
    ? 'Appraisal · Witness statements'
    : pressure.backed
      ? 'Before the vote · Backed ' + pressure.person(pressure.backed).first
      : 'Before the vote · Private';
  label.append(
    node('small', heading),
    node(
      'strong',
      last
        ? pressure.rows.map((r) => verdict(pressure, r)).join(' · ')
        : pressure.rows
            .map(
              (r) =>
                tactic(r).name +
                (tactic(r).type === 'Bribe' ? ' offered a bribe to ' : ' threatened ') +
                pressure.person(r).first,
            )
            .join(' · '),
    ),
  );
  b.id = 'reviewWarnings';
  b.append(photo(pressure.person(row)), label, node('b', '›'));
  b.onclick = () => openPressure(m, { updated });
  area.append(b);
}
export function pressureAtMeeting(m, talk) {
  const p = m.story.pressure;
  const button = $('meetingPressure');
  button.hidden = !talk || !p?.closed || !p.rows.length;
  if (button.hidden) return;
  button.replaceChildren();
  for (const row of p.rows) {
    const label = node('span', verdict(p, row));
    label.dataset.stance = stands(row) ? 'friend' : 'gossip';
    button.append(photo(p.person(row)), label);
  }
  button.append(node('b', '›'));
  button.onclick = () => openPressure(m);
  const r = m.office;
  if (m.story.done || r.debate) return;
  const rows = p.rows.filter((row) => !p.person(row).fired);
  if (!rows.length) return;
  const docket = rows.map((row) => ({ members: [p.person(row)], ids: [row.id], positive: stands(row) }));
  const active = Math.max(
    0,
    docket.findIndex((group) => !group.positive),
  );
  r.debate = {
    docket,
    active,
    index: 0,
    speaker: docket[active].members[0],
    due: Infinity,
    size: rows.length,
  };
}
