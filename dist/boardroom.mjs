import { rounds } from './venture-stories.mjs';

// Last Bus has five directors. The two ownership seats are assigned before
// evidence is heard. Neither the vote nor the job title transfers shares.
const thresholds = [6000, 7500];
export const seats = [...thresholds.map((n) => n / 100 + '%'), 'Staff', 'Riders', 'Chair'];
export const equityVotes = (stake) => thresholds.filter((n) => stake >= n).length;
export const controlTerms = (stake) => {
  const n = equityVotes(stake);
  return `${stake / 100}% · ${n} ownership vote${n === 1 ? '' : 's'}`;
};
export const isHearing = (kind) => ['board', 'appeal', 'recall'].includes(kind);
const tally = (votes) => votes.filter(Boolean).length;
const investor = (v) => (v.round === 1 ? 'Bramble' : 'Byte');
const loyalty = (allies) => allies.length >= 2 || allies[0]?.trust >= 3;
const title = (won, recall) =>
  !won
    ? recall
      ? 'Vesper keeps control'
      : 'Vesper takes over'
    : recall
      ? 'You won Last Bus back'
      : 'You kept the CEO seat';

export class Board {
  constructor() {
    this.deadline = null;
    this.last = null;
    this.proof = null;
    this.pledge = 0;
  }
  get ousted() {
    return this.last?.won === false;
  }
  get pending() {
    return this.deadline != null;
  }
  fund(v) {
    this.deadline = Math.min(this.deadline ?? Infinity, v.weeks + (v.round === 1 ? 5 : 2));
  }
  remaining(v) {
    return this.pending ? Math.max(0, this.deadline - v.weeks) : null;
  }
  required(v) {
    return this.ousted || this.remaining(v) === 0;
  }
  get kind() {
    return this.ousted ? (this.proof ? 'recall' : 'appeal') : 'board';
  }
  warning(v) {
    if (this.ousted) return this.proof ? 'Return for the CEO vote' : 'Find Pip at Harbour Hall';
    const n = this.remaining(v);
    return n ? `CEO vote in ${n} paid week${n === 1 ? '' : 's'}` : 'CEO vote due now';
  }
  description(v) {
    const kind = this.kind;
    if (kind === 'appeal')
      return { kind, site: 9, actor: 'pip', host: 'Pip · Private meeting', name: 'The missing page' };
    if (kind === 'recall')
      return { kind, site: v.home, actor: 'vesper', host: 'Vesper · Acting CEO', name: 'Take back Last Bus' };
    if (!this.pending) return null;
    const r = rounds[v.round - 1];
    return { kind, site: v.home, actor: r.actor, host: investor(v) + ' · ' + r.fund, name: 'The CEO vote' };
  }
  // IDs and trust come from the invitation in the career log. Today's
  // relationships may be different by the time a saved vote is replayed.
  backing(allies, v) {
    if (!this.ousted && !equityVotes(v.stake) && !loyalty(allies))
      return 'All three swing votes are essential. Before booking, reach +3 trust with one coworker or +2 with two to win staff.';
    if (this.proof?.witness) return this.proof.witness.name + ' has already signed for staff.';
    if (this.proof && !loyalty(allies))
      return 'A driver guarantee can secure staff support. It costs ₹6,000 on your first payday back.';
    if (!allies.length) return 'No witness yet. A coworker at +2 trust can speak for staff.';
    if (allies.length === 2)
      return allies[0].name + ' and ' + allies[1].name + ' will stand together for staff.';
    return (
      allies[0].name +
      ' (+' +
      allies[0].trust +
      ') ' +
      (loyalty(allies)
        ? 'will stand up to Vesper.'
        : 'needs protection. Reach +3 trust or find a second friend at +2 for a firm vote.')
    );
  }
  brief(v, allies) {
    const slot = this.description(v);
    if (slot.kind === 'appeal')
      return {
        ...slot,
        title: slot.name,
        quote: 'Vesper asked me to delete the original minutes. He forgot I print everything.',
        detail: 'Your CEO pay is frozen. Gather evidence here, then challenge Vesper at headquarters.',
        options: [['Meet Pip in private', 'Check the board records before you head back.']],
      };
    if (slot.kind === 'recall')
      return {
        ...slot,
        title: slot.name,
        quote: 'Back for your mug, Miwl? I already gave your office to my dog walker.',
        detail: this.proof.note,
        options: [['Open the return vote', 'Three of five votes will restore you as CEO.']],
      };
    return {
      ...slot,
      title: 'Vesper wants your job',
      quote: 'We added one little item to the agenda. Replacing you.',
      detail: controlTerms(v.stake) + '. You need 3 of 5. ' + this.backing(allies, v),
      options: [['Face the board', 'Stand up first if you want to rally friends.']],
    };
  }
  // null seats are still in play. At the count all remaining seats go to Vesper.
  votes(v, allies, opening, closing) {
    const final = closing != null;
    const recall = !!this.proof;
    const sealed = opening === 1;
    const proof = recall || opening === 0 || sealed;
    const staff =
      loyalty(allies) || sealed || !!this.proof?.witness || (closing === 2 && (recall || allies.length > 0));
    const riders =
      opening === 0 || this.proof?.source === 'register' || (closing === 1 && (recall || v.count > 0));
    const chair = recall || (closing === 0 && proof);
    const swing = (won) => (won ? true : final ? false : null);
    return [...thresholds.map((n) => v.stake >= n), swing(staff), swing(riders), swing(chair)];
  }
  strip(v, m) {
    return m.result?.ballot ?? this.votes(v, m.allies, m.opening);
  }
  voice(m) {
    const ally = this.proof?.witness ?? m.allies[0];
    if (!ally || m.result || m.kind === 'appeal') return null;
    const safe = loyalty(m.allies) || m.opening === 1 || !!this.proof?.witness;
    if (!safe && this.proof)
      return {
        id: ally.id,
        line: 'They cut our hours again. Can you guarantee our next shift?',
        effect: 'A driver guarantee will win staff.',
      };
    return {
      id: ally.id,
      line: this.proof?.witness
        ? 'That’s my signature. I’ll say it again for the minutes.'
        : safe
          ? 'Vesper offered me your office. I told him I’m voting for you.'
          : 'They threatened my job. Keep my name out of the minutes and I’ll speak.',
      effect: safe ? 'Staff back Miwl' : 'Staff need a secret ballot or a sealed statement',
    };
  }
  talk(v, m) {
    const friend = m.allies[0]?.name;
    if (m.kind === 'appeal')
      return {
        quote:
          '‘Pip, make it unanimous.’ His exact words. I saved the original before Vesper rewrote the minutes.',
        detail:
          'Take one piece of evidence to HQ. Either wins the chair. Your choice decides who else backs you.',
        options: [
          ['Copy the original register', 'The riders’ signatures secure their vote.'],
          [
            friend ? 'Ask ' + friend + ' to testify' : 'Bring a coworker',
            friend ? 'A signed statement locks in staff support.' : 'Meet a coworker with +2 trust first.',
            !friend,
          ],
        ],
      };
    if (m.kind === 'recall') {
      const votes = this.strip(v, m);
      return {
        quote: 'Pip kept a paper copy? This is why I wanted a paperless office.',
        detail: this.proof.note + ' You need 3 of 5.',
        options: [
          ['File the evidence alone', 'Count your ' + tally(votes) + ' confirmed votes now.'],
          [
            'Let the riders speak',
            votes[3]
              ? 'The register already secured their vote.'
              : 'Passengers confirm their signatures. Win riders.',
            !!votes[3],
          ],
          [
            'Guarantee the next shift',
            votes[2]
              ? 'Staff already back you. Keep your pay.'
              : 'Win staff. Give up ₹6,000 from your next payday if you win.',
            !!votes[2],
          ],
        ],
      };
    }
    if (!m.step)
      return {
        quote:
          v.round === 1
            ? 'Vesper says you invented those passengers. Perch Capital wants him to run Last Bus. My dog has already voted.'
            : 'I sent Perch Capital a screenshot of your empty buses. Yes, it was a holiday. We both want Vesper as CEO.',
        detail: controlTerms(v.stake) + '. Win 3 of 5. Pip has already typed your resignation.',
        options: [
          ['Show the pickup logs', 'Win the riders and bring evidence for an audit.'],
          [
            friend ? 'Protect ' + friend : 'Protect a witness',
            friend
              ? 'Seal their statement. Win staff, get evidence and build trust.'
              : 'Needs a friend with +2 trust.',
            !friend,
          ],
          ['Keep it off the record', 'Vesper promises a quiet settlement. No evidence goes on file.'],
        ],
      };
    const votes = this.strip(v, m);
    return {
      quote:
        m.opening === 2
          ? 'You misunderstood. The quiet part was your microphone.'
          : m.opening === 1
            ? 'A sealed witness? How am I supposed to know who to promote sideways?'
            : 'A bus full of paying customers. Very moving. Let’s see who signs your paycheque.',
      detail: 'One last move. Three votes keep you in charge. Vesper takes every undecided seat.',
      options: [
        [
          'Request an independent audit',
          m.opening === 2
            ? 'No evidence on file. The chair will side with Vesper.'
            : 'Your evidence wins the chair.',
        ],
        [
          'Call a paying client',
          votes[3]
            ? 'Riders already back you. No extra vote.'
            : v.count
              ? 'A live reference wins the riders.'
              : 'No active contracts.',
          !v.count,
        ],
        [
          'Demand a secret ballot',
          votes[2]
            ? 'Staff already back you. No extra vote.'
            : friend
              ? 'Staff can back you without fear.'
              : 'Nobody has agreed to speak for you.',
        ],
      ],
    };
  }
  reply(v, m, pick) {
    const option = this.talk(v, m).options[pick];
    if (!option || option[2]) return null;
    if (m.kind === 'appeal') {
      const witness = pick ? m.allies[0] : null;
      const note = witness
        ? witness.name + ' signed. Staff and the chair back you.'
        : 'Pip’s register wins the riders and the chair.';
      this.proof = { source: witness ? 'statement' : 'register', witness, note };
      return v.finish(
        'Evidence secured',
        'I’ve never seen him this scared of a stapler.',
        note + ' Return to HQ for the vote.',
      );
    }
    if (m.kind === 'board' && !m.step) {
      m.opening = pick;
      m.step++;
      m.actor = 'vesper';
      m.host = 'Vesper · CEO nominee';
      m.name = 'The deciding vote';
      v.version++;
      return { internal: true };
    }
    const recall = m.kind === 'recall';
    const votes = this.votes(v, m.allies, m.opening, pick);
    const score = tally(votes),
      won = score >= 3;
    const witness = this.proof?.witness ?? m.allies[0];
    const staff =
      recall && pick === 2
        ? 'Drivers backed the pledge.'
        : witness
          ? witness.name + (votes[2] ? ' rallied staff.' : ' stayed silent.')
          : 'Staff sided with Vesper.';
    this.deadline = null;
    this.last = { won, recall, votes, score, staff, round: v.round, stake: v.stake };
    if (!won) m.host = 'Vesper · CEO of Last Bus';
    else if (recall) m.host = 'Vesper · Outgoing CEO';
    this.proof = null;
    if (won && recall && pick === 2) this.pledge += 6000;
    const quote = won
      ? recall
        ? 'Do you need the office back today? I just got the chair to the right height.'
        : 'Fine. I’ll delete the “new CEO” post. It only had one like. From Pip.'
      : 'Your badge still works. It opens the lobby. Lovely lobby.';
    const consequence = !won
      ? recall
        ? 'Try Pip again. Win three seats before filing.'
        : 'CEO pay frozen. Follow Pip to Harbour Hall L5.'
      : recall
        ? 'CEO pay restored.' + (pick === 2 ? ' ₹6,000 pledged next payday.' : '')
        : 'You stay CEO.';
    const result = v.finish(
      title(won, recall),
      quote,
      `${score}–${5 - score} · ${v.stake / 100}% held. ${staff} ${consequence}`,
      won,
    );
    result.ballot = votes;
    return result;
  }
}
