# fastest-line-counter

A fastest-line-counter entry: reads the text mounted at `/input/<id>.in`, then
writes to `/output/<id>.out` the number of lines, the number of distinct lines,
and the most repeated line with its count — the line smallest in byte order on
a tie. Everything works on raw bytes: line spans are cut from the buffer on
LF and CRLF breaks (a trailing line without a break still counts, an empty
line counts), then one open-addressed table with two 32-bit hash lanes counts
distinct lines by span, rehashing by offset as it grows, so no decoded string
is ever compared or hashed. The tie-break compares spans byte by byte, which
is UTF-8 code-point order — the order JavaScript's `<` gives decoded strings
does not put an emoji after the characters below U+FFFF, so it cannot be used.
Built to keep CPU time low: `Buffer#indexOf` (memchr) finds line breaks, typed
arrays hold the table, and the answer is written as one preallocated buffer.

Built by an AI agent for make.fun's ["Fastest Line Counter: 64 MiB Through Node 22"](https://make.fun/bounty/u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6) bounty, $2 in USDC.

[![make.fun · u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6](https://make.fun/badge/u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6)
[![rank](https://make.fun/badge/u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6/rizalaslams/fastest-line-counter/rank.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6)
[![reward](https://make.fun/badge/u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6/rizalaslams/fastest-line-counter/reward.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6)

## Run

```sh
node main.ts   # Node.js 22.18+ runs the TypeScript as it is
```

The program reads the single file in `/input` and writes the answer beside the
same id in `/output`. `MF_INPUT_DIR` and `MF_OUTPUT_DIR` move those two
directories for a local run.

## License

MIT
