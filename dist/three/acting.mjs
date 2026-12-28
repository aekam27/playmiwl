import { T, clamp, damp } from './mesh.mjs';
import { bell } from './surface.mjs';

const smooth = T.MathUtils.smoothstep;

// The listener spots Miwl first. The speaker keeps talking for another
// quarter second, then both try to look busy. A shared line clock keeps
// each pair together even if one of the chairs just entered the shot.
export function noticed(age, speaking) {
  const t = age - (speaking ? 0.29 : 0);
  return smooth(t, 0.77, 1.03) * (1 - smooth(t, 1.66, 2.2));
}

// The attacker may already be hosting the meeting. Drive the same pose
// in either seat, anchored to the instant the sticker hits or the mic opens.
export function cutIn(show) {
  if (!show.attacker) return;
  const t = show.elapsed,
    byte = show.attacker === 'byte';
  const react = show.phase === 'react';
  const impact = t - (byte ? 0.18 : 0.48);
  const caught = react && show.success;
  const recoil = caught ? bell(impact, 0.154) : 0;
  const check = caught ? bell(impact - 0.38, 0.171) : 0;
  const smug = react
    ? show.success
      ? 0
      : bell(t - 0.44, 0.32)
    : smooth(t, 0.32, 0.55) * (1 - smooth(t, 1.39, 2.02));
  return {
    smug,
    recoil,
    check,
    shock: recoil + 0.48 * check,
    flinch: caught ? bell(impact - 0.026, 0.054) : 0,
    glance: react ? (byte ? -1 : 1) * check : 0,
    press: byte && !react ? bell(t - 0.57, 0.089) + 0.73 * bell(t - 0.79, 0.096) : 0,
  };
}

// Choose the rhythm once, even if the player leaves the text on screen.
// Some scenes supply the spoken line, others just a cue name.
function delivery(line, seed) {
  const text = typeof line === 'string' ? line : line?.text;
  const phrase = typeof text === 'string' ? text : '';
  let rhythm = seed;
  for (let i = 0; i < phrase.length; i++) rhythm = (rhythm * 31 + phrase.charCodeAt(i)) & 255;
  const pause = phrase.search(/[,!?…—.]/);
  const split =
    pause > 0 && pause < phrase.length - 1
      ? clamp(pause / phrase.length, 0.28, 0.68)
      : 0.35 + 0.022 * (rhythm % 6);
  return {
    breakAt: split * 2.64,
    speed: 18.4 + (rhythm % 6),
    question: phrase.endsWith('?'),
    delay: (rhythm % 5) * 0.037,
  };
}

export class Performance {
  constructor(seed = 0) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.flinch = 0;
    this.lean = this.catchEye = this.smug = this.recoil = this.check = this.press = this.side = 0;
    this.voice = this.attention = this.hush = this.mood = this.shock = this.amused = 0;
    this.turn = this.eyes = this.neck = this.gesture = this.syllable = this.nod = 0;
    this.age = 0;
    this.line = this.role = null;
  }

  update(t, a) {
    const dt = clamp(t - (this.previous ?? t), 0, 0.1);
    if (a?.reduced || t < this.previous || t - this.previous > 0.45) this.reset();
    this.previous = t;
    if (a?.reduced) {
      this.turn = a.turn || 0;
      return this;
    }
    const role = a?.speaking ? 1 : a?.listening ? -1 : 0;
    // Most visible walkers are between conversations. Don't evaluate a
    // speech envelope on every idle pedestrian or distant desk.
    if (!role && !a?.turn && !a?.gaze && !a?.shock && !a?.laugh && !a?.mood && !this.role && this.age > 1) {
      if (this.line !== null) {
        this.reset();
        this.age = 2;
      }
      return this;
    }
    const line = a?.line ?? role;
    if (line !== this.line || role !== this.role) {
      this.age = 0;
      this.rhythm = delivery(line, this.seed);
      this.line = line;
      this.role = role;
    } else this.age += dt;
    const age = this.age;
    const aside = role && a?.aside;
    const cue = a?.interruption;
    const shared = aside ? (a.sharedAge ?? age) : 0;
    const seen = aside ? noticed(shared, role === 1) : 0;
    this.side = aside || 0;
    this.catchEye = seen;
    this.lean = aside ? smooth(shared, 0, 0.36) * (1 - smooth(shared, 2.62, 3.2)) * (1 - seen) : 0;
    this.smug = cue?.smug || 0;
    this.recoil = cue?.recoil || 0;
    this.check = cue?.check || 0;
    this.press = cue?.press || 0;
    this.flinch = cue?.flinch || 0;
    const { breakAt, speed, question, delay } = this.rhythm;
    const beat = age * (1 + 0.043 * (this.seed % 4));
    const speech = role === 1 ? clamp((2.93 - beat) / 0.28, 0, 1) * (1 - 0.94 * seen) : 0;
    const listening = role === -1 ? clamp((3.5 - beat) / 0.7, 0, 1) : 0;
    this.voice = damp(this.voice, speech, 16, dt);
    this.attention = damp(this.attention, listening, 9, dt);
    this.hush = damp(this.hush, a?.whisper ? speech : 0, 11, dt);
    this.mood = damp(this.mood, clamp(a?.mood || 0, -1, 1), 9, dt);
    const surprise = aside ? bell(shared - (role === 1 ? 1.355 : 1.065), 0.146) : 0;
    this.shock = damp(this.shock, Math.max(a?.shock || 0, 0.79 * surprise), 22, dt);
    this.amused = damp(this.amused, a?.laugh || 0, 13, dt);

    const stress =
      bell(beat - 0.34, 0.17) +
      0.66 * bell(beat - 0.68, 0.12) +
      0.91 * bell(beat - breakAt - 0.46 - delay, 0.23) +
      (question ? 0.62 * bell(beat - 2.47, 0.16) : 0);
    const pause = Math.max(bell(beat - breakAt, 0.175), bell(beat - 2.31, 0.115));
    const syllable = (0.5 + 0.5 * Math.sin(beat * speed + 0.82 * Math.sin(beat * 8))) ** 1.6;
    this.syllable = damp(
      this.syllable,
      speech * (1 - pause) * (0.09 + 0.74 * syllable + 0.24 * stress),
      32,
      dt,
    );
    this.gesture = damp(this.gesture, speech * stress, 15, dt);
    const agree =
      bell(beat - 0.66 - delay, 0.145) +
      0.58 * bell(beat - 1.01 - delay, 0.117) +
      (question ? 0.83 * bell(beat - 2.76 - delay, 0.18) : 0);
    this.nod = damp(this.nod, this.mood < -0.2 ? 0 : listening * agree, 17, dt);

    // Dart the eyes first. Keep the head following while the body catches up.
    // Check the room during the gap in a whispered line. The eyes
    // return to the listener before the next syllable.
    const check = (this.seed % 2 ? 1 : -1) * this.hush * bell(beat - breakAt + 0.09, 0.19);
    const peek = aside ? noticed(shared + 0.17, role === 1) : 0;
    const aim = clamp(
      (a?.gaze || 0) * (1 - peek) + (aside ? -aside * peek : 0.69 * check) + (cue?.glance || 0),
      -1,
      1,
    );
    this.turn = damp(this.turn, a?.turn || 0, 7.5, dt);
    this.eyes = damp(this.eyes, clamp(aim + 1.7 * ((a?.turn || 0) - this.turn), -1, 1), 26, dt);
    this.neck = damp(this.neck, aim, 10, dt);
    return this;
  }
}

