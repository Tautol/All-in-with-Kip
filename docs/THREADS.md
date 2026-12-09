# Working on All In With Kip across threads

Several Claude threads work on this game at once. Git is the source of truth: work on your own branch and merge to `main` through a pull request.

## Branches and owners
| Thread | Branch | Owns (edit freely) | Touch carefully (small, focused commits) |
|---|---|---|---|
| Gameplay & design | `gameplay` | `src/main.js` logic, `src/poker/*`, `src/game/data.js`, `src/game/story.js`, `src/dev.js` | — |
| Art + UI | `art-ui` | `src/render/*`, `public/assets/*`, `index.html`, `src/style.css`, `src/ui.js`, `src/game/text.js` labels | HTML template strings inside `src/main.js` (hub, shop, menus) |
| Sound | `sound` | `src/sfx.js`, `public/audio/*`, `src/vo-manifest.json` | one-line `sfx.*()` / `setLoop()` calls in `src/main.js` |

## Rules
- Pull/merge `main` into your branch before starting a work session and before opening a PR.
- Keep PRs small. Never reformat or reorder code you are not changing (it causes merge conflicts).
- `src/game/shift-lines.txt` is edited by Adam on his Mac. Never overwrite it from a thread; take his version.
- The shared playtest artifact (slug 73092875-…) is published only from `main`, after a merge. For previews of your branch, publish a separate artifact.
- Adam's Mac folder `~/projects/all-in-with-kip` is synced from `main` only.
- Test tools live outside the repo: `/mnt/project-files/tools/` (brain-tests: fuzz.mjs, sim.mjs). Re-run them after any `src/poker/*` change.
- Design decisions are kept in project memory (`kip-game-design.md`). Read it before starting; add any new decision Adam makes.
- Before an OpenGame publish: `DEV = false` in `src/dev.js`, `FOLD_DEFAULT = 'medium'` in `src/main.js`, Adam's name in `public/CREDITS.txt`, and Adam's OK.

## Performance budget (OpenGame)
45 fps median at 1080p on the test GPU, playable in under 10 s, under 50 MiB initial download.
