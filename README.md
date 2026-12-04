# word-cascade

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/targammm/word-cascade/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/targammm/word-cascade/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Word Cascade** — letters rain from the sky into seven columns. Spell words of 3+ letters from the tiles to clear them before a column fills to the top and ends your run. A ★ wild tile stands for any letter, a bomb tile in a word clears its whole row, and every 6 words the rain falls faster. Click tiles or just type letters; Enter submits. Scoring rewards long words and combo chains: letter values × word length × combo multiplier. Doubled past forms count too — BAGGED, RUNNING, STOPPED and 629 words like them score. One small, complete, original word game: no install, no network, just letters.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Screenshots are staged deterministically with `?shot=cover|howto|play|end&seed=20261203` — the same seed always deals the same board. The cover spells STOPPED, the play shot clears BAGGED: both are doubled-letter words the v2 dictionary accepts.

## Words

The list holds 2,972 words, and the game also accepts doubled-letter past and -ing forms of short CVC bases: a base of 3–4 letters whose last three letters are consonant–vowel–consonant doubles its final consonant before ED or ING only (never W, X or Y). That adds 629 forms — BAGGED, RUNNING, STOPPED, HOPPED — while forms like BAGGS or BOXXED stay rejected.

---

<sub>Entered on [make.fun](https://make.fun/?ref=c5ppnbr2&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
