import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync('dist/index.html', 'utf8'),
  js =
    fs.readFileSync('dist/game.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/alliance-ui.mjs', 'utf8') +
    fs.readFileSync('dist/plot-ui.mjs', 'utf8') +
    fs.readFileSync('dist/fallout-ui.mjs', 'utf8') +
    fs.readFileSync('dist/reconcile-ui.mjs', 'utf8') +
    fs.readFileSync('dist/pressure-ui.mjs', 'utf8') +
    fs.readFileSync('dist/survival-ui.mjs', 'utf8') +
    fs.readFileSync('dist/employment-ui.mjs', 'utf8') +
    fs.readFileSync('dist/venture-ui.mjs', 'utf8') +
    fs.readFileSync('dist/agenda-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/after-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/bills-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/wallet-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/roam-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/ride-talk-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/office-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/colleagues.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/story-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/tenure-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/career-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/appraisal-ui.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('dist/reward-ui.mjs', 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]);
assert.equal(new Set(ids).size, ids.length, 'Unique DOM IDs');
for (const [, id] of js.matchAll(/\$\('([^']+)'\)/g))
  assert.ok(ids.includes(id), `Script control ${id} exists`);
for (const id of [
  'cityStart',
  'jobGrowth',
  'city',
  'cityAct',
  'cityFly',
  'cityStick',
  'cityMap',
  'cityHome',
  'cityMeeting',
  'cityTrack',
  'cityWeek',
  'openWallet',
  'openAfter',
  'dayClock',
  'dayTime',
  'dayNext',
  'todayTab',
  'nightSleep',
  'barReturn',
  'lastCall',
  'afterDialog',
  'nightPlaces',
  'nightStory',
  'nightPolice',
  'afterGame',
  'night0',
  'night1',
  'night2',
  'sayJoke',
  'saySwear',
  'startFight',
  'showBills',
  'walletDialog',
  'showShop',
  'showSlips',
  'walletBody',
  'walletStatus',
  'cityBanter',
  'rideChat',
  'rideThread',
  'rideSwitch',
  'rideSay0',
  'rideSay1',
  'rideSay2',
  'talkNearby',
  'workerFirst',
  'workerSecond',
  'contactList',
  'coworkerDialog',
  'meetingVoices',
  'storyInbox',
  'careerCard',
  'tenureRoute',
  'tenureWork',
  'tenureStats',
  'tenureNotes',
  'nextPeriod',
  'sprintBoard',
  'clearDays',
  'fileDays',
  'careerRoute',
  'careerWork',
  'careerBoard',
  'submitWork',
  'clearWork',
  'nextChapter',
  'careerNotes',
  'appraisalRoute',
  'panelVotes',
  'reviewFile',
  'reviewBook',
  'followWork',
  'openInbox',
  'techLab',
  'incidentChart',
  'demoPhone',
  'labButtons',
  'hallReplies',
  'replyOne',
  'replyTwo',
  'cityStory',
  'cutoff',
  'replyList',
  'citySide',
  'cityRace',
  'weekDialog',
  'testBooking',
])
  assert.ok(ids.includes(id));
for (const id of ['left', 'right', 'jump', 'pause', 'retry', 'reset', 'gentle', 'primaryAction'])
  assert.ok(ids.includes(id));
assert.doesNotMatch(html, /October|November|26 Oct|1 Nov|2 Nov|2026|Back on|out of office/i);
assert.doesNotMatch(html, /officeStart|id="office"|Play story/);
assert.doesNotMatch(js, /launchMission|mode === 'office'/);
assert.match(html, /aria-live="polite"/);
assert.match(js, /pointercancel/);
assert.match(js, /visibilitychange/);
assert.match(js, /lostpointercapture/);
assert.match(html, /Dirt bike/);
assert.match(html, /Rally car/);
assert.match(html, /Daily race/);
console.log(
  'DOM bindings, racing menu, no expired dates, controls, live announcements and input cleanup passed.',
);
assert.match(js, /deniedgoal/, 'Final refusal UI is handled');
assert.match(js, /active\(\)\s*&&\s*!waiting/, 'Simulation requires live play');
assert.match(html, /third attempt can win/, 'Final-level rule is explained in accessible instructions');
assert.ok(ids.includes('attemptCount'), 'Try count is present');

assert.match(html, /Green lanterns save checkpoints/);
assert.doesNotMatch(html + '\n' + js, /Jassi/i, 'Runtime copy has no personal-name self-references');
for (const id of ['message', 'oooDetails', 'oooCopy', 'oooPlayLink', 'copyMessage', 'copyStatus'])
  assert.ok(!ids.includes(id), `Removed email UI ${id} is absent`);
assert.doesNotMatch(html, /The email I was supposed to write|Feature creep included/);
console.log('Instructions and removed email section checks passed.');

const socialMenus = [...html.matchAll(/<nav [^>]*aria-label="Find me online"[^>]*>([\s\S]*?)<\/nav>/g)];
assert.equal(socialMenus.length, 4, 'Menu, disclaimer, help and completion each include profile links');
assert.match(html, /id="disclaimer"[^>]+aria-controls="disclaimerDialog"/);
assert.match(
  html,
  /<dialog id="disclaimerDialog"[^>]*>[^]*?I used Codex to build this website\.[^]*?No cursor was hurt[^]*?three years of Codex and Claude bills[^]*?invoices\./,
);
assert.match(html.split('</main>')[0], /<nav id="homeSocialLinks"/);
const [landing, menu] = html.split('</main>')[0].split('<dialog id="moreDialog"');
assert.match(landing, /href="classic\/" id="original"[^]*href="https:\/\/one-more-trie\.vercel\.app\/" id="secondGame"[^]*id="cityPlayTitle">Start 3D career</);
assert.match(landing, /<title>Miwl – Survive Corporate Life<\/title>/);
assert.match(landing, /<h1 aria-label="Miwl – Survive Corporate Life">/);
assert.match(landing, /Your boss stole your slide/);
assert.match(landing, /<source [^>]*id="officeArt" srcset="art\/late.webp"/);
assert.match(landing, /<meta property="og:image" content="https:\/\/playmiwl\.com\/art\/miwl-cover\.jpg"/);
assert.match(landing, /id="thought"[^]*?id="noteText" aria-live="polite"/);
assert.match(landing, /id="more"[^>]*aria-controls="moreDialog"/);
for (const id of ['officeHook','jobsShortcut','survivalStart','daily','bosses','skyRush','settings','sound','disclaimer','help']) {
  assert.ok(menu.includes('id="' + id + '"'), id + ' available in the menu');
  assert.ok(!landing.includes('id="' + id + '"'));
}
for (const [, menu] of socialMenus) {
  const links = [...menu.matchAll(/<a\s+([^>]+)>/g)].map(([, attrs]) => attrs);
  assert.equal(links.length, 2);
  for (const [label, url] of [
    ['Instagram', 'https://www.instagram.com/aekam27/'],
    ['LinkedIn', 'https://www.linkedin.com/in/jasmeetsinghdhillon2729/'],
  ]) {
    const attrs = links.find((a) => a.includes(`href="${url}"`));
    assert.ok(attrs, label + ' profile is linked');
    assert.ok(attrs.includes('target="_blank"') && attrs.includes('rel="noopener noreferrer"'));
    assert.ok(attrs.includes(`aria-label="${label} (opens in a new tab)"`));
  }
}
assert.match(html, /<nav id="winSocialLinks"[^>]+hidden>/, 'Completion links start hidden');
assert.doesNotMatch(html, /isSelfProfile|<iframe/i);
console.log('Canonical social links, accessible labels and safe new-tab attributes passed.');

assert.match(
  html,
  /<dialog id="rewardDialog" aria-labelledby="rewardTitle" aria-describedby="rewardStorage">/,
);
assert.match(js, /dialog.showModal\(\)/);
assert.match(js, /rewardUI.isOpen\(\)/);
assert.match(html, /A new collectible requires a full run/);
assert.match(html, /No follow, login or message required/);
console.log('Reward modal, completion instructions and input gating passed.');
