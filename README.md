# NEON RIFT

A mobile-first arcade survival game built with vanilla HTML, CSS and Canvas. No build step or game engine is required.

## Play

Run locally with any static HTTP server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. GitHub Pages deployment is not currently enabled; the Pages URL below is not a live deployment:
`https://zekainstabot.github.io/random/`

## Controls

- **Touch / mouse:** press and drag to steer.
- **Keyboard:** WASD or arrow keys.
- The ship fires automatically at the nearest enemy.
- Collect energy shards to level up and choose an upgrade.
- Press **P** or **Esc** to pause; press **Shift** to dash.

## Features

- Thirteen enemy archetypes, elite modifiers and three boss variants.
- Automatic targeting, projectile combat, boss phases and telegraphed attacks.
- A broad upgrade pool with weapon evolutions, drones, shields and defensive systems.
- XP progression, missions, achievements, daily credits, ship cosmetics and local run records.
- Responsive portrait/desktop layout, touch controls, pause/resume and reduced-shake setting.
- Best score and meta-progression saved locally when browser storage is available; gameplay remains usable if storage is blocked.

## Development and tests

The game source is organized into ordered `src/` feature sections: core setup, progression, runtime, bosses, combat, upgrades/evolutions, world simulation, rendering and input. Persistence is a native ES module in `storage.mjs`, and pure geometry/formatting helpers live in `math.mjs`, and static mission/cosmetic data lives in `catalogs.mjs`, and pointer/keyboard/UI event wiring is now an independent `src/input.mjs` module, and Canvas rendering is provided by `src/render.mjs` through a state-reader API, while boss phases, volleys and defeat rewards are encapsulated in `src/bosses.mjs`, while firing, projectile effects, enemy rewards and XP progression are handled by `src/combat.mjs`; upgrade and evolution definitions are isolated in `src/upgrade-catalog.mjs`, while selection, eligibility and choice application live in `src/upgrade-system.mjs`; dash movement and incoming damage handling are isolated in `src/player-actions.mjs`, and missions, lifetime milestones, achievements, records, daily rewards and cosmetics are handled by `src/progression.mjs`. Each receives live state through explicit accessors. These modules are imported explicitly. `scripts/build.mjs` assembles the shared-scope gameplay sections into the browser-ready `game.js` bundle; the deployed page still needs no framework or runtime dependencies. After editing a source module, regenerate the bundle with `node scripts/build.mjs`. CI verifies the bundle is up to date. Run the source smoke test:

```sh
node tests/smoke.mjs
```

Run browser end-to-end tests (requires Playwright and Chromium):

```sh
npm install --no-save playwright
npx playwright install chromium
node tests/browser-e2e.mjs
```

GitHub Actions runs source checks and browser E2E checks on pushes to `main`. Browser tests use Chromium emulation; they are not a substitute for testing on a physical phone.
