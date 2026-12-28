import { signedExposure } from './plots.mjs';
// A circle is a set of people who put their names to the same proposal.
// A colleague may still refuse to speak if Miwl has earned their distrust.
export const motions = [
  {
    title: 'Who gets the launch bonus?',
    recall: [
      [
        'Miwl made sure the night shift got paid. I’ll sign too.',
        'He split our bonus without asking us. Count me against him.',
      ],
      [
        'He fought for our release bonus. I’ll back him on this.',
        'He cut the night shift out of the bonus. We’re objecting.',
      ],
    ],
    lines: [
      'Pip covered three nights. Split it with everyone who was on call.',
      'We had targets. Pay the people who actually shipped the fix.',
    ],
    options: ['Split it across the rota', 'Pay the release team', 'Ask both teams to compare hours'],
    close: [
      'The night crew will put that in writing.',
      'We’ll bring the release log to the meeting.',
      'We’ll hold the payout until we agree.',
    ],
  },
  {
    title: 'The screenshot in the team chat',
    recall: [
      [
        'He got that intern’s name taken down. I trust him.',
        'He had our proof taken down. We want a second opinion.',
      ],
      [
        'Miwl kept the timestamp that proved it. I’ll sign.',
        'He left that intern’s name in the chat. I object too.',
      ],
    ],
    lines: [
      'Take it down. The intern’s name is still visible.',
      'That’s our only proof Byte changed the time. Leave it up.',
    ],
    options: ['Protect the intern', 'Keep the screenshot up', 'Get a copy with the names hidden'],
    close: [
      'We’ve saved a clean copy for HR.',
      'We’ll stand by the timestamp.',
      'We’ve asked for the original log.',
    ],
  },
  {
    title: 'One promotion left',
    recall: [
      [
        'He made mentoring count for once. I’ll sign too.',
        'Our engineer got passed over again. We want a review.',
      ],
      [
        'He got our engineer a fair hearing. I’ll return the favour.',
        'He ignored the work we did training the new hires. I object.',
      ],
    ],
    lines: [
      'The best mentor deserves it. Three new hires are still here because of her.',
      'Our top engineer has been passed over twice. Look at the work.',
    ],
    options: ['Nominate the mentor', 'Nominate the engineer', 'Ask HR to publish the criteria'],
    close: [
      'I’ll ask the new hires to sign.',
      'I’ll pull up the outage report.',
      'No nomination until HR replies.',
    ],
  },
  {
    title: 'Friday night deploy',
    recall: [
      [
        'He kept our weekend free like he promised. I’ll back him.',
        'He made the client wait all weekend. I object too.',
      ],
      [
        'He kept his word to the client. I’ll sign my name.',
        'He gave away our weekend. We’re done covering for him.',
      ],
    ],
    lines: [
      'We promised the support desk a weekend off. Hold the release.',
      'We promised the client a fix. I’ll cover the phones myself.',
    ],
    options: ['Hold until Monday', 'Ship tonight', 'Ask the client for a smaller patch'],
    close: [
      'I’ll send the new schedule.',
      'I’ll take the first call.',
      'We’ll check what can go out safely.',
    ],
  },
  {
    title: 'A friend of the founder',
    recall: [
      [
        'Miwl gave every candidate a chance. I’ll sign too.',
        'The founder’s friend got an interview before us. I object.',
      ],
      [
        'He put internal hires first. We’ll stand up for him.',
        'He put our candidate on hold over a surname. Count me out.',
      ],
    ],
    lines: [
      'Interview them like everybody else. Their surname isn’t their fault.',
      'That vacancy was meant for internal hires. Open it to us first.',
    ],
    options: ['Keep the interview', 'Give staff first refusal', 'Bring in an independent panel'],
    close: [
      'I’ll send the same test to everyone.',
      'We’ll put the opportunity on the staff board.',
      'We’ll sit out the interviews.',
    ],
  },
  {
    title: 'The exit interview',
    recall: [
      [
        'He kept that exit interview private. I’ll vouch for him.',
        'Four people quit. He kept HR in the dark. I object too.',
      ],
      [
        'He told HR why we’re losing people. I’ll sign with you.',
        'He took a private conversation to HR. We can’t trust him.',
      ],
    ],
    lines: [
      'She told us in confidence why she left. Don’t forward it.',
      'Her manager has lost four people. Somebody has to tell HR.',
    ],
    options: ['Keep her confidence', 'Take the pattern to HR', 'Ask her what we can share'],
    close: ['Her messages stay private.', 'We’ll sign the complaint together.', 'We’ll wait for her call.'],
  },
];

