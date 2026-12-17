# Running and checking the game

- Open `src/index.html` directly in a browser (`Start-Process .\src\index.html` from the repo root in PowerShell). There is no install, build, or automated test command.
- For a gameplay smoke check, click **Start**, steer with the arrow keys, and verify that eating a dot removes it and updates the score. After a win or loss, **Reiniciar** should restore the dots, score, and lives.

## Runtime contracts

- `src/index.html` loads classic scripts into one shared global scope: `maze.js` → `game.js` → `render.js` → `main.js`. Keep that order; `main.js` creates the game and starts the animation loop as soon as it loads.
- Edit the layout in `MAZE_STR`. Spaces are walkable tiles, including the leading and trailing spaces on the tunnel row. Keep `TUNNEL_ROW` and spawn coordinates consistent with layout edits; the 560×620 canvas fits 28×31 tiles at 20 px each.
- `MAZE` is the restart template. Mutate and render `game.grid`, the per-game row copy. Positions are in cells, indexed as `grid[y][x]`; speeds are cells per animation frame. Turns depend on reaching integer cell coordinates.

## Spec-driven features

- The repo-local `/spec` workflow writes large-feature specs to `specs/`. `/spec-impl <NN-spec-name>` requires an approved spec and uses a branch named after it. See `.agents/skills/spec/SKILL.md` and `.agents/skills/spec-impl/SKILL.md` for the review steps.
