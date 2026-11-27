# Algo Bytes

Data structures and algorithms, one step at a time. An Expo (React Native) app with 86 short lessons in 14 chapters. Every lesson is an animated diagram you step through, with a plain-language explanation, the code, and its time and space cost.

| Chapter | Lessons |
| --- | --- |
| Foundations | 6 |
| Two pointers | 7 |
| Sliding window | 5 |
| Binary search | 6 |
| Sorting | 8 |
| Hashing | 5 |
| Linked lists | 6 |
| Stacks and queues | 6 |
| Recursion and backtracking | 6 |
| Trees | 8 |
| Heaps and priority queues | 5 |
| Graphs | 8 |
| Dynamic programming | 7 |
| Greedy and strings | 3 |

## Download the APK

Every push to `main` builds an Android APK with GitHub Actions and attaches it to a release:
**Releases › latest › AlgoBytes-N.apk**. Open it on your Android phone to install.

## Run it locally

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `w` to open it in a browser.

## How it is built

```
src/app/              screens (Expo Router): home, chapter, lesson
src/course/           the 14 chapters; each lesson builds its own list of steps
src/engine/           the diagram engine
  types.ts            Step and Panel types (array, list, stack, tree, graph, grid, buckets, meter, spans, code)
  build.ts            helpers for writing lessons (Tape, BST, heapTree, paint, ...)
  panels/             one animated view per panel type
  Stage.tsx           the dot-grid sheet diagrams sit on
  Player.tsx          step controls, autoplay, notes
src/state/progress    lesson progress, saved on the device
src/theme.ts          colours, roles, type
```

A lesson is plain data: `steps(rng)` returns a list of `{ panels, note, vars }`. Items keep stable ids between steps, so the engine can animate swaps, moves, insertions and removals.

Design pass follows [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0).
