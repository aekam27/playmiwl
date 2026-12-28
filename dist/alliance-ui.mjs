import { pressureChat } from './pressure-ui.mjs';
import { officeFallout } from './fallout-ui.mjs';
import { node, photo as badge } from './office-elements.mjs';
import { schemes } from './plot-lines.mjs';
import { casePreview, caseButton } from './plot-ui.mjs';
import { finding } from './plots.mjs';
import { names, sides } from './alliances.mjs';

const $ = (id) => document.getElementById(id);
function stack(roster, ids) {
  const row = node('span', null, 'allianceFaces');
  for (const id of ids) row.append(badge(roster.get(id)));
  return row;
}
const source = { revenge: 'Retaliation', meeting: 'Meeting', car: 'Carpool', chat: 'Office chat' };
export function officeChat(m, updated) {
  const a = m.people.alliances,
    roster = m.people.roster;
  const area = $('allianceContent'),
    issue = a.motion;
  const post = a.today;
  $('allianceLabel').textContent = 'Office chat';
  const investigation = m.plots.current;
  $('allianceCount').textContent =
    investigation && !investigation.exposed && (investigation.tip !== null || investigation.heard)
      ? investigation.mask
        ? 'Case file'
        : 'Private tip'
      : post
        ? 'Your reply'
        : a.open
          ? 'New debate'
          : 'Alliances';
  if (m.people.fallout.notice)
    $('allianceCount').textContent = m.people.fallout.pending ? 'Rumour' : 'New message';
  area.replaceChildren();
  pressureChat(m, area, updated);
  officeFallout(m, area, updated);
  const heading = node('section', null, 'motionTitle');
  heading.append(node('small', 'Day ' + a.day + '   /   Team channel'), node('h3', issue.title));
  area.append(heading);
  const { a: left, b: right } = a.proposal;
  const answer = (i) => {
    if (!a.reply(i)) return;
    updated();
    $('allianceBook').open = true;
    area.querySelector('#allianceResult')?.focus({ preventScroll: true });
    area.querySelector('#allianceResult')?.scrollIntoView({ block: 'nearest' });
  };
  for (const [i, ids] of [left, right].entries()) {
    const p = roster.get(ids[0]),
      row = node('section', null, 'proposal');
    if (post && post.answer !== 2) row.dataset.stance = post.answer === i ? 'friend' : 'gossip';
    const title = node('header');
    title.append(
      stack(roster, ids),
      node('strong', p.name),
      node('span', 'with ' + roster.get(ids[1]).first),
    );
    row.append(title, node('q', issue.lines[i]));
    if (a.open) {
      const b = node('button', 'Back ' + p.first + ' · ' + issue.options[i]);
      b.id = 'backSide' + i;
      b.onclick = () => answer(i);
      row.append(b);
    }
    area.append(row);
  }
  if (a.open) {
    const b = node('button', issue.options[2], 'broker');
    b.id = 'backSide2';
    b.onclick = () => answer(2);
    area.append(
      b,
      node(
        'p',
        'One reply today. Back a side and the other group may challenge you. A compromise sends both groups back to the table.',
      ),
    );
  } else if (post) {
    const result = node('section', null, 'motionResult');
    result.id = 'allianceResult';
    result.tabIndex = -1;
    result.setAttribute('role', 'status');
    result.append(
      node('small', 'Your reply'),
      node('strong', issue.options[post.answer]),
      node('span', issue.close[post.answer]),
    );
    area.append(result);
  } else
    area.append(
      node(
        'p',
        m.clock.off
          ? 'The next debate opens on a workday.'
          : 'Finish your current activity or stand up to reply.',
      ),
    );
  casePreview(m, area);
  if (a.circles.length) {
    area.append(node('h4', 'Who will speak up?'));
    for (const c of a.circles) {
      const active = a.active?.[c.sign > 0 ? 'defend' : 'oppose'] ?? [];
      const live = c.ids.filter((id) => active.includes(id));
      const dissent = c.ids.filter((id) => roster.get(id).trust * c.sign < 0);
      const row = node('section', null, 'officeCircle');
      row.dataset.stance = live.length ? (c.sign > 0 ? 'friend' : 'gossip') : 'neutral';
      const text = node('section');
      text.append(
        node(
          'small',
          source[c.source] +
            ' · ' +
            (live.length ? (c.sign > 0 ? 'Defending Miwl' : 'Challenging Miwl') : 'Sitting out'),
        ),
        node('b', names(roster, c.ids)),
      );
      if (dissent.length) text.append(node('span', names(roster, dissent) + ' won’t sign.'));
      row.append(stack(roster, c.ids), text);
      area.append(row);
    }
    area.append(
      node(
        'p',
        'Two signatures make a joint statement. Only the strongest group on each side gets the floor. Talk to coworkers to change their minds.',
      ),
    );
  } else if (post)
    area.append(
      node(
        'p',
        'No joint statements yet. Listen to your coworkers on the next carpool or weigh in at a meeting.',
      ),
    );
  const done = node('button', 'Return to the city', 'primary');
  done.id = 'allianceResume';
  done.onclick = () => $('closeBook').click();
  area.append(done);
}

