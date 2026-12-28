import { accept } from './first-job.mjs';
import { stands } from './pressure.mjs';
import { answer, award, begin, CURRENT, FINISH, MORNING, pickCase, replay, percent } from './survival.mjs';
import { salary } from './wallet.mjs';

// Keep legacy challenge answers intact. The city opening records what actually
// happened in the lobby and at the table, independently of the desk game.
export class FirstShift {
  constructor(city, saved) {
    this.city = city;
    const rec = saved?.firstShift;
    this.state = !saved
      ? begin(pickCase())
      : [1, CURRENT].includes(rec?.v)
        ? replay(rec.seed, rec.code, rec.v)
        : null;
    const street = this.state && rec?.street;
    this.street =
      street && [0, 11].includes(street.ally)
        ? {
            ally: street.ally,
            proof: street.proof === true,
            reclaimed: street.reviewed === true && street.reclaimed === true && !street.proof,
            reviewed: street.reviewed === true,
          }
        : null;
    this.seen = this.state && Number.isInteger(rec?.seen) && rec.seen >= 0 && rec.seen <= 3 ? rec.seen : 0;
  }
  startCity() {
    const m = this.city,
      s = this.state,
      w = m.shuttle.week;
    if (
      !s ||
      this.street ||
      s.code.length >= MORNING ||
      m.clock.day !== 1 ||
      m.story !== m.shuttle ||
      w.day !== 0 ||
      w.page !== 'choice' ||
      m.job ||
      m.pool.trip
    )
      return false;
    // Old, unfinished Workfeed saves can still collect the slide. Only move a
    // brand new character. Even a partially played commute stays where it was.
    this.street = {
      ally: s.code.length >= 2 && [0, 11].includes(s.ally) ? s.ally : s.seed % 2 ? 11 : 0,
      proof: false,
      reviewed: false,
    };
    const fresh = m.after.firstVisit && !m.office && !m.after.intro && !s.code && !m.clock.report;
    m.after.intro = true;
    if (fresh) m.routine.firstMorning(true);
    else m.save();
    return fresh;
  }
  get resolved() {
    return this.street ? this.street.proof || this.street.reviewed : this.state?.code.length >= MORNING;
  }
  grab() {
    const m = this.city,
      a = this.street;
    if (!a || this.resolved || m.plots.target !== 'firstDay') return false;
    const p = m.people.roster.get(a.ally);
    a.proof = true;
    this.grabAt = m.time;
    this.until = m.time + 6;
    if (!m.settings.reduced) this.pair[1].stuckAt = m.time;
    if (!m.after.path) m.after.guestId = p.id;
    m.after.trust(p, 2);
    this.pair[0].whisper = 'I’ve got the version history.';
    this.pair[1].whisper = 'I was just spellchecking my name.';
    m.life.lastChat = m.life.bubble = null;
    m.message('Slide recovered · ' + p.first + ' has your back', 'ding');
    m.save();
    return true;
  }
  present() {
    const a = this.street,
      m = this.city;
    if (
      !a ||
      m.story !== m.shuttle ||
      m.shuttle.week.day !== 0 ||
      m.shuttle.week.page !== 'choice' ||
      !m.office?.seated ||
      m.office.site !== m.shuttle.site
    )
      return;
    // A player can leave the first discussion to prepare before answering.
    // Upgrading the outcome never creates another payment or a lobby witness.
    const reclaimed = !a.proof && m.desk.show.prepared && m.desk.show.defended;
    if (a.reviewed && (!reclaimed || a.reclaimed)) return;
    a.reviewed = true;
    a.reclaimed = reclaimed;
    m.save();
  }
  get credited() {
    return !!(this.street?.proof || this.street?.reclaimed);
  }
  // A quick run can start a brand-new career only after an explicit choice.
  // Reapply the player's decisions, never balances or a challenger's score.
  continueFrom(run) {
    const m = this.city;
    if (
      !m.after.firstVisit ||
      m.after.intro ||
      this.seen ||
      this.state?.code !== '' ||
      run?.code?.length !== FINISH ||
      !replay(run.seed, run.code, run.v)
    )
      return false;
    this.state = begin(run.seed, run.v);
    for (const action of run.code) this.choose(Number(action));
    this.seen = 3;
    m.save();
    return true;
  }
  get witness() {
    const s = this.state;
    if (this.street) {
      const p = this.city.people.roster.get(this.street.ally);
      return this.street.proof && !p.fired && p.trust >= 2 ? p : null;
    }
    if (!s || s.code.length < MORNING || s.betrayed) return null;
    const p = this.city.people.roster.get(s.ally);
    return !p.fired && p.trust >= 2 ? p : null;
  }
  meeting(day, base) {
    const s = this.state;
    if (this.street) {
      if (day === 0)
        return {
          ...base,
          title: this.credited ? 'Your slide. Your ₹1,500.' : 'Vesper took the credit.',
          quote: this.city.desk?.show.prepared
            ? 'Twelve riders? Beat me to the depot and prove it.'
            : 'Zero bookings. I’m cancelling the night bus.',
          detail:
            this.city.desk?.job === 'shuttle' && this.city.desk.rows === 3
              ? 'Your chart shows riders at all three stops. Pip saw them too.'
              : 'Pip saw the queue. He’s on probation.',
          options: [
            ['Cover for Pip', 'He checks a stop.'],
            ['Name Pip', 'Race Bramble solo.'],
          ],
        };
      if (day === 1)
        return {
          ...base,
          title: 'Byte cropped the screenshot',
          quote: this.credited
            ? 'You wanted your name on things. Here it is on the error log.'
            : 'Vesper gets credit for the fix. You get credit for the bug.',
          detail:
            (this.city.shuttle.week.answers[0] === 1 ? 'HR called Pip in. ' : '') +
            'Beat Byte to the backup on your bike.',
          options: [
            ['Reply all', 'Byte gets a warning.'],
            ['Keep quiet', 'Save the timestamp.'],
          ],
        };
      if (day === 2)
        return {
          ...base,
          quote: this.credited
            ? 'You got your name back. Take Pip’s off. Same process.'
            : 'Want your name on the slide? Delete Pip’s.',
          detail: 'Pip found the bug. Bookings close an hour early.',
          options: [
            ['Credit Pip', 'Confront Vesper together.'],
            ['Stay quiet', 'Skip the confrontation.'],
          ],
        };
      if (day === 3)
        return {
          ...base,
          quote: 'I only told my team. I forgot the founder’s in that group.',
          detail:
            (this.city.shuttle.week.answers[2] === 0
              ? 'Vesper cut your slide. '
              : 'Vesper presented without you. ') + 'Fly through the rings for twelve signatures.',
          options: [
            ['Hear Pip out', 'Pip gets two signatures.'],
            ['Go on record', 'Report the rumour yourself.'],
          ],
        };
      return base;
    }
    if (!s || s.code.length < MORNING) return base;
    const ally = this.city.people.roster.get(s.ally).first;
    if (day === 0) {
      const who = s.credit ? 'You' : 'Vesper';
      const claim = [
        ' fixed midnight bookings. My report ends at 11:59.',
        ' found 42 names. I only count the ones I can see on my printout.',
        ' fixed double fares. Odd. Yesterday this route earned twice as much.',
      ][s.seed % 3];
      const detail = this.witness
        ? ally + ' topped up your turbo. '
        : s.betrayed
          ? ally + ' can’t meet your eye. '
          : '';
      return {
        ...base,
        quote: who + claim + ' I’m cutting the bus on Friday.',
        detail:
          detail +
          'Pip was at the stop in the rain. He’s on probation and begs you to keep his name out of this. Beat Bramble to the depot.',
      };
    }
    if (day === 1 && s.context)
      return {
        ...base,
        quote: this.witness
          ? 'I see ' + ally + ' brought the full chat again. Fine. Explain the error under Miwl’s name.'
          : 'Yes, I cropped the last chat. This time I have a screenshot. Look at the error under Miwl’s name.',
      };
    if (day === 2)
      return {
        ...base,
        quote: s.credit
          ? 'Remember how it felt to get the credit? Drop Pip’s name. The board only needs one hero.'
          : 'You want your name back on a slide? Drop Pip’s. I’ll get you in front of the board.',
      };
    return base;
  }
  get bonus() {
    if (this.street) return this.credited && this.street.reviewed ? 1500 : 0;
    return award(this.state);
  }
  get active() {
    return !this.street && this.state && this.state.code.length < FINISH;
  }
  get stage() {
    const n = this.state?.code.length;
    return n < 3 ? 1 : n < 6 ? 2 : 3;
  }
  // Closing a scene pauses it. On the next launch, resume a partially
  // answered conversation without replaying either side of a city break.
  get interrupted() {
    const m = this.city;
    return !!(
      this.active &&
      this.seen === this.stage &&
      [1, 2, 4, 5, 7, 9, 10].includes(this.state.code.length) &&
      m.clock.day === 1 &&
      m.activeStory === 0 &&
      !m.story.race &&
      !m.job &&
      !m.pool.trip
    );
  }
  get due() {
    const m = this.city;
    if (
      !this.active ||
      this.seen >= this.stage ||
      m.clock.day > 1 ||
      m.activeStory !== 0 ||
      m.story.week.day !== 0 ||
      m.story.race ||
      m.job
    )
      return false;
    if (this.stage === 1) return true;
    if (this.stage === 2)
      return !!(m.routine.done === 7 || m.routine.commuting || m.office || m.clock.attended);
    return !!((m.office?.site === m.shuttle.site && (m.office.byLift || m.office.upper)) || m.clock.attended);
  }
  // When you drive in, you can catch the conversation before taking the lift.
  // The original lobby scenes retain priority whenever a plot is in progress.
  get visit() {
    const m = this.city,
      s = this.state,
      r = m.office;
    if (
      !s ||
      (!this.street && s.code.length < 6) ||
      !r ||
      r.upper ||
      r.ride ||
      r.seated ||
      m.job ||
      r.site !== m.shuttle.site ||
      m.activeStory !== 0 ||
      m.clock.day !== 1 ||
      m.shuttle.week.day !== 0
    )
      return null;
    const p = m.people.roster.get(this.street?.ally ?? s.ally);
    if (p.fired || m.pool.away(p.id)) return null;
    if (this.resolved && (!this.pair || this.until <= m.time || r.p.x < 0.5)) return null;
    if (!this.pair) {
      const bribe = s.seed < 3;
      this.pair = [
        {
          x: 4.95,
          z: 6.1,
          staffId: p.id,
          style: p.style,
          seated: true,
          name: p.name,
          whisper: this.street
            ? 'That’s Miwl’s slide.'
            : bribe
              ? 'That would cover my deposit…'
              : 'But I look after Dad on Saturdays.',
        },
        {
          x: 6.65,
          z: 5.05,
          boss: 'vesper',
          name: 'Vesper',
          yaw: -1.85,
          steps: 0,
          motion: 0,
          shift: true,
          whisper: this.street
            ? 'Yes. I changed the name.'
            : bribe
              ? 'Back me on the shuttle fix. I’ll put in a bonus.'
              : 'Back Miwl and you’re working every weekend.',
        },
      ];
    }
    return this.pair;
  }
  snapshot() {
    if (!this.state) return;
    return {
      v: this.state.v,
      seed: this.state.seed,
      code: this.state.code,
      seen: this.seen,
      ...(this.street ? { street: { ...this.street } } : {}),
    };
  }
  see() {
    if (this.active && this.seen < this.stage) {
      this.seen = this.stage;
      this.city.save();
    }
  }
  choose(index) {
    if (this.street) return false;
    const s = this.state,
      n = answer(s, index);
    if (!n) return false;
    this.state = n;
    const m = this.city;
    if (n.code.length === 2 && !m.after.intro) accept(m.after, index);
    else if (n.code.length <= MORNING) {
      for (const id of [0, 11]) {
        const delta = n.bond[id] - s.bond[id];
        if (delta) m.after.trust(m.people.roster.get(id), delta);
      }
    }
    if (n.code.length === MORNING && this.pair) {
      this.pair[0].whisper = n.betrayed ? 'I’m sorry, Miwl.' : 'I told them what I saw.';
      this.pair[1].whisper = n.credit ? 'We should take this offline.' : 'As I said. Team effort.';
      m.life.bubble = null;
      m.life.lastChat = null;
      this.until = m.time + 7;
    }
    if (n.code.length === MORNING)
      m.after.note(
        n.credit
          ? 'The shuttle fix has my name on it. ₹1,500 spot bonus paid.'
          : 'Vesper got credit for my fix. I can still fight for the last bus.',
      );
    else m.save();
    return n;
  }
}

