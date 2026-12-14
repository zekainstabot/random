# NEON RIFT

A fast, mobile-first arcade survival game built with vanilla HTML, CSS and Canvas.

## Play

Open the GitHub Pages site after the first successful deployment:
`https://zekainstabot.github.io/random/`

## Controls

- **Touch / mouse:** press and drag to steer.
- **Keyboard:** WASD or arrow keys.
- The ship fires automatically at the nearest enemy.
- Collect energy shards to level up and choose an upgrade.
- Press **P** or **Esc** to pause.

## Features

- Three standard enemy archetypes plus a Rift Guardian boss every five waves.
- Automatic targeting and projectile combat.
- Six upgrade paths: damage, fire rate, movement, shard magnet, hull repair and piercing shots.
- XP shards, evolving difficulty, score and locally saved best score.
- Responsive layout, touch controls and reduced-motion-friendly simple effects.
- No build step, game engine, account or external game service required.

## Development

The game is a single self-contained `index.html`. Run it with any static HTTP server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

Run the lightweight source smoke test with:

```sh
node tests/smoke.mjs
```

GitHub Actions runs the source smoke test on pushes and pull requests. A Pages deployment is not enabled because the connected GitHub integration cannot create the repository Pages site.
