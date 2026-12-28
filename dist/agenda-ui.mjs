import { openRepair, witnessLabel } from './reconcile-ui.mjs';
import { openCase } from './plot-ui.mjs';
import { meetings, timeLabel } from './workday.mjs';
import { rideJournal } from './ride-talk-ui.mjs';
import { venues } from './after-hours.mjs';

export function agendaUI({ el, button, open, body, close, go, draw }) {
  function sleep(m) {
    if (!m.routine.goHome()) return;
    close();
    draw();
  }
  function bedButton(m) {
    const c = m.clock;
    const b = button(
      (m.atHome ? 'Sleep in bed' : 'Shuttle home') + ' · ' + timeLabel(c.wake) + ' wake-up',
      () => sleep(m),
      'shiftSleep',
      true,
    );
    b.disabled = !c.canSleep;
    return b;
  }
  function sleepEstimate(m) {
    const c = m.clock;
    return el(
      'p',
      c.drinks +
        ' highball' +
        (c.drinks === 1 ? '' : 's') +
        ' · Wake at ' +
        timeLabel(c.wake) +
        (c.wakeRisk ? ' · ' + c.wakeRisk : ''),
      c.wake >= 570 ? 'timeRisk' : 'timeTip',
    );
  }
  function nightPlan(m, game) {
    const c = m.clock;
    if (c.now >= 1080) {
      body.append(sleepEstimate(m));
      if (!game) body.append(bedButton(m));
    }
  }
  function homeLinks(m) {
    if (
      m.atHome ||
      m.job ||
      m.story.race ||
      m.story.floor ||
      m.story.inHearing ||
      m.office?.ride ||
      m.transition
    )
      return;
    const d = m.residence;
    const pin = button(
      'Route to ' + d.building,
      () => {
        if (m.office?.seated) m.leaveSeat(false);
        if (m.office) m.office.returning = true;
        m.pin = d;
        m.save();
        close();
      },
      'pinHome',
    );
    body.append(pin);
    if (m.clock.now < 1080 && m.clock.canSkip)
      body.append(button('Shuttle home · ' + d.building, () => sleep(m), 'rideHome'));
  }
  function invitation(m) {
    const c = m.clock,
      p = c.friend;
    const row = el('div', null, 'shiftInvite');
    row.append(el('div', p.first + '  ·  “Meet at Off the Clock? First dance is free.”'));
    const ride = button(
      'Meet ' + p.first + ' →',
      () => {
        // The invitation is a real contact. Accepting it does not award trust.
        m.after.trust(p, 0);
        m.after.chooseGuest(p.id);
        go(venues[0]);
      },
      'meetTonight',
    );
    ride.disabled = !m.after.canTravel;
    row.append(ride);
    return row;
  }
  function venuePlan(m) {
    const c = m.clock,
      options = m.after.choices;
    if (!options.length) return;
    const first = c.preview(options[0][0]);
    const later = first.begins > c.now;
    if (later)
      body.append(
        el(
          'p',
          'Starts at ' +
            timeLabel(first.begins) +
            '. Ordering or joining skips ahead.' +
            (c.pending ? ' You’ll miss your remaining meetings.' : ''),
          c.pending ? 'timeRisk' : 'timeTip',
        ),
      );
    const bar = options.find((o) => o[0] === 'cocktail');
    if (bar) {
      const next = c.preview('cocktail');
      const warning = !m.wallet.salary
        ? ''
        : next.wake >= 690
          ? ' · Miss both meetings'
          : next.wake >= 570
            ? ' · Miss stand-up'
            : '';
      body.append(
        el(
          'p',
          c.drinks +
            (c.drinks === 1 ? ' highball' : ' highballs') +
            ' so far · Next highball → ' +
            timeLabel(next.wake) +
            ' wake-up' +
            warning,
          warning ? 'timeRisk' : 'timeTip',
        ),
      );
    }
  }
  function card(m, waking) {
    const c = m.clock;
    const dial = el('div', null, 'timeScene');
    dial.dataset.period = c.period;
    const label = el('div');
    label.append(
      el('small', waking ? m.residence.building : 'Day ' + c.day + '  /  ' + c.period),
      el('strong', c.label),
    );
    if (waking && c.bedtime)
      label.append(
        el(
          'span',
          'Asleep at ' +
            timeLabel(c.bedtime) +
            ' · ' +
            c.lastDrinks +
            ' highball' +
            (c.lastDrinks === 1 ? '' : 's'),
        ),
      );
    else label.append(el('span', c.off ? 'Between jobs' : c.site.building + ' · L' + c.site.floor));
    dial.append(label, el('i', null, 'timeOwl'));
    body.append(dial);
    rideJournal(m, body, el);
    if (waking) {
      const line =
        c.missedCount === 2
          ? '“I dreamed I was giving the update. Apparently I was giving it to my pillow.”'
          : c.missedCount === 1
            ? '“One alarm down. One meeting left. Where’s my other shoe?”'
            : '“Up before my alarm. Somebody tell the board.”';
      body.append(
        el(
          'p',
          c.off ? 'A quiet morning to look for work. Check the inbox for your next role.' : line,
          'wakeLine',
        ),
      );
    }
    if (!c.off) {
      const list = el('div', null, 'morningList');
      for (const [i, slot] of meetings.entries()) {
        const flag = 1 << i,
          late = !!(c.missed & flag),
          done = !!(c.attended & flag),
          madeUp = !!(c.repaired & flag);
        const row = el('section');
        row.dataset.result = late && !madeUp ? 'late' : done || madeUp ? 'done' : 'next';
        const info = el('div');
        info.append(
          el('strong', slot.title),
          el(
            'span',
            late
              ? c.host(i).first + (madeUp ? ' got your notes' : ' covered your slot')
              : c.recordedHost(i).first + ' · ' + c.site.building,
          ),
        );
        const aside = c.today.line(i);
        if (aside) info.append(el('span', aside, 'groupStatement'));
        if (done && c.statements[i]) info.append(el('span', c.statement(i), 'groupStatement'));
        row.append(
          el('time', timeLabel(slot.at)),
          info,
          el(
            'b',
            done
              ? 'Attended'
              : madeUp
                ? 'Caught up'
                : late
                  ? 'Missed'
                  : c.now >= slot.at
                    ? 'Live'
                    : 'Upcoming',
          ),
        );
        list.append(row);
      }
      body.append(list);
      if (c.pending && m.people.alliances.active)
        body.append(
          el('p', m.people.alliances.briefing() + ' · See Office chat in the notebook.', 'timeTip'),
        );
      if (c.penalty)
        body.append(
          el(
            'p',
            'Next review · Trust −' +
              c.penalty +
              '. ' +
              (c.makeup
                ? c.atOffice
                  ? 'Catch up with ' + c.host(c.makeup & 1 ? 0 : 1).first + ' below.'
                  : 'Return to ' + c.site.building + ' today to make up missed work.'
                : 'Your earlier absence is still on file.'),
            'timeRisk',
          ),
        );
      if (c.pending)
        body.append(
          el(
            'p',
            c.atOffice
              ? 'Join here or take your meeting seat.'
              : 'Reach ' +
                  c.site.building +
                  ' within 30 minutes of the start. You can join early once inside.',
            'timeTip',
          ),
        );
      if (c.atOffice) {
        if (c.canJoin) {
          const i = meetings.indexOf(c.next);
          for (const [index, e] of m.people.fallout.repair.witnesses.entries())
            body.append(
              button(
                witnessLabel(m, e),
                () => {
                  openRepair(m, e, 'daily', () => {
                    open('today', null, c.meetingMessage(i));
                    draw();
                  });
                },
                index ? 'dailyWitness' + index : 'dailyWitness',
              ),
            );
          const f = m.plots.here;
          if (f?.mask === 3 && !f.exposed)
            body.append(
              button(
                'Present evidence at ' + c.next.title,
                () => {
                  openCase(m, 'daily', () => {
                    if (c.attend(i)) {
                      open('today', null, c.meetingMessage(i));
                      draw();
                    }
                  });
                },
                'speakAtMorning',
              ),
            );
          body.append(
            button(
              'Join ' + c.next.title + ' →',
              () => {
                const host = c.host(i);
                if (c.attend(i)) {
                  open(
                    'today',
                    null,
                    c.meetingMessage(i) ??
                      host.first +
                        '  ·  ' +
                        (i === 0
                          ? '“Thanks for the update. I’ll put your name next to the work this time.”'
                          : '“I have your notes. I can take it from here.”'),
                  );
                  draw();
                }
              },
              'joinMorning',
              true,
            ),
          );
        }
        if (c.makeup) {
          const host = c.host(c.makeup & 1 ? 0 : 1);
          const follow = button(
            'Catch up with ' + host.first + ' · 45 min',
            () => {
              if (c.followUp()) {
                open('today', null, host.first + '  ·  “The notes are in. Thanks for following up.”');
                draw();
              }
            },
            'catchUp',
            true,
          );
          follow.disabled = !c.canSkip;
          body.append(follow);
        }
      } else if (!m.routine.inBed && (c.pending || c.makeup)) {
        const commute = button(
          'Shuttle to ' + c.site.building + ' · 10 min',
          () => {
            if (c.commute()) {
              draw();
              close();
            }
          },
          'goOffice',
          true,
        );
        commute.disabled = !m.after.canTravel;
        body.append(commute);
      }
    } else body.append(el('p', 'No team meetings today. Your next contract starts a fresh schedule.'));
    if (m.routine.inBed) {
      body.append(
        button(
          'Get out of bed',
          () => {
            m.routine.start();
            close();
          },
          'riseNow',
          true,
        ),
      );
      return;
    }
    if (m.pool.trip || m.pool.available)
      body.append(
        button(
          m.pool.trip
            ? 'Carpool · Check trip'
            : m.pool.evening
              ? 'Drive the team to dinner or a party →'
              : 'Carpool · Pick up coworkers →',
          () => open('pool'),
          'planCarpool',
          m.pool.evening,
        ),
      );
    if (c.now < 1080) {
      const end = button(
        c.pending
          ? c.atOffice
            ? 'Attend meetings & work until 6 PM'
            : 'Skip remaining meetings · 6 PM'
          : 'Finish work · 6 PM',
        () => {
          if (c.evening()) {
            open('today');
            draw();
          }
        },
        'finishWork',
        !c.pending && !c.makeup,
      );
      end.disabled = !c.canSkip;
      body.append(end);
    } else {
      if (c.now < 1575) body.append(invitation(m));
      nightPlan(m, false);
    }
    if (!c.canSkip && !m.routine.inBed)
      body.append(el('p', 'Finish the current activity and get back on foot to skip time.', 'timeTip'));
    else if (m.office && c.invited)
      body.append(el('p', 'Step outside to catch the shuttle to the club.', 'timeTip'));
    homeLinks(m);
    body.append(button(waking ? 'Start the day →' : 'Return to city', close, 'shiftResume'));
    const info = el('details');
    info.append(
      el(
        'summary',
        'Attendance · ' +
          c.totalMissed +
          ' missed · ' +
          c.streak +
          (c.streak === 1 ? ' day' : ' days') +
          ' on time',
      ),
      el(
        'p',
        'Each second in the city advances a minute. Menus and conversations pause time. Work milestones still determine pay and bills.',
      ),
      el(
        'p',
        'Meetings you miss cost trust with the person covering for you. Up to two points count against the next three-week review. Catch up in the office before bed to repair it.',
      ),
      el(
        'p',
        'Miwl normally wakes at 7:30 AM. A very late night pushes the alarm back. Two highballs mean a 10:10 AM start, three or more mean 12:15 PM. Zero-proof drinks do not count. The last shuttle runs at 4 AM.',
      ),
    );
    body.append(info);
  }
  return { card, bedButton, nightPlan, invitation, venuePlan, sleep };
}
