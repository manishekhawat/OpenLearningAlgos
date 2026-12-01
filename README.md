# Stepwise Lab

**Learn how things work, one step at a time.** Free, visual lessons in electronics, Arduino and Raspberry Pi, robotics, algorithms, networking and system design. Every lesson is a diagram you step through, with a plain explanation, a quiz, and often a live circuit simulator or a 3D model you can build on a breadboard.

No account, no ads, no tracking. Android app and website from one Expo (React Native) codebase.

| Course | Chapters | Lessons |
| --- | --- | --- |
| Electronics (with a components library) | 10 | 69 |
| Arduino and Raspberry Pi | 8 | 36 |
| Robotics | 1 | 3 |
| Algorithms | 14 | 86 |
| Networking | 5 | 24 |
| System design | 9 | 40 |

Each lesson has a question it answers, what you will be able to do after it, a quiz (some ask for a number you work out), links to lessons worth reading first, and related lessons in other courses. 53 electronics and maker circuits are laid out on a 3D breadboard automatically, with build-it-yourself steps.

## Get it

- **Android:** [Releases › latest](https://github.com/manishekhawat/OpenLearningAlgos/releases/latest) › `StepwiseLab-N.apk`. Open it on your phone to install. The `.aab` file is for the Play Store.
- **Web:** <https://manishekhawat.github.io/OpenLearningAlgos/> (needs GitHub Pages turned on, see below).

## Develop

```bash
npm install
npx expo start          # app
npm run typecheck
npm test                # solver, content signatures, lessons, 3D render budget
npm run content         # rebuild and validate content/ after editing lessons
```

## How lessons are published

Lessons are data. `npm run content` exports the TypeScript courses in `src/courses`, merges `content-src/` (quizzes, per-lesson questions and titles in `content-src/lessons/`, links and learning paths in `content-src/links.json`), validates everything, and writes:

- `content/` – the lesson packs. The index is signed with an Ed25519 key and names the SHA-512 hash of each pack, so phones only accept lessons from the publisher. The private key lives outside the repo (`~/.stepwise/content-signing.pem` or the `CONTENT_SIGNING_KEY` secret).
- `public/` – `sitemap.xml`, `robots.txt`, `llms.txt` and `llms-full.txt` for search engines and AI assistants, and social card images.

On every push to `main`, CI checks the content, builds the app, pushes `content/` to the `content-live` branch (phones download new lessons from there without an app update), and publishes the website. Tagging `v*` makes a named release.

## Release setup (one time)

Repository secrets used by `.github/workflows/ci.yml`:

| Secret | What |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | The upload keystore, base64-encoded |
| `ANDROID_KEYSTORE_PASSWORD` | Its password (also the key password) |
| `ANDROID_KEY_ALIAS` | `stepwise-upload` |
| `CONTENT_SIGNING_KEY` | Optional: the lesson signing key (PEM), so CI can sign lesson changes |

Without the keystore secrets, builds are signed with a debug key: fine to sideload, not accepted by the Play Store. For the website, set **Settings › Pages › Source** to **GitHub Actions**. Store listing copy and assets are in [docs/play-store.md](docs/play-store.md) and `store/`.

See [docs/architecture.md](docs/architecture.md) for the design and its decisions.

## Licences

Code: [MIT](LICENSE). Lesson text and diagrams: [CC BY 4.0](content/LICENSE.md), credit "Stepwise Lab" with a link. Credits and trademark notes: [CREDITS.md](CREDITS.md).
