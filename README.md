# Open Learning Courses

Five modules in one Expo (React Native) app. Every lesson is an animated diagram you step through, with a plain-language explanation and the code or maths behind it. Many electronics and maker lessons also have a circuit you can switch on and change.

| Course | Chapters | Lessons |
| --- | --- | --- |
| Algorithms | 14 | 86 |
| System design | 9 | 40 |
| Electronics (with a components library) | 10 | 69 |
| Arduino and Raspberry Pi | 8 | 36 |
| Robotics (written as a content pack) | 1 | 3 |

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

## Content packs

Lessons are data. `content/index.json` and `content/modules/*.json` are fetched by the app at launch, so pushing new or changed packs updates every phone without a new APK. The app also bundles a copy for offline use.

- `content-src/additions/` adds lessons to a module, `content-src/modules/` adds whole modules, `content-src/quizzes/` holds quizzes and exercises.
- `npx tsx scripts/build-content.ts` exports the TypeScript courses, merges the JSON, validates everything and writes `content/`.
- `npx tsx scripts/spice-check.ts content-src` checks every live circuit simulation against ngspice.

Each lesson can show a 2D diagram and a 3D model (switch at the top), a camera view that places the model on your desk, a lab, and a quiz. See [docs/architecture.md](docs/architecture.md) for the design and its decisions.

Design pass follows [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0). Architecture notes follow the architecture-designer skill (Jeffallan/claude-skills, MIT); the diagram was built with code-to-diagram (AIPris, MIT); simulations are cross-checked following circuit-sim (punkfab/circuit-skills).
