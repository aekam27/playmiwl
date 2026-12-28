// Only story stages carry a mission. Negative indices keep them out of
// the island map, daily leaderboards and the regular Sky Rush challenge.
export const itinerary = [
  ['rally', 'Shuttle rally'],
  ['bike', 'Bike pursuit'],
  ['office', 'The live demo'],
  ['flight', 'Sky Rush'],
  ['byte', 'The hearing'],
  ['rally', 'The appeal'],
];
export const stops = [
  { name: 'NORTH GATE', side: -82, x: 1750 },
  { name: 'NIGHT DESK', side: 82, x: 3550 },
  { name: 'DISPATCH', side: -82, x: 5650 },
].map((stop) => ({ ...stop, w: 320, half: 39 }));
export const riders = ['Nia', 'Sam', 'Ari', 'Jo', 'Kai', 'Bea', 'Zoe', 'Lee', 'Dev', 'Al', 'Ada', 'Max'];
const claims = [
  ['Nobody waits for that bus!', 'The driver saw a queue.'],
  ['Miwl caused the error!', 'The backup predates Miwl.'],
  ['The fix never worked!', 'All twelve booked at 11:45 pm.'],
  ['Nobody asked for a ride!', 'Twelve riders signed on Thursday.'],
];

export function assignment(w, gentle = false) {
  const [mission, name] = itinerary[w.day];
  const base = {
    mission,
    name,
    depth: true,
    index: -1,
    world: 0,
    day: w.day,
    heading: w.name + ' · ' + name,
  };
  const retry = Math.min(w.retries, 3);
  const ease = retry * 0.075 + (gentle ? 0.075 : 0) + w.legacy * 0.018;
  switch (w.day) {
    case 0: {
      const need = w.answers[0] === 0 || w.legacy > 0 || retry >= 2 ? 1 : 2;
      return {
        ...base,
        vehicle: 'rally',
        headStart: w.helped ? 108 : 0,
        length: 7200,
        seed: 7627,
        pace: 1.025 - ease,
        stops,
        need,
        goal: 'Beat Bramble or scan ' + need + (need === 1 ? ' stop' : ' stops'),
        brief:
          w.answers[0] === 0
            ? 'Pip covers a stop. Steer through the teal lanes to count riders.'
            : 'Follow the cancelled shuttle route. Teal lanes record waiting riders.',
        destination: 'NIGHT DEPOT',
        rival: 'Bramble',
      };
    }
    case 1: {
      const early = w.records[0]?.first && w.records[0]?.hits >= 1;
      const quiet = w.answers[1] === 1;
      return {
        ...base,
        world: 1,
        vehicle: 'bike',
        seed: 5849,
        length: 8100,
        pace: (quiet ? 0.955 : 1.05) - ease - (early ? 0.024 : 0),
        headStart: (early ? 85 : 0) + (w.helped ? 112 : 0),
        goal: 'Beat Byte to the backup',
        brief: early
          ? 'A rider showed you a shortcut. Keep ahead of Byte to save the screenshot.'
          : quiet
            ? 'Byte hasn’t seen you yet. Use the blue pads to keep your turbo charged.'
            : 'Your reply tipped Byte off. Hit the blue pads to refill turbo.',
        destination: 'BACKUP VAULT',
        rival: 'Byte',
      };
    }
    case 3: {
      const bank = w.confirmations;
      return {
        ...base,
        flight: true,
        bank,
        goal:
          bank >= 12
            ? 'Carry the signatures home'
            : 'Get ' + (12 - bank) + (bank ? ' more ' : ' ') + (bank === 11 ? 'signature' : 'signatures'),
        brief:
          (bank === 2 && !retry && w.answers[3] === 0
            ? 'Pip secured two signatures. '
            : bank === 3 && w.helped && !retry && w.answers[3] === 0
              ? 'Pip and Jo secured three signatures. '
              : bank
                ? bank + ' of 12 already signed. '
                : '') + 'Each ring reaches a rider. Fly through downtown to deliver their replies.',
      };
    }
    case 4: {
      const proof = w.ally || w.timestamp;
      const shorter = w.answers[4] === 0 && proof;
      const testimony = claims.slice();
      if (w.records[0]?.hits) testimony[0] = [claims[0][0], 'Miwl saw riders along the route.'];
      const bonus = w.records[3]?.hits >= 18;
      const hearing = shorter ? testimony.filter((_, i) => i !== 1) : testimony;
      const waves = hearing.length;
      return {
        ...base,
        index: -4,
        world: 2,
        boss: 'byte',
        waves,
        claims: hearing,
        grace:
          (w.answers[4] === 1 ? 0.51 : 0) +
          (bonus ? 0.45 : 0) +
          (w.helped ? 0.52 : 0) +
          w.legacy * 0.1 +
          retry * 0.2,
        goal: 'Expose ' + waves + ' lies',
        brief: shorter
          ? 'Your evidence struck one claim. Follow the teal check.'
          : w.answers[4] === 1
            ? 'Dispatch buys time. Hold the teal check mark.'
            : 'Dodge Byte’s lies. Hold the teal check mark.',
      };
    }
    case 5:
      return {
        ...base,
        world: 2,
        vehicle: 'rally',
        seed: 347,
        length: 5160,
        pace: 0.94 - ease,
        goal: 'Win the appeal race',
        brief:
          'Vesper stayed silent. The vote failed. Race the driver’s signed count back before Bramble closes the hearing.',
        rival: 'Bramble',
        destination: 'FINAL APPEAL',
      };
    default:
      throw Error('Wednesday takes place in the office.');
  }
}