// Only count documented betrayals. A critic or a lost ballot isn't a betrayal.
export function careerFacts(m) {
  const rows = [...m.tenure.records];
  if (m.tenure.final) rows.push(m.tenure.final);
  const panels = [m.review.pressure, ...rows.map((r) => ({ closed: true, rows: r.pressure }))];
  const defectors = new Set();
  const shift = m.firstShift.state;
  if (shift?.betrayed) defectors.add(shift.ally);
  for (const panel of panels)
    if (panel?.closed) for (const row of panel.rows ?? []) if (!stands(row)) defectors.add(row.id);
  for (const event of m.people.fallout.history) if (event.turned) defectors.add(event.target);
  const friends = [...m.people.known.values()].filter((p) => !p.fired && p.trust >= 2).length;
  const { wallet: w, review: r } = m;
  const street = m.firstShift.street;
  const week = m.shuttle.week;
  const opening =
    street && m.story === m.shuttle && m.clock.day === 1 && week.day <= 1 && week.answers.length <= 1
      ? {
          proof: m.firstShift.credited,
          reclaimed: street.reclaimed,
          reviewed: street.reviewed,
          bonus: m.firstShift.bonus,
          witness: street.proof ? m.people.roster.get(street.ally).first : null,
          pip: week.answers[0],
          race: week.records[0],
          attempts: week.retries,
          incident: m.clock.today.incident,
          inLobby: !!(m.entries & 1),
        }
      : null;
  const employer = m.employment;
  if (employer.away)
    return {
      title: w.role,
      company: employer.title,
      cityRun: !!street,
      week: w.salary,
      hike: employer.founder
        ? String(employer.team.length)
        : percent(Math.round((w.salary / (employer.base || salary[0]) - 1) * 100)),
      friends,
      betrayals: defectors.size,
      appraisal: employer.lastReview?.label ?? 'Pending',
      bonus: employer.founder ? employer.wages : (employer.lastReview?.bonus ?? 0),
      payLabel: employer.founder ? 'Hires' : 'Above base',
      bonusLabel: employer.founder ? 'Team payroll' : 'Last bonus',
      day: m.clock.day,
      commute: m.clock.today.report,
      cash: w.balance - w.overdue,
      founder: employer.founder,
      business: employer.venture && {
        weeks: employer.venture.weeks,
        clients: employer.venture.count,
        rival: employer.venture.rival.name,
        acquired: !!employer.venture.acquired,
        revenue: employer.venture.weekly,
        stake: employer.venture.stake / 100 + '%',
        funding: employer.venture.raised,
        cash: employer.venture.bank,
        vote: employer.venture.board.last,
      },
    };
  const pay = rows.at(-1)?.pay,
    start = pay?.before || salary[0];
  const hike = percent(Math.round((w.salary / start - 1) * 100));
  return {
    title: w.role,
    company: employer.title,
    week: w.salary,
    hike,
    cityRun: !!street,
    opening,
    friends,
    betrayals: defectors.size,
    appraisal: rows.at(-1)?.label ?? (r.done ? r.result.winner + ' got the job' : 'Pending'),
    bonus: pay?.bonus ?? w.firstBonus + w.personalBonus + m.firstShift.bonus,
    payLabel: pay ? 'Last hike' : 'Since joining',
    bonusLabel: pay ? 'Last bonus' : 'Bonuses',
    day: m.clock.day,
    commute: m.clock.today.report,
    cash: w.balance - w.overdue,
  };
}