// One room clock keeps the boss, the witness and the panel in sync.
// An ordinary witness walks in before speaking. A debating group
// already has the floor and changes speaker in place.
export function meetingCast(room, motion) {
  if (room.presenting && !room.reduced) {
    const show = room.presenting;
    const interruption = cutIn(show);
    const caught = show.phase === 'react' && show.success;
    const speaking = show.phase !== 'react' && show.attacker === (room.speaker || room.week.scene.actor);
    return {
      testimony: !speaking,
      interruption,
      offender: show.attacker,
      speaking,
      line: show.phase,
      mood: caught ? 1 : show.attacker ? -0.6 : 0,
      shock: caught ? interruption?.shock || 0 : 0,
      laugh: caught ? bell(show.elapsed - 0.76, 0.36) : 0,
      present: show.attacker ? 0 : 1,
    };
  }
  if (!room.seated || room.reduced) return null;
  const { age, speaking, speaker, cue, present } = motion;
  const testimony = !!speaker && (room.debate ? speaking < 2.75 : speaking > 1 && speaking < 3.48);
  const showing = cue === 'slide' ? bell(age - 0.86, 0.21) : 0;
  const verdict = cue === 'win' || cue === 'loss';
  const upset = verdict ? bell(age - 0.53, 0.23) : 0;
  return {
    testimony: !!testimony,
    witness: testimony ? room.advocatePoint : null,
    speaking: !testimony,
    line: testimony ? speaker : room.meetingLine || cue,
    mood: cue === 'win' ? 1 : cue === 'loss' ? -1 : present * 0.75,
    shock: Math.max(showing, upset),
    laugh: cue === 'slide' ? bell(age - 1.48, 0.43) : 0,
    present,
  };
}

export function conversation(people) {
  if (!people.talking) return null;
  if (people.gesture) {
    const age = people.city.time - people.gesture.at;
    const joke = people.gesture.kind === 'joke';
    return {
      line: people.gesture,
      listening: age < 0.87,
      speaking: joke && age >= 0.87,
      mood: joke ? 1 : -1,
      laugh: joke ? bell(age - 0.62, 0.39) + 0.55 * bell(age - 1.23, 0.24) : 0,
      shock: joke ? 0.27 * bell(age - 0.18, 0.12) : bell(age - 0.23, 0.15),
      gaze: joke ? 0 : -0.77 * bell(age - 0.68, 0.24),
    };
  }
  const { trust, memory } = people.current;
  // A new answer can go against an established friendship.
  const answer = memory && memory.beat === people.beat ? (memory.last ?? memory.first) : undefined;
  return {
    speaking: true,
    line: answer == null ? 'hello' : memory.last == null ? 'reply' : 'ending',
    mood: answer == null ? clamp(trust / 2, -1, 1) : answer ? -1 : 1,
  };
}

// Different speakers blink at different times, with an occasional quick
// second blink. A flinch can interrupt the idle blink.
export function blinkAt(time, seed, flinch = 0) {
  const period = 3.24 + (seed % 5) * 0.237;
  const f = ((time + seed * 0.87) % period) - 1.8;
  return Math.max(flinch, bell(f, 0.064), seed % 3 === 1 ? 0.92 * bell(f - 0.24, 0.055) : 0);
}
