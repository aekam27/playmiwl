import { Backseat } from './backseat.mjs';

// A ride is a conversation with a particular person. Store the topic and
// actual words chosen separately from the order of the buttons on screen.
const topics = {
  slides: [
    'Vesper took your name off the launch slides. I saved the original. Can you keep me out of it?',
    'I’ll use the edit history. You stay out of it.',
    'I’ll tell Vesper you sent me the slides.',
    'Check version seven. You’re still on the cover. I’ll back you up if he asks.',
    'You’d give him my name? He’ll hear your exact words from me first.',
    'showed the team who wrote the launch deck',
    'forwarded your threat to Vesper',
  ],
  overtime: [
    'Bramble turned our weekend shift into “volunteering.” Will you say something with me?',
    'I’ll bring our punch cards to stand-up.',
    'I’ll sign if he gives me Friday off.',
    'I was scared to be the only one. I’ll bring the rota.',
    'You get a Friday. We lose a weekend. I’m telling the shift lead.',
    'put your overtime evidence on the agenda',
    'told the shift lead about your private deal',
  ],
  rollback: [
    'Byte says I broke production. His rollback started before I even logged in.',
    'Let’s show the incident timeline together.',
    'Take the blame. I’ll owe you one.',
    'The audit log has both timestamps. See you at the review.',
    'You’d trade my job for a favour? I’m quoting you in the review.',
    'backed your account of the outage',
    'quoted you in the incident report',
  ],
  shortlist: [
    'The promotion shortlist was final before the interviews. Vesper’s favourite got the slot.',
    'Let’s ask for the scoring sheet.',
    'I’ll send Byte the names. He owes me.',
    'Ask for the first draft, too. The scores changed overnight.',
    'I thought I could trust you. I’m warning the panel.',
    'credited you for questioning the scoring',
    'warned the panel about your deal with Byte',
  ],
  budget: [
    'They cut our testing budget. Guess who just got a second company car?',
    'I’ll show Finance what the missing tests cost.',
    'Let’s say Bramble stole the money.',
    'Good. I have last quarter’s bug count. You can use my name.',
    'I said he got a car. That’s a very different accusation.',
    'brought hard numbers to defend your testing plan',
    'repeated your accusation to Bramble',
  ],
  incident: [
    'Pip caught the payment bug. Vesper wants him left out of the write-up. How do we fix that?',
    'Put Pip on the report with us.',
    'Give me the credit. Pip won’t fight it.',
    'I’ll add the test Pip wrote. That should settle it.',
    'He might not fight it. I will.',
    'told Pip you fought to keep his name in the report',
    'showed Pip who tried to take credit',
  ],
  offer: [
    'I got another offer. I haven’t told my manager. Not even my work bestie knows.',
    'Your news, your call. Congratulations.',
    'I’m calling dibs on your desk in the team chat.',
    'You’re the first person who just said congrats.',
    'Great. I’ll tell the team how you found out.',
    'vouched for your discretion',
    'told the team about your plan to announce the move',
  ],
  pay: [
    'I train the new hires. They make more than me. I found out over chai.',
    'I’ll compare pay bands with you in private.',
    'I’ll post your payslip. That’ll get a reaction.',
    'Thanks. I can ask for a raise without dragging anyone else into it.',
    'My payslip? I’m taking that straight to HR.',
    'told HR you helped make a fair pay case',
    'reported your plan to share a payslip',
  ],
  interview: [
    'Byte booked a “dentist appointment” at our biggest competitor. Think he’s leaving?',
    'Maybe. Let’s leave him to tell us.',
    'Tell everyone. I want his team.',
    'Fair. My dentist has a suspiciously good careers page too.',
    'I’ll let Byte know you’ve already picked out his chair.',
    'shut down a rumour that you were after Byte’s job',
    'told Byte you were after his job',
  ],
  transfer: [
    'Vesper offered me a transfer if I report who complains about him. What would you do?',
    'Ask him to put that in writing.',
    'Give him a name. Start with Pip.',
    'Funny how these offers vanish the moment you ask for an email.',
    'And if I give him your name instead?',
    'showed the team how you spotted Vesper’s trap',
    'sent your suggestion back to Vesper',
  ],
  dinner: [
    'Last team dinner, the managers claimed the meal and made the interns split the tip. Guess who kept the receipt?',
    'I’ll help them claim it back.',
    'Put my bill on the interns’ tab too.',
    'I’ll bring the receipt tomorrow. The interns are going to love you.',
    'You really said that out loud. Wait till the interns hear.',
    'thanked you for standing up for the interns',
    'quoted you to the interns over breakfast',
  ],
  party: [
    'Byte wants me to film Pip dancing for the Monday group chat. Pip asked us to put our phones away.',
    'I’ll keep Byte busy. Go dance.',
    'Send me the clip. I’ll add captions.',
    'You’re a lifesaver. Remind me to delete my own karaoke videos.',
    'No clip. But Pip deserves to know who wanted one.',
    'told Pip you kept the video out of the group chat',
    'told Pip what you planned to do with the clip',
  ],
  missed: [
    'They were taking bets on why you missed the meeting. Want me to tell them something?',
    'I was late. I’ll own it.',
    'Say you gave me the wrong time.',
    'I’ll send you my notes. The action items fit on a napkin.',
    'Blame me? I still have the calendar invite.',
    'defended you when the team brought up your absence',
    'shared the calendar invite and your excuse',
  ],
  credit: [
    'I fixed that demo at 2 AM. I want the right people to know. How would you handle it?',
    'I’ll speak to the lead in private.',
    'I’ll name you in front of the whole team.',
    'You get it. I’ll make sure the team hears about your part too.',
    'That’s the opposite of what I needed. I’ll tell the lead myself.',
    'shared the credit for rescuing the demo',
    'told the lead you ignored their wishes',
  ],
  confidence: [
    'Between us, Miwl. If you could change one thing about this place, what would it be?',
    'The release process needs a second reviewer.',
    'Vesper picks favourites. I want him replaced.',
    'I’ve been thinking the same thing. I’ll back you in the room.',
    'That’s quite a quote. I know someone who’d want to hear it.',
    'stood by your idea for a second reviewer',
    'repeated your exact words to Vesper',
  ],
  promise: [
    'You had my back earlier. Here’s the bit I left out. Byte keeps a private list of people to cut.',
    'We’ll check the evidence before we act.',
    'I could trade that list for a promotion.',
    'Okay. I’ll bring the change log. We’ll do this properly.',
    'I let my guard down for a minute. I’m warning everyone on the list.',
    'backed your call to check the evidence first',
    'warned the whole team about your offer',
  ],
  repair: [
    'I’m still angry about what you said earlier. Did you really mean it?',
    'I was out of line. I’ll put it right.',
    'Relax. It’s your word against mine.',
    'I needed to hear that. I’ll tell them you took responsibility.',
    'Then let’s see whose word they believe.',
    'told the team you owned up to the mistake',
    'read both of your remarks to the team',
  ],
};
// Positive witnesses can back Miwl without giving away a confidence.
const support = {
  slides: 'Look at version seven. That launch plan is Miwl’s work.',
  overtime: 'Miwl kept the punch cards. The weekend shift needs to be paid.',
  rollback: 'Check the timestamps. Miwl was right about the rollback.',
  shortlist: 'Miwl asked to see the scores. That’s how we caught the change.',
  budget: 'Miwl’s testing proposal would have caught these bugs.',
  incident: 'Miwl made sure Pip got the credit.',
  offer: 'I trusted Miwl with something personal. He kept it to himself.',
  pay: 'Miwl helped me prepare for a difficult pay conversation.',
  interview: 'Miwl shut that rumour down in the car.',
  transfer: 'Miwl was the only one who asked for the offer in writing.',
  dinner: 'Miwl stuck up for the interns when the bill came.',
  party: 'Miwl made sure Pip could enjoy the party in peace.',
  missed: 'Miwl owned the mistake. Let’s give him the update.',
  credit: 'Miwl made sure the right person got credit for the fix.',
  confidence: 'Miwl raised something we need to discuss. I’m with him.',
  promise: 'Miwl asked us to verify the evidence before naming anyone.',
  repair: 'Miwl owned up to it. I’m giving him another chance.',
};
const morning = ['slides', 'overtime', 'rollback', 'shortlist', 'budget', 'incident', 'credit'];
const outbound = ['dinner', 'transfer', 'interview', 'pay', 'party', 'offer', 'credit'];
const homeward = ['confidence', 'offer', 'pay', 'credit', 'transfer', 'interview', 'shortlist'];
const choices = ['Stay quiet', 'Let them finish', 'Listen without taking sides'];
const validLeg = ['morning', 'out', 'home'];
const quiet = 'That’s okay. I just needed to get it off my chest.';
const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');

