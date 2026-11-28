# Open Learning Courses

Four courses in one Expo (React Native) app. Every lesson is an animated diagram you step through, with a plain-language explanation and the code or maths behind it. Many electronics and maker lessons also have a circuit you can switch on and change.

| Course | Chapters | Lessons |
| --- | --- | --- |
| Algorithms | 14 | 86 |
| System design | 9 | 40 |
| Electronics (with a components library) | 10 | 68 |
| Arduino and Raspberry Pi | 8 | 36 |

Arduino and Raspberry Pi covers: getting started (microcontroller or computer, board tours, power safety), Arduino basics, analog input and PWM, motors and sound, I²C/SPI/UART modules, Raspberry Pi basics with Python and gpiozero, Pi projects (PWM, I²C, a Flask dashboard, Pi 4 vs Pi 5), and using a Pi and an Arduino together on a Wi-Fi rover.

### 3D workbench

32 models you can turn, zoom and explore with numbered labels: Arduino Uno, Raspberry Pi 4 and 5, a 400-point breadboard, batteries, a multimeter, 22 components, and two wired circuits (Blink on an Uno, a button and LED on a Pi 5) you can switch on. Lessons that use these parts get a 3D tab. The models are drawn by a small engine in `src/three/` (convex solids, back-face culling and a painter's sort, rendered with react-native-svg), so there are no native 3D dependencies.

## Download the APK

Every push to `main` builds an Android APK with GitHub Actions and attaches it to a release:
**Releases › latest › OpenLearningCourses-N.apk**. Open it on your Android phone to install.

## Run it locally

```bash
npm install
npx expo start
```

## How it is built

```
src/app/              screens (Expo Router): home, course, chapter, lesson, components, settings
src/courses/          one folder per course; index.ts lists the courses
src/engine/           the diagram engine: panel types, circuits, hands-on labs, the step player
src/state/progress    progress and settings, saved on the device
src/theme.ts          neutral palette plus one accent per course
```

A lesson is plain data: `steps(rng)` returns a list of `{ panels, note, vars }`. Items keep stable ids between steps, so the engine can animate swaps, moves, insertions and removals.

Design pass follows [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0).
