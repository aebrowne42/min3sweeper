# The workshop

Tests that play the game by themselves, and the script that made the sounds. The game does not need this folder: the editor hides
it and an export leaves it out. The tests only read the game and Spritez. Their pictures go to the temp folder (`%TEMP%\min3sweeper`).

They need Chrome, and Spritez in `C:\spritez`. Nothing has to be started first.

| What | How |
| --- | --- |
| Everything, about a minute | `node all.mjs` (`-v` shows every check, `node all.mjs win loss` only some) |
| The same with other random blocks | `SEED=7 node all.mjs` |
| Does it start at all? | `node smoke.mjs` |
| Rules, fairness and hints, without pictures | `node test-rules.mjs 24 cube` |
| Speed with the biggest block | `node perf.mjs` |
| Play in a normal browser | `node serve.mjs`, then open http://127.0.0.1:8321 |
| Make the sounds again | `node make-sounds.mjs` (writes into `assets/sounds`), then `node hear.mjs` to check them |

`robot.mjs` is the player: it looks for a spot where a cube can be seen, turns the block if there is none, and clicks there with a
real mouse. In tests the clock only moves with `step(frames)`, and the random numbers are the same every time, so a mistake can be
found again.
