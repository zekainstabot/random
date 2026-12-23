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

The game is split into a lightweight HTML shell (`index.html`), a storage/persistence module (`storage.js`), and the vanilla JavaScript runtime (`game.js`). It still runs directly from a static host with no build step or runtime dependencies. Run the source smoke test:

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