const validSign = (n) => n === 1 || n === -1;
const choices = (n) => [0, 1, 2].includes(n);
export const sides = ['defend', 'oppose'];
export function signedGroups(roster, value) {
  if (!value) return null;
  const seen = new Set(),
    groups = {};
  for (const side of sides) {
    const ids = value[side];
    if (!Array.isArray(ids) || ids.length === 1 || ids.length > 3) return null;
    for (const id of ids) {
      if (!roster.has(id) || seen.has(id)) return null;
      seen.add(id);
    }
    groups[side] = [...ids];
  }
  const proof = signedExposure(roster, groups, value.exposed);
  if (proof) groups.exposed = proof;
  return seen.size ? groups : null;
}
export function influence(groups, sealed = false) {
  return Number(!!groups?.defend.length) - Number(!sealed && !groups?.exposed && !!groups?.oppose.length);
}
export function names(roster, ids) {
  const people = ids.map((id) => roster.get(id));
  return people
    .map((p) => (people.some((q) => q !== p && p.first === q.first) ? p.name : p.first))
    .join(' & ');
}

export class Alliances {
  constructor(people) {
    this.people = people;
    this.reset();
  }
  reset() {
    this.circles = [];
    this.minutes = Array(13).fill(null);
    this.post = null;
    this.active = null;
    this.version = 0;
  }
  restore(saved) {
    if (!saved) return;
    const { known, roster } = this.people;
    const valid = (ids) =>
      Array.isArray(ids) &&
      ids.length >= 2 &&
      ids.length <= 3 &&
      new Set(ids).size === ids.length &&
      ids.every((id) => known.has(id));
    const taken = new Set();
    if (Array.isArray(saved.circles))
      for (const c of saved.circles) {
        if (
          !valid(c?.ids) ||
          c.ids.some((id) => roster.get(id).fired) ||
          !validSign(c.sign) ||
          c.ids.some((id) => taken.has(id))
        )
          continue;
        for (const id of c.ids) taken.add(id);
        this.circles.push({
          ids: c.ids,
          sign: c.sign,
          source: ['car', 'meeting', 'chat', 'revenge'].includes(c.source) ? c.source : 'meeting',
        });
      }
    const p = saved.post;
    if (
      p &&
      Number.isSafeInteger(p.day) &&
      p.day > 0 &&
      choices(p.answer) &&
      valid(p.a) &&
      valid(p.b) &&
      !p.a.some((id) => p.b.includes(id))
    )
      this.post = { day: p.day, answer: p.answer, a: p.a, b: p.b };
    if (Array.isArray(saved.minutes))
      this.minutes = this.minutes.map((_, i) => signedGroups(roster, saved.minutes[i]));
  }
  snapshot() {
    return { circles: this.circles, minutes: this.minutes, post: this.post };
  }
  get city() {
    return this.people.city;
  }
  // Resolve once when trust changes, never in the render loop. Only one
  // group per side scores. A newer group wins a tie.
  refresh() {
    this.version++;
    const groups = { defend: [], oppose: [] };
    const weights = { defend: 0, oppose: 0 };
    for (const c of this.circles) {
      const side = c.sign > 0 ? 'defend' : 'oppose';
      const { roster } = this.people;
      const members = c.ids
        .filter((id) => !roster.get(id).fired && roster.get(id).trust * c.sign >= 0)
        .sort((a, b) => Number(roster.get(a).demoted) - Number(roster.get(b).demoted));
      if (members.length < 2 || roster.get(members[0]).demoted) continue;
      const strength = members.reduce(
        (n, id) => n + Math.abs(this.people.roster.get(id).trust),
        members.length * 2,
      );
      if (strength <= weights[side]) continue;
      groups[side] = members;
      weights[side] = strength;
    }
    this.active = weights.defend || weights.oppose ? groups : null;
  }
  get day() {
    return this.city.clock.day;
  }
  get today() {
    return this.post?.day === this.day ? this.post : null;
  }
  get motion() {
    return motions[(this.day - 1) % motions.length];
  }
  get open() {
    const m = this.city;
    return !this.today && !m.job && !m.story.race && !m.office?.seated && !m.clock.off;
  }
  // The two people arguing recruit a colleague each from the actual
  // workplace. A former teammate can switch sides on the next proposal.
  camps(ids) {
    const c = this.city.clock;
    const used = new Set(ids);
    const { roster } = this.people;
    const available = [
      c.host(0).id,
      c.host(1).id,
      11,
      0,
      c.site.id * 32 + 19,
      c.site.id * 32 + 20,
      ...roster.keys(),
    ].filter((id) => !roster.get(id).fired);
    return ids.map((id) => {
      const member =
        available.find((n) => !used.has(n) && n % 2 === id % 2) ?? available.find((n) => !used.has(n));
      used.add(member);
      return [id, member];
    });
  }
  get proposal() {
    const last = this.city.rideTalk.backseat.history.at(-1);
    // Give today's passengers the floor. Between rides, let coworkers
    // Miwl has actually met bring a new question to the channel.
    if (this.today) return this.today;
    const { roster, known } = this.people;
    const eligible = (id) => !roster.get(id).fired && !roster.get(id).demoted;
    const familiar = [...[...known.keys()].reverse(), 11, 0, ...roster.keys()].filter(eligible);
    const ids =
      last && last.day >= this.day - 1 && last.ids.every(eligible)
        ? [...last.ids]
        : [familiar.find((id) => id % 2 === 1) ?? 11, familiar.find((id) => id % 2 === 0) ?? 0];
    if (ids[0] % 2 < ids[1] % 2) ids.reverse();
    const [a, b] = this.camps(ids);
    return { a, b };
  }
  form(teams, source) {
    teams = teams.filter((c) => c.ids.every((id) => !this.people.roster.get(id).fired));
    const used = new Set(teams.flatMap((c) => c.ids));
    const keep = this.circles
      .map((c) => ({ ...c, ids: c.ids.filter((id) => !used.has(id)) }))
      .filter((c) => c.ids.length >= 2);
    this.circles = [...teams.filter((c) => c.sign).map((c) => ({ ...c, source })), ...keep];
    this.refresh();
  }
  reply(answer) {
    if (!this.open || !choices(answer)) return false;
    const m = this.city,
      { a, b } = this.proposal;
    const sign = answer === 2 ? 0 : answer === 0 ? 1 : -1;
    for (const [ids, opinion] of [
      [a, sign],
      [b, -sign],
    ]) {
      for (const id of ids) m.after.trust(this.people.roster.get(id), id === ids[0] ? opinion : 0);
    }
    this.post = { day: this.day, a, b, answer };
    this.form(
      [
        { ids: a, sign },
        { ids: b, sign: -sign },
      ],
      'chat',
    );
    m.events.push(['ding']);
    m.story.refresh();
    m.save();
    return true;
  }
  atOffice(r, divided) {
    const m = this.city;
    if (r.ids.some((id) => this.people.roster.get(id).fired)) return;
    if (divided && r.answer !== 2) {
      const camps = this.camps(r.ids);
      for (const ids of camps) m.after.trust(this.people.roster.get(ids[1]), 0);
      this.form(
        camps.map((ids, i) => ({ ids, sign: i === r.answer ? 1 : -1 })),
        'car',
      );
    } else if (!divided && r.bond >= 1) {
      // A compromise doesn't give Miwl an automatic endorsement from
      // two strangers. They speak together when at least one trusts him.
      const total = r.ids.reduce((n, id) => n + this.people.roster.get(id).trust, 0);
      this.form([{ ids: r.ids, sign: Math.sign(total) }], 'car');
    }
  }
  lineUp(at) {
    this.minutes[at] = this.city.plots?.signed(at) ?? this.active;
  }
  // Coworkers with the same recorded reaction can join an existing
  // circle. A dissenting colleague won't speak against their own trust.
  react(at) {
    const used = new Set(this.circles.flatMap((c) => c.ids));
    for (const sign of [1, -1]) {
      const changed = [...this.people.known.values()]
        .reverse()
        .filter(
          (p) =>
            !p.fired && !p.demoted && p.reaction === sign * (at + 1) && !used.has(p.id) && sign * p.trust > 0,
        );
      const team = this.circles.find(
        (c) =>
          c.sign === sign &&
          c.ids.length < 3 &&
          c.ids.some((id) => this.people.roster.get(id).reaction === sign * (at + 1)),
      );
      if (team && changed.length) team.ids.push(changed.shift().id);
      if (changed.length >= 2)
        this.circles.unshift({ ids: changed.slice(0, 3).map((p) => p.id), sign, source: 'meeting' });
    }
  }
  recall(id, position) {
    const circle = this.circles.find((c) => c.ids.includes(id));
    if (circle?.source === 'car') return this.city.rideTalk.backseat.recall(id);
    if (position !== 1) return;
    const p = this.post;
    if (circle?.source !== 'chat' || !p || p.answer === 2 || !(p.a.includes(id) || p.b.includes(id))) return;
    return motions[(p.day - 1) % motions.length].recall[p.answer][circle.sign > 0 ? 0 : 1];
  }
  get advocate() {
    return this.people.friend ?? this.people.roster.get(this.active?.defend[0]);
  }
  get opponent() {
    return this.people.gossip ?? this.people.roster.get(this.active?.oppose[0]);
  }
  weight(at) {
    return influence(this.minutes[at]);
  }
  briefing() {
    const g = this.active,
      roster = this.people.roster;
    if (!g) return '';
    return [
      g.defend.length && names(roster, g.defend) + ' will defend you',
      g.oppose.length && names(roster, g.oppose) + ' will challenge you',
    ]
      .filter(Boolean)
      .join(' · ');
  }
}
