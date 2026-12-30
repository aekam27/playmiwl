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

## Play the downloadable edition

[Download Miwl Standalone 1.0.0](https://github.com/aekam27/playmiwl/releases/download/v1.0.0/Miwl-Standalone-1.0.0.zip) · [Release notes and checksum](https://github.com/aekam27/playmiwl/releases/tag/v1.0.0)

Extract the entire ZIP, open the folder that contains `START-HERE.txt` in a terminal, and run this with Node.js 24 or later.

```sh
node serve.mjs
```

Open [127.0.0.1:8765](http://127.0.0.1:8765/) and leave the terminal open while playing. The ZIP contains the built game and its local server. You can play the 3D career, desk challenge, Sky Rush and classic game offline once Node is installed. External links, including the separate 2D site, require an internet connection. Press Ctrl+C to stop the server.

The server listens only on this computer. You can set `PORT` if 8765 is busy. Continue with the same browser profile, address and port to access local progress. The hosted game has its own saves.

## Run from source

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

After `npm ci`, use `npm test` for the game rules and replays. The full release check also requires the Info-ZIP `zip` and `unzip` commands on macOS or Linux.

```sh
npm run check
npx playwright install chromium
npm run test:browser
```

- `npm run test:migration` checks the source server’s routes, content types and missing pages.
- `npm run test:release` adds a temporary file, deletes it, rebuilds and verifies that the old URL now returns 404. It also checks failed builds and recovery in a disposable copy.
- `npm run package` rebuilds the game and writes the versioned ZIP and `SHA256SUMS` in `release/`. Both `site-build/` and `release/` are generated directories. Keep your own files outside them.
- `npm run test:package` checks the digest, extracts the archive, compares the game files and starts the packaged server. `npm run check` runs all four checks above and `npm test`.
- `npm run test:browser` uses Chromium with external requests blocked. It checks the first morning, return to a saved career, touch controls in the desk challenge, Sky Rush and the classic game. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an existing compatible Chrome installation.
- To preview just the production build, run `npm run build` followed by `npm run dev -- --release`.

## Credits

Built with JavaScript, Three.js and Codex. See [artwork, sound and illustration prompts](ASSETS.md) for the asset credits. The repository includes the licenses for [Three.js](dist/vendor/three-LICENSE.txt), [QR Code Generator](dist/vendor/qrcode.mjs) and the [bundled fonts](dist/fonts/).
