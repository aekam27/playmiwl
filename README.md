# Miwl – Survive Corporate Life

[![Miwl the owl races to his first meeting with a briefcase full of charts and a leaking coffee.](dist/art/miwl-cover.jpg)](https://playmiwl.com/)

**[Play Miwl in your browser](https://playmiwl.com/)** · [Field guide](GAMEPLAY.md) · [How the game works](CODE.md) · [Art and sound](ASSETS.md)

Miwl is 23. It’s his first day at work, and his boss has already put his own name on Miwl’s slide. Even the coffee stain is still there.

Get out of bed, pick up a coworker and find the slide before the meeting starts. What you say on the drive can change who speaks up for you in the boardroom. Get through your first appraisal and you might end up running the team, working for your rival or starting a company of your own.

## Start playing

Choose **Start 3D career** to wake up in Quay Flats. Follow the gold markers to the office. If you have a few minutes, try the [desk challenge](https://playmiwl.com/#survival) or [fly between the towers](https://playmiwl.com/#flight).

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move or drive | WASD or arrow keys | Move the stick |
| Talk, get in or interact | E | Tap the action button |
| Run or boost | Shift | Hold Sprint or Turbo |
| Take off or land | F | Tap Fly or Land |
| Open the map | M | Tap Map |

The 3D world uses WebGL 2. Progress stays in the current browser. The [field guide](GAMEPLAY.md) covers controls, story choices and career paths, including spoilers.

## Run locally

Use Node.js 24 or later. From the project folder, run the following commands.

```sh
npm ci
npm run dev
```

Open [127.0.0.1:8765](http://127.0.0.1:8765/). The game runs without an account, API keys or a database.

## Explore the source

The files in [dist/](dist/) are the editable game source. The build writes a separate static site to `site-build/`.

- [City simulation](dist/roam.mjs) handles walking, traffic, vehicles and building entrances.
- [3D view](dist/three/roam-view.mjs) draws Harbour City. [Miwl’s model](dist/three/miwl.mjs) handles his movements and expressions.
- [First morning](dist/first-shift.mjs) connects the commute, missing slide and meeting.
- [Relationships](dist/relationships.mjs) tracks trust and how coworkers respond to your decisions.

This standalone edition omits the hosted site's analytics and administration tools. Game files in `dist/` refresh automatically after verified releases on [playmiwl.com](https://playmiwl.com/). This repository maintains its own documentation, tests and build tools.

## Test and build

```sh
npm test
npm run test:migration
npm run build
npm run dev -- --release
```

The tests exercise the game rules, replay routes, controls, saved progress and static file serving. The last command serves the bundled game at the same local address.

## Credits

Built with JavaScript, Three.js and Codex. See [artwork, sound and illustration prompts](ASSETS.md) for the asset credits. The repository includes the licenses for [Three.js](dist/vendor/three-LICENSE.txt), [QR Code Generator](dist/vendor/qrcode.mjs) and the [bundled fonts](dist/fonts/).
