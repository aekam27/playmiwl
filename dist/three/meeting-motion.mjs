import { T, clamp, damp, pi } from './mesh.mjs';
import { mix, bell } from './surface.mjs';

const ease = (n) => T.MathUtils.smoothstep(n, 0, 1);

// The simulation reserves or releases the chair immediately. Keep the
// previous rendered position for the short hop, including a quick reversal.
export class MeetingMotion {
  seat = 0;
  x = 0;
  z = 0;
  hop = 0;
  progress = 1;
  age = 0;
  speaking = 0;
  turn = 0;
  target = 0;
  present = 0;
  pride = 0;
  slump = 0;
  surprise = 0;

  update(m, dt) {
    const { office: r, p } = m;
    const seated = !!(r?.seated || r?.presenting);
    const calm = m.settings.reduced;
    const reset = !r || this.room !== r || calm;
    if (reset) {
      this.progress = 1;
      this.seat = +seated;
      this.present = this.pride = this.slump = this.surprise = this.turn = this.speaking = 0;
      this.cue = null;
      this.speaker = null;
    } else if (this.seated !== seated) {
      this.fromX = this.x;
      this.fromZ = this.z;
      this.fromSeat = this.seat;
      this.fromHop = this.hop;
      this.progress = 0;
    }
    this.room = r;
    this.seated = seated;
    this.progress = Math.min(1, this.progress + dt / (seated ? 0.39 : 0.3));
    const u = ease(this.progress);
    this.x = u === 1 ? p.x : mix(this.fromX, p.x, u);
    this.z = u === 1 ? p.z : mix(this.fromZ, p.z, u);
    this.seat = u === 1 ? +seated : mix(this.fromSeat, +seated, u);
    this.hop = u === 1 ? 0 : this.fromHop * (1 - u) + Math.sin(u * pi) * (seated ? 0.42 : 0.26);
    if (!seated || calm || r.presenting) {
      this.target = 0;
      if (r?.presenting) {
        this.pride = this.slump = this.surprise = 0;
        const show = r.presenting;
        if (!calm) {
          this.target =
            show.phase === 'plug' || show.phase === 'link'
              ? -0.39
              : show.attacker === 'byte'
                ? 0.48
                : show.attacker === 'vesper'
                  ? -0.48
                  : -(show.aim - 1) * 0.32;
          if (show.phase === 'react') {
            if (show.success) this.pride = bell(show.elapsed - 0.34, 0.26);
            else this.slump = bell(show.elapsed - 0.62, 0.52);
          } else if (show.attacker) this.surprise = bell(show.elapsed - 0.19, 0.16);
        }
      }
      this.cue = this.speaker = null;
      this.present *= Math.exp(-18 * dt);
      this.turn = damp(this.turn, this.target, 12, dt);
      return;
    }

    // Day one has two takes. He either has the original slide in his bag
    // or has to sit through the meeting while Vesper takes the credit.
    const shift = m.story === m.shuttle && m.firstShift.street;
    const opening = shift?.reviewed && r.week.day === 0 && r.week.page === 'choice';
    const cue = opening ? (shift.proof || shift.reclaimed ? 'slide' : 'loss') : r.verdict || 'listen';
    if (cue !== this.cue) {
      this.cue = cue;
      this.age = 0;
    }
    this.age += dt;
    if (r.testifying !== this.speaker) {
      this.speaker = r.testifying;
      this.speaking = 0;
    }
    this.speaking += dt;
    const a = this.age;
    const reveal = cue === 'slide' ? ease((a - 0.42) / 0.38) * ease((4.8 - a) / 0.6) : 0;
    this.present = damp(this.present, reveal, 23, dt);
    this.surprise = damp(this.surprise, cue === 'listen' ? 0 : bell(a - 0.47, 0.18), 22, dt);
    this.pride = damp(this.pride, cue === 'win' ? bell(a - 0.76, 0.44) : 0, 16, dt);
    this.slump = damp(
      this.slump,
      cue === 'loss' ? ease((a - 0.62) / 0.27) * ease((3.4 - a) / 0.75) : 0,
      16,
      dt,
    );

    // Eyes arrive before the neck, then the torso. Use the witness's
    // moving position even when two people trade turns at a hearing.
    const point = this.speaker && r.advocatePoint;
    const toward = point ? Math.atan2(-point.x, point.z - r.p.z) : 0;
    const listen = point
      ? ease((this.speaking - (r.debate ? 0.09 : 1.06)) / 0.24) * ease((3.53 - this.speaking) / 0.65)
      : 0;
    const aside = cue === 'listen' ? 0 : cue === 'loss' ? bell(a - 1.1, 0.67) : bell(a - 0.82, 0.35);
    this.target = mix(-0.23 - 1.19 * aside, toward, listen);
    this.turn = damp(this.turn, this.target, 9, dt);
  }

  prepare(p) {
    if (!this.seated) return;
    p.heading = pi - 0.49;
    if (p.reduced) return;
    const glance = this.target - this.turn;
    p.attention = clamp(glance * 2, -1, 1);
    p.expression = {
      side: clamp(glance * 2.7, -1, 1),
      wide: this.surprise,
      doubt: this.slump,
      squint: this.slump * 0.88,
      wink: this.present * bell(this.age - 1.04, 0.09),
      up: this.pride * 0.62 - this.slump * 0.72,
    };
  }

  pose(owl) {
    const { seat, hop, pride, slump, surprise, present, turn } = this;
    if (!seat && !hop) return;
    const { body, face } = owl;
    const nod = this.speaker ? bell(this.speaking - 1.92, 0.13) + 0.53 * bell(this.speaking - 2.25, 0.1) : 0;
    const lift = hop * 2;
    body.position.y += 0.1 * pride * seat - 0.071 * slump * seat;
    body.rotation.y += turn * 0.3 * seat;
    body.rotation.x += (0.19 * slump - 0.12 * pride) * seat + 0.14 * lift;
    face.neck.rotation.y += (0.49 + turn * 0.7) * seat;
    face.neck.rotation.x += (0.22 * nod + 0.26 * slump - 0.16 * surprise) * seat - 0.12 * lift;
    face.neck.rotation.z += seat * (0.17 * slump - 0.14 * present - 0.19 * pride);
    face.frames.position.y += seat * (0.061 * surprise - 0.057 * slump);
    face.jaw.rotation.x += seat * (0.55 * surprise + 0.44 * pride);
    for (const { s, leg, lift: arm } of owl.limbs) {
      leg.position.z += 0.27 * seat;
      leg.position.y += 0.09 * lift - 0.04 * seat;
      leg.rotation.x -= 0.52 * seat;
      arm.shoulder.rotation.z += (1.04 + s * 0.19) * lift + (2.14 + s * 0.17) * pride * seat;
      const reach = s === 1 ? present : slump * seat;
      arm.shoulder.rotation.z += 1.6 * reach;
      arm.shoulder.rotation.y -= (s === 1 ? 1.85 : 2.26) * reach;
      arm.shoulder.rotation.x -= (s === 1 ? 0.42 : 1.04) * reach;
      arm.hand.rotation.y -= (s === 1 ? 0.52 : 1.03) * reach;
      arm.wrist.rotation.y -= 0.49 * reach;
      arm.hand.scale.x += 0.31 * reach;
    }
  }
}
