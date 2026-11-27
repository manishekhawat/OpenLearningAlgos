# Algo Bytes

Algorithm patterns, one tap at a time. An Expo (React Native) app with six interactive lessons:

1. Two Pointers
2. Sliding Window
3. Binary Search
4. Fast & Slow Pointers
5. Prefix Sums
6. Kadane's Max Run

Each lesson has a short idea, a step-through demo with animated pointers (Play / Back / Next / New numbers), the code, and when to use it.

## Run it on your phone

You need Node.js 20+ on your computer and the **Expo Go** app on your phone (Play Store / App Store).

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iPhone). Phone and computer must be on the same Wi-Fi, or run `npx expo start --tunnel`.

## Download the APK

Every push to `main` builds an APK with GitHub Actions and attaches it to a release:
**Releases › latest › AlgoBytes-N.apk**. Open it on your Android phone to install.

## Build with EAS (optional)

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview   # gives you an .apk to install
eas build --platform ios                         # needs an Apple developer account
```

## Project layout

```
src/app/            screens (Expo Router)
  index.tsx         lesson list
  lesson/[id].tsx   lesson screen
src/components/     Visualizer (step-through demo), progress tracking
src/lessons/        lesson content + step generators for each algorithm
src/theme.ts        colors and fonts
```

To add a lesson, add an object to `src/lessons/lessons.ts` with a `makeInput()` and a `run()` that returns a list of steps.