export class RideTalk {
  constructor(city, save) {
    this.city = city;
    this.focus = false;
    this.voice = save?.voice === true;
    this.backseat = new Backseat(this, save?.backseat);
    this.feedback = null;
    this.history = [];
    const seen = new Set();
    if (Array.isArray(save?.history))
      for (const r of save.history.slice(-24)) {
        if (
          !city.people.known.has(r?.id) ||
          !Number.isSafeInteger(r.day) ||
          r.day < 1 ||
          r.day > city.clock.day ||
          !validLeg.includes(r.leg) ||
          typeof r.topic !== 'string' ||
          !Object.hasOwn(topics, r.topic) ||
          ![0, 1, 2].includes(r.answer) ||
          ![-1, 0, 1].includes(r.sign) ||
          !Number.isInteger(r.change) ||
          Math.abs(r.change) > 3
        )
          continue;
        const key = [r.day, r.leg, r.id].join('/');
        if (seen.has(key)) continue;
        seen.add(key);
        const filed =
          Number.isInteger(r.filed) &&
          r.filed >= r.day &&
          r.filed <= city.clock.day &&
          city.people.roster.has(r.host);
        this.history.push({
          id: r.id,
          day: r.day,
          leg: r.leg,
          topic: r.topic,
          answer: r.answer,
          sign: r.sign,
          change: r.change,
          filed: filed ? r.filed : null,
          host: filed ? r.host : null,
          effect: filed && [-1, 0, 1].includes(r.effect) ? r.effect : 0,
        });
      }
  }
  reset() {
    this.backseat.reset();
    this.history = [];
    this.feedback = this.news = this.preferred = null;
    this.focus = false;
  }
  snapshot() {
    return { voice: this.voice, history: this.history, backseat: this.backseat.snapshot() };
  }
  get leg() {
    const stage = this.city.pool.stage;
    return stage === 'pickup' || stage === 'office'
      ? 'morning'
      : stage === 'out'
        ? 'out'
        : stage === 'drop'
          ? 'home'
          : null;
  }
  get riding() {
    const m = this.city;
    return (
      m.mode === 'car' &&
      !!m.pool.trip &&
      !m.transition &&
      !m.pool.animation &&
      !m.parking &&
      !m.after.game &&
      !m.story.race &&
      !!this.leg
    );
  }
  latest(id) {
    return this.history.findLast((r) => r.id === id);
  }
  words(r) {
    return r.answer === 2 ? choices[validLeg.indexOf(r.leg)] : topics[r.topic][1 + r.answer];
  }
  reaction(r) {
    if (!r.sign) return quiet;
    if (r.topic === 'confidence' && r.answer === 1 && r.sign > 0)
      return 'You can trust me. I’ll raise the favouritism issue without quoting you.';
    return topics[r.topic][r.sign > 0 ? 3 : 4];
  }
  report(r) {
    if (r.topic === 'confidence' && r.answer === 1 && r.sign > 0)
      return 'raised the issue without naming you';
    return topics[r.topic][r.sign > 0 ? 5 : 6];
  }
  get riders() {
    if (!this.riding) return [];
    const leg = this.leg,
      m = this.city;
    return m.pool.aboard.filter(
      (id) => !this.history.some((r) => r.day === m.clock.day && r.id === id && r.leg === leg),
    );
  }
  topic(p, leg) {
    const m = this.city,
      day = m.clock.day,
      last = this.latest(p.id),
      slot = m.pool.trip.ids.indexOf(p.id);
    const pool = leg === 'morning' ? morning : leg === 'out' ? outbound : homeward;
    if (leg === 'morning' && m.clock.missed && slot === 0) return 'missed';
    if (leg === 'out' && slot === 0 && day === 1) return m.pool.venue.type === 'Dinner' ? 'dinner' : 'party';
    if (leg === 'home' && last?.day === day && last.sign) {
      if (last.sign < 0) return 'repair';
      if (slot === 0) return 'promise';
    }
    if (leg === 'morning' && day === 1 && p.id === 11) return 'slides';
    if (leg === 'morning' && day === 1 && p.id === 0) return 'overtime';
    const used = this.history.filter((r) => r.day === day || (r.id === p.id && day - r.day <= 2));
    for (let i = 0; i < pool.length; i++) {
      const name = pool[(day - 1 + slot + (p.id % 3) + i) % pool.length];
      if (!used.some((r) => r.topic === name)) return name;
    }
    return pool[slot];
  }
  get conversation() {
    const s = this.backseat.active;
    if (s?.solo) {
      const question = this.current;
      if (question) return question;
      s.solo = false;
    }
    return this.backseat.current ?? this.current;
  }
  // The person on screen must still be seated. No timer chooses a reply.
  get current() {
    if (!this.riding) return null;
    const m = this.city,
      leg = this.leg;
    const f = this.feedback;
    if (
      f &&
      f.record.leg === leg &&
      f.record.day === m.clock.day &&
      m.time < f.until &&
      m.pool.aboard.includes(f.record.id)
    )
      return f;
    const ids = this.riders;
    if (!ids.length) return null;
    const id = ids.includes(this.preferred) ? this.preferred : ids[0];
    const p = m.people.roster.get(id),
      topic = this.topic(p, leg),
      story = topics[topic];
    const order = (p.id + m.clock.day + validLeg.indexOf(leg)) % 2 ? [1, 0, 2] : [0, 1, 2];
    return {
      p,
      topic,
      leg,
      order,
      line: story[0],
      options: order.map((i) => (i === 2 ? choices[validLeg.indexOf(leg)] : story[1 + i])),
    };
  }
  next() {
    const ids = this.riders,
      current = this.current;
    if (!current) return false;
    const id = ids.find((id) => id !== current.p.id);
    if (id === undefined) return false;
    this.preferred = id;
    this.feedback = null;
    return true;
  }
  answer(index) {
    const m = this.city,
      c = this.current;
    if (!c || c.record || !Number.isInteger(index) || !c.options[index]) return false;
    const { p, leg, topic } = c,
      answer = c.order[index];
    let good = answer === 0;
    if (topic === 'credit') good = answer === (p.id % 2 ? 0 : 1);
    if (topic === 'confidence' && p.trust >= 2) good = true;
    const sign = answer === 2 ? 0 : good ? 1 : -1;
    const change = m.after.trust(p, sign < 0 ? -3 : sign);
    const record = {
      id: p.id,
      day: m.clock.day,
      leg,
      topic,
      answer,
      sign,
      change,
      filed: null,
      host: null,
      effect: 0,
    };
    this.history.push(record);
    if (this.history.length > 24) this.history.shift();
    this.feedback = { p, leg, topic, record, line: this.reaction(record), until: m.time + 5.8 };
    this.preferred = null;
    m.events.push([sign > 0 ? 'ding' : 'click']);
    m.after.note(
      p.first +
        ' · In the car, Miwl chose “' +
        this.words(record) +
        '”' +
        (change ? ' · Trust ' + signed(change) : ''),
    );
    return true;
  }
  get pending() {
    const day = this.city.clock.day;
    return this.history.filter((r) => r.sign && !r.filed && (r.day < day || r.leg === 'morning'));
  }
  // A named teammate hears the report once at the next working morning.
  // Resolving here covers the lift, early attendance and desk meetings.
  arrive() {
    const m = this.city,
      c = m.clock;
    if (!c.atOffice || c.off || m.job || c.now >= 1080) return;
    const reports = this.pending;
    const groups = this.backseat.arrive();
    if (!reports.length && !groups.length) return;
    for (const [i, r] of reports.entries()) {
      // Two passengers can give different accounts to different meeting leads.
      const slot = i % 2;
      const host = c.host(c.host(slot).id === r.id ? 1 - slot : slot);
      r.filed = c.day;
      r.host = host.id;
      r.effect = m.after.trust(host, r.sign);
    }
    this.news = { items: reports, groups, until: m.time + 8 };
    m.events.push([reports.some((r) => r.sign < 0) ? 'hit' : 'ding']);
    m.save();
  }
  summary(r) {
    const m = this.city,
      p = m.people.roster.get(r.id),
      host = m.people.roster.get(r.host);
    if (!r.sign) return p.first + ' kept the conversation private.';
    if (!r.filed)
      return p.first + (r.sign > 0 ? ' plans to speak up for you.' : ' may repeat your words at work.');
    return (
      p.first +
      ' ' +
      this.report(r) +
      '. ' +
      host.first +
      ' · ' +
      (r.effect ? 'Trust ' + signed(r.effect) : 'Trust unchanged')
    );
  }
  atMeeting(host) {
    const r = this.history.findLast((r) => r.filed === this.city.clock.day && r.host === host.id);
    const group = this.backseat.atMeeting(host);
    if (!r) return group;
    const source = this.city.people.roster.get(r.id).first;
    const account =
      r.sign > 0
        ? host.first + ' · ' + source + ' spoke up for you. “' + this.statement(r) + '”'
        : host.first +
          ' · ' +
          source +
          ' told me you said “' +
          this.words(r) +
          '” We need to talk about that.';
    return group ? account + ' ' + group : account;
  }
  statement(r) {
    if (r.sign < 0) return 'Here’s what Miwl said in the car. “' + this.words(r) + '”';
    if (r.topic === 'confidence' && r.answer === 1)
      return 'We need to discuss favouritism. I’m keeping my source private.';
    return support[r.topic];
  }
  // Reuse the real favour or leak in place of a generic meeting line.
  testimony(id, kind) {
    const r = this.history.findLast((r) => r.id === id && r.filed);
    if (!r || r.sign !== (kind === 'friend' ? 1 : -1) || this.city.clock.day - r.filed > 1) return;
    return this.statement(r);
  }
}
