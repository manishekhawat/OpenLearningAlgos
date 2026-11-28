# Open Learning Courses: architecture

The app is a learning platform, not a single course. It ships engines; everything a learner reads, steps through, simulates, turns in 3D or answers is data in content packs. New lessons, modules, quizzes, simulations and 3D scenes reach phones without a new APK.

## Requirements

**Functional**

- Modules for any subject area (computer science, software engineering, electronics, embedded systems, robotics, engineering), each with chapters and lessons.
- One concept, several views: every lesson has a 2D step-through diagram; lessons about physical things also have a 3D view, and the 3D view can be placed over the camera.
- Hands-on labs: precomputed for existing lessons, solved live for labs written as data.
- Quizzes and exercises per lesson and per chapter.
- Add or change content by pushing JSON to the repo.

**Non-functional**

- Works offline. The first launch never needs the network.
- A broken or partial download never breaks the app.
- An older app never tries to show content it cannot understand.
- No server to run: GitHub hosts the packs.
- Runs on low-end Android phones: no native 3D or AR dependency.

## Overview

```mermaid
flowchart TD
  subgraph authoring [Authoring, in the repo]
    TS[src/courses/builtin.ts lessons]
    SRC[content-src: quizzes, additions, modules]
  end
  BUILD[scripts/build-content.ts: export and validate]
  SPICE[scripts/spice-check.ts: ngspice cross-check]
  subgraph packs [content/ on GitHub]
    IDX[(index.json)]
    PK[(modules/*.json)]
  end
  subgraph app [App on the phone]
    STORE[store.tsx: cache, bundled copy, update]
    CAT[courses/index.ts]
    LESSON[lesson screen: 2D / 3D switch]
    PLAYER[Player: 2D steps]
    SIM[sim.ts: circuit solver]
    SCENE[scene.ts and Viewer: 3D]
    AR[ar screen: camera overlay]
    QUIZ[Practice: quiz, exercises]
  end
  TS --> BUILD
  SRC --> BUILD
  SRC -.-> SPICE
  BUILD --> IDX
  BUILD --> PK
  IDX -.->|fetch at launch| STORE
  PK -.->|changed modules| STORE
  STORE --> CAT --> LESSON
  LESSON --> PLAYER
  LESSON --> SIM
  LESSON --> SCENE --> AR
  LESSON --> QUIZ
```

An editable draw.io version is in `docs/diagrams/content-platform/`.

## The content model

`src/content/schema.ts` is the contract. In short:

```
index.json        { schema, updated, modules: [{ id, title, file, version, schema }] }
modules/<id>.json { id, title, area, theme, chapters: [{ id, title, lessons, quiz?, exercises? }] }
lesson            { id, title, summary, points, code?, parts?,
                    views: { diagram, model?, lab?, ar? },
                    quiz?, exercises? }
```

- `views.diagram`: the 2D steps as data. `generator` optionally names a built-in generator that can make fresh random examples; the steps are the fallback.
- `views.model`: workbench model keys (`resistor`, `uno`, `pi5`…) and/or a `scene`: boards, a breadboard and parts placed by hole (`"e12"`, `"rail:top:-:3"`, `"uno:D13"`, `"pi:11"`).
- `views.lab`: controls plus either a `table` of precomputed results or a `sim` (netlist, option values, bindings from the solution to the diagram, readouts and notes).
- `views.ar`: what to show over the camera, how large, and what to tell the learner.

## Decisions

### ADR-001: Content as data packs, engines in the app

**Status** Accepted

**Context** Lessons were TypeScript. Any change needed a new APK. The goal is hundreds of lessons across many subjects.

**Decision** Everything a learner sees is JSON. The app holds engines that interpret it. Existing TypeScript lessons are exported by `scripts/build-content.ts`; new lessons can be written directly as JSON.

**Alternatives** Keep code lessons and use over-the-air JS updates (EAS Update): ships code, needs an Expo account and a build pipeline for every lesson, and authors must write TypeScript. A CMS with an API: needs a server and accounts.

