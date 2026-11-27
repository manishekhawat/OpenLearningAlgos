# Volt Bytes

Electronics from the first circuit to logic chips. An Expo (React Native) app with 68 short lessons in 10 chapters: basics, resistors, LEDs and diodes, capacitors, switches, transistors, sensors, op-amps, the 555 timer, and logic.

Every lesson has:
- a step-through circuit diagram where current visibly flows along the copper wires
- tabs for an overview, the components used, a hands-on circuit, and the maths
- a hands-on circuit: switch the power on and off, and tap a highlighted part to change it, with live readings

There is also a components library and a settings screen (show current, reduce motion, reset progress).

## Download the APK

Every push that touches `electronics/` builds an APK with GitHub Actions and attaches it to a release tagged `el-build-N`.

## Run it locally

```bash
cd electronics
npm install
npx expo start
```

Lessons live in `src/course/`. `ckt.ts` has the circuit layout helpers (`loop`, `branches`, `tswitch`, `chipCircuit`) and `lab`/`tour` for building a lesson’s hands-on circuit and its step-through from the same code. The schematic renderer is `src/engine/panels/CircuitView.tsx`.

Design pass follows [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0).