export function groupNotes(roster, groups, sealed = false) {
  if (!groups) return [];
  return [
    groups.defend.length && names(roster, groups.defend) + ' signed a joint statement for Miwl (+1).',
    groups.exposed
      ? finding(roster, groups.exposed)
      : groups.oppose.length &&
        names(roster, groups.oppose) +
          (sealed ? ' challenged Miwl. The originals cleared him.' : ' submitted a joint objection (−1).'),
  ].filter(Boolean);
}

// Each member gets the floor, in the order they signed. Never advance
// a player's response or the outcome while testimony is playing.
function argument(m, defend, first, i) {
  const s = m.story;
  const lines =
    s === m.review
      ? [
          [
            'Vesper skipped the rollback. Miwl stayed until checkout worked.',
            first + ' is right. I brought the release log with Miwl’s name on it.',
            'Check my handover notes. Miwl was still on the call.',
          ],
          [
            'Miwl followed orders. We want Vesper’s name on that promotion.',
            'I signed ' + first + '’s objection. Our copy lists Vesper as lead.',
            'The panel should see the version we sent Byte.',
          ],
        ]
      : s === m.tenure
        ? [
            [
              'Our team put Miwl forward together. He stayed through the handover.',
              'I signed too. Miwl made sure the junior staff got credit.',
              'We asked to work with him again next quarter.',
            ],
            [
              'We filed a complaint together. Miwl left out the delays.',
              'I gave ' + first + ' my copy. That deadline changed twice.',
              'Ask the board to read our notes before they vote.',
            ],
          ]
        : s === m.career
          ? [
              [
                'I checked the payroll batch. Miwl followed the right process.',
                'I checked it separately. My numbers match ' + first + '’s.',
                'Both originals are in the file.',
              ],
              [
                'I asked for a recount. There’s a gap in Miwl’s figures.',
                'I signed ' + first + '’s complaint. Vesper has our copy.',
                'We want Payroll to investigate.',
              ],
            ]
          : s.id
            ? [
                [
                  s.demo
                    ? 'Miwl wrote the fix. I tested it myself.'
                    : 'I was on call. Miwl spotted the bad release.',
                  'I sent ' + first + ' the timestamps. They back Miwl up.',
                  'You can put my name on that report too.',
                ],
                [
                  'Miwl’s account doesn’t match our copy of the log.',
                  'I’m with ' + first + '. We took the same screenshot to Byte.',
                  'We want a second review before this ships.',
                ],
              ]
            : [
                [
                  'Miwl’s right. I’ve seen people waiting for that shuttle.',
                  'I was there with ' + first + '. My whole shift will sign.',
                  'I’ll take our list straight to the driver.',
                ],
                [
                  'Our group checked the bookings. We don’t buy Miwl’s story.',
                  first + ' showed me the same empty list. I sent it to Bramble.',
                  'We’re all asking for the shuttle to be cut.',
                ],
              ];
  return lines[defend ? 0 : 1][i];
}

function stake(m, positive) {
  const s = m.story;
  if (!positive && m.plots.here?.exposed) return 'Struck';
  if (s === m.review) return positive ? 'Team +1' : s.audited ? 'Overruled' : 'Team −1';
  if (s === m.tenure || s === m.career) {
    const label = s === m.tenure ? 'Trust' : s.lead ? 'Checks' : 'Evidence';
    return !positive && s.sealed ? 'Blocked' : label + (positive ? ' +1' : ' −1');
  }
  const at = m.people.preview;
  if ([0, 1, 6, 8].includes(at)) return positive ? 'Race help' : 'Rival boost';
  if ([3, 11].includes(at)) return positive ? 'Wider rings' : 'Tighter rings';
  if ([2, 4].includes(at)) return positive ? 'More time' : 'Less time';
  return positive ? 'Defence' : 'Objection';
}

