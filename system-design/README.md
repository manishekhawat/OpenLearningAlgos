# System Bytes

How large systems work, one request at a time. An Expo (React Native) app with 40 short lessons in 9 chapters. Each lesson is an animated architecture diagram: machines wired together, with request, response and event packets travelling between them.

| Chapter | Lessons |
| --- | --- |
| Foundations | 3 |
| Scaling | 5 |
| Data and storage | 11 |
| Communication | 4 |
| Reliability | 4 |
| Architecture | 4 |
| Security | 3 |
| Shipping | 3 |
| Case studies | 3 |

## Download the APK

Every push that touches `system-design/` builds an APK with GitHub Actions and attaches it to a release tagged `sd-build-N`.

## Run it locally

```bash
cd system-design
npm install
npx expo start
```

It shares its diagram engine design with Algo Bytes in the repository root, plus a `flow` panel (`src/engine/panels/FlowView.tsx`) for architecture diagrams with moving packets. Lessons live in `src/course/`, and `src/course/kit.ts` has helpers for drawing a scene once and describing each step as what changes.

Design pass follows [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0).
