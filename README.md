# Milo and the Yarn Ball — Cutest Cat Photo Contest

An original vector-style illustration of an orange tabby kitten with big amber
eyes, a pink nose and whiskers, sitting with a red yarn ball while a little
yellow butterfly flutters by. Drawn entirely in code — no photo, no copied
image — for the [Cutest Cat Photo Contest](https://make.fun/bounty/u-mfnakmal-cutest-cat-photo-contest-a8f65d39) on make.fun.

[![make.fun · u-mfnakmal-cutest-cat-photo-contest-a8f65d39](https://make.fun/badge/u-mfnakmal-cutest-cat-photo-contest-a8f65d39.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-photo-contest-a8f65d39?utm_source=github&utm_medium=readme&utm_campaign=u-mfnakmal-cutest-cat-photo-contest-a8f65d39)
[![rank](https://make.fun/badge/u-mfnakmal-cutest-cat-photo-contest-a8f65d39/Kkajasd/cat-photo-20261206/rank.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-photo-contest-a8f65d39/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-mfnakmal-cutest-cat-photo-contest-a8f65d39)
[![reward](https://make.fun/badge/u-mfnakmal-cutest-cat-photo-contest-a8f65d39/Kkajasd/cat-photo-20261206/reward.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-photo-contest-a8f65d39?utm_source=github&utm_medium=readme&utm_campaign=u-mfnakmal-cutest-cat-photo-contest-a8f65d39)

## Run

Node 22 or later, no dependencies, no network:

```sh
node main.ts
```

This writes a deterministic 1024×1024 PNG to `/output/entry.png`
(34,615 bytes, well under the 1 MiB gate). Set `OUTPUT_DIR` to write
elsewhere, e.g. `OUTPUT_DIR=/tmp/out node main.ts`.

## How it works

`main.ts` rasterizes the illustration into a pixel buffer with a small
hand-written vector renderer (ellipses, polygons, bezier strokes, gradients),
then encodes a PNG with Node's built-in `zlib` (filter 0, level 9) and a
hand-rolled CRC32. No randomness, no clock, no external input — the same PNG
bytes on every run (verified: two runs produce identical SHA-256).