export function coalitionHearing(m, panel, solo) {
  const r = m.office,
    s = m.story,
    groups = m.plots.signed(m.plots.slot);
  if (r) r.debate = null;
  panel.classList.remove('hearing');
  if (!groups || !r?.seated || !s.dialogue || s.done || s.week.page === 'won') return false;
  const show =
    s === m.review
      ? s.round === 1
      : s === m.career
        ? s.chapter === 2
        : s === m.tenure
          ? s.chapter === 3
          : m.people.preview >= 0;
  if (!show) return false;
  const roster = m.people.roster;
  const file = m.plots.here;
  const docket = [];
  for (const side of sides) {
    const ids = groups[side];
    const positive = side === 'defend';
    const other = solo.find((row) => row.kind === (positive ? 'friend' : 'gossip'));
    if (ids.length) {
      const first = roster.get(ids[0]).first;
      const members = ids.map((id) => roster.get(id));
      docket.push({
        positive,
        ids,
        members,
        stake: stake(m, positive),
        lines:
          !positive && file?.exposed
            ? [
                'We withdraw the complaint. The original is right there.',
                'I signed the wrong copy. Strike my name from it.',
                'I’m withdrawing my signature too.',
              ]
            : ids.map(
                (id, i) =>
                  (!positive && file && id === file.ids[0] ? schemes[file.kind].claim : null) ??
                  m.story.pressure?.testimony(id, positive) ??
                  m.people.fallout.testimony(id, positive) ??
                  m.people.alliances.recall(id, i) ??
                  m.rideTalk.testimony(id, positive ? 'friend' : 'gossip') ??
                  argument(m, positive, first, i),
              ),
      });
    } else if (other)
      docket.push({
        positive,
        ids: [other.p.id],
        members: [other.p],
        lines: [
          m.story.pressure?.testimony(other.p.id, positive) ??
            m.people.fallout.testimony(other.p.id, positive) ??
            m.rideTalk.testimony(other.p.id, other.kind) ??
            other.line,
        ],
        stake: positive ? 'Witness' : 'Critic',
      });
  }
  panel.classList.add('hearing');
  panel.hidden = false;
  const nav = node('nav', null, 'camps');
  const floor = node('article', null, 'onFloor');
  const speaker = node('b'),
    quote = node('q'),
    next = node('button');
  next.id = 'nextSpeaker';
  next.title = 'Hear the next coworker';
  floor.setAttribute('aria-live', 'polite');
  floor.setAttribute('aria-atomic', 'true');
  floor.append(speaker, quote, next);
  const size = docket.reduce((sum, side) => sum + side.ids.length, 0);
  const board = (r.debate = { docket, size, active: 0, index: 0, due: 0 });
  const cards = docket.map((party, i) => {
    const tab = node('button');
    tab.dataset.stance = party.positive ? 'friend' : 'gossip';
    tab.append(stack(roster, party.ids), node('span', party.stake));
    tab.title = names(roster, party.ids);
    tab.setAttribute('aria-label', tab.title + ' · ' + party.stake);
    tab.onclick = () => present(i, 0, true);
    nav.append(tab);
    return tab;
  });
  function present(i, k, manual) {
    const side = docket[i];
    board.active = i;
    board.index = k;
    board.speaker = side.members[k];
    const more = k + 1 < side.ids.length;
    const after = more ? i : (i + 1) % docket.length;
    const j = more ? k + 1 : 0;
    board.due = manual || (!more && !after) || m.settings.reduced ? Infinity : m.time + 5.4;
    for (const [n, b] of cards.entries()) b.setAttribute('aria-pressed', String(i === n));
    floor.dataset.stance = cards[i].dataset.stance;
    speaker.textContent =
      board.speaker.name +
      (side.positive ? ' · Defending Miwl' : file?.exposed ? ' · Withdrawing' : ' · Challenging Miwl');
    quote.textContent = side.lines[k];
    next.textContent = 'Hear ' + docket[after].members[j].first + ' →';
    next.onclick = () => present(after, j, true);
    board.advance = () => present(after, j, false);
  }
  panel.append(nav, floor);
  caseButton(m, panel);
  present(file?.exposed ? docket.findIndex((p) => !p.positive) : 0, 0, false);
  return true;
}