**Consequences** Authors need no build tools for new lessons. The schema becomes a compatibility contract (ADR-002). Lessons with truly new behaviour still need an engine change and an APK.

### ADR-002: GitHub-hosted packs with a cache and a bundled copy

**Status** Accepted

**Context** No server budget; must work offline; updates must be safe.

**Decision** Packs live in `content/` in this public repo and are fetched from raw.githubusercontent.com at launch. Each module has a content hash; only changed modules download. Files are written to the device first and `index.json` last, so a half-finished download is never used. A copy of every pack is bundled into the APK. Every pack carries a `schema` number; an app ignores packs newer than it understands and keeps what it has.

**Alternatives** GitHub Pages or a CDN (same model, more setup). Always bundled (no updates without an APK).

**Consequences** Pushing to `main` publishes content. Consider a `content` branch or tags if drafts and published content need separating.

### ADR-003: A small SVG 3D engine instead of a GL engine

**Status** Accepted

**Context** We need turnable 3D models of boards and parts on modest Android phones, plus web for testing.

**Decision** `src/three/` builds models from convex solids and renders with back-face culling and a painter's sort into react-native-svg. Scenes are data (`scene.ts`).

**Alternatives** three.js with expo-gl or a WebView: real lighting and imported models, but a native GL dependency, larger APK, and harder testing.

**Consequences** Stylised, light and testable in Node. It cannot load arbitrary meshes (GLB/STEP); if photoreal boards are needed later, the pcb-3d-render approach (pre-rendered images from GLB) can feed a 2D image view without changing the schema.

### ADR-004: Camera-overlay AR

**Status** Accepted

**Context** ARCore world tracking needs a heavy native library and only runs on supported phones.

**Decision** The AR view draws the 3D model over `expo-camera`'s live preview and turns it with the phone's motion sensors (`expo-sensors`). Learners drag to place and pinch to size it. Placement and the learner's instructions come from `views.ar`.

**Consequences** Works on every phone with a camera. The model does not stay pinned to the table when the phone moves sideways. The same `views.ar` data can drive true AR later.

### ADR-005: Precomputed lab tables plus a live solver, checked against SPICE

**Status** Accepted

**Context** Existing labs are functions. New labs must be data.

**Decision** Existing labs are exported as tables of every control combination. New labs use `sim`: a modified nodal analysis solver (`src/content/sim.ts`) with piecewise LEDs and switches. Following the circuit-sim skill's rule that one source of truth generates the other views, `scripts/spice-check.ts` turns every `sim` into a SPICE deck and compares every current with ngspice.

**Consequences** Current results agree with ngspice to within 0.07 mA. The solver is DC only; capacitors over time, transistors and op-amps still need table labs or a solver extension.

### ADR-006: Modules and areas, not separate apps

**Status** Accepted

**Context** Four apps had already been merged into one.

**Decision** A module is the unit of content and theming (`theme` travels with the module). Modules carry an `area` so the home screen can group them as the catalogue grows.

**Consequences** A new subject is one JSON file; `content-src/modules/robotics.json` was added this way.

## Adding content

1. **A lesson in an existing module**: add it to `content-src/additions/<module>.json` under the chapter id.
2. **A new module**: add `content-src/modules/<id>.json`.
3. **Quizzes and exercises**: `content-src/quizzes/<module>.json`, by chapter or lesson id.
4. Run `npx tsx scripts/build-content.ts`. It validates every step, quiz, model, scene connection, lab combination and simulation, and writes `content/`. Then run `npx tsx scripts/spice-check.ts content-src` if you added a simulation.
5. Commit and push. Phones pick it up on their next launch, or from Settings, "Check for new lessons".

## Risks

| Risk | Mitigation |
| --- | --- |
| A bad pack reaches phones | The build refuses to write packs that fail validation; the app falls back to the bundled copy if a cached file fails to parse |
| Schema change breaks old apps | `schema` on the index and each module; old apps keep their packs |
| GitHub rate limits or outages | Cached and bundled packs; updates are optional |
| Content grows large | Modules download separately; only changed ones are fetched |