export function prepareHearing(game, stage) {
  // Use a fresh sequence. Practice and island battles share their defaults.
  game.passes = stage.claims.map(([call], index) => {
    const pass = game.passes[index];
    return { ...pass, call, warning: pass.warning + stage.grace };
  });
  game.restDuration = 1.4;
}

// Result strings are reconstructed from numbers. No saved markup or
// server leaderboard is involved.
export function reportFor(stage, game) {
  const stat = { seconds: Math.round(game.elapsed * 100) / 100, hits: 0, first: false };
  const time = stat.seconds.toFixed(2) + ' s';
  if (stage.flight) {
    stat.hits = game.hits;
    const count = Math.min(12, stage.bank + game.hits);
    const passed = count === 12;
    return {
      stat,
      passed,
      title: passed ? 'Twelve voices' : 'A few riders left',
      score: count + ' / 12 signed · ' + game.hits + ' rings',
      detail: passed
        ? 'The board has the riders’ replies. Byte is waiting outside the hearing.'
        : 'Every reply is saved. Reach ' + (12 - count) + ' more on your next flight.',
      message: !passed
        ? '“I’ll keep the line open.” · Pip'
        : game.hits >= 18
          ? '“You bought us extra time to challenge Byte.” · Pip'
          : '“They finally get to speak for themselves.” · Miwl',
    };
  }
  if (stage.boss) {
    stat.hits = game.done;
    return {
      stat,
      passed: game.done === game.waves,
      title: 'The record is clear',
      score: game.done + ' lies challenged',
      detail:
        'The board saw the original screenshot and the booking test. Now someone has to speak for the riders.',
      message: '“You earned this hearing. Take your time.” · Pip',
    };
  }
  stat.hits = game.scans || 0;
  stat.first = game.ahead;
  const passed = stat.first || !!(stage.stops && stat.hits >= stage.need);
  const score =
    (stat.first ? '1st' : '2nd') + ' · ' + time + (stage.stops ? ' · ' + stat.hits + '/3 stops' : '');
  if (!passed) {
    return {
      stat,
      passed,
      score,
      title: stage.vehicle === 'bike' ? 'Byte got there first' : 'Bramble beat you',
      detail: stage.stops
        ? 'Drive through the glowing side of the road. Scanning enough stops counts even if you finish second.'
        : stage.vehicle === 'bike'
          ? 'There’s another backup. Use the blue pads to refill turbo and pass Byte.'
          : 'The driver has another copy. Boost over roadworks to beat Bramble.',
      message: '“You know the bends now. Let’s run it again.” · Pip',
    };
  }
  if (stage.stops)
    return {
      stat,
      passed,
      score,
      title: 'The missing riders',
      detail: stat.hits
        ? 'You saw riders waiting. The log still says zero. Bramble parks the shuttle anyway.'
        : 'The driver saw a queue. The log says zero. Bramble parks the shuttle anyway.',
      message:
        stat.hits && stat.first
          ? '“Take the service road tomorrow. It’s faster.” · A rider'
          : '“I’ll ask Tech for the error report.” · Pip',
    };
  if (stage.vehicle === 'bike')
    return {
      stat,
      passed,
      score,
      title: 'Screenshot recovered',
      detail:
        'The full image shows bookings closing an hour before the shift ends. Pip found the setting. You can fix it together.',
      message: '“Can you make sure they know I helped?” · Pip',
    };
  return {
    stat,
    passed,
    score,
    title: 'The driver signed it',
    detail: 'You made it back before the doors closed. The directors agree to hear your appeal.',
    message: '“All twelve were waiting. I counted them myself.” · The driver',
  };
}
