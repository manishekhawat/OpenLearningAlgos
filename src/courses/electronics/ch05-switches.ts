import type { Chapter } from '../../engine/types';
import { BAT, branches, BTN, ctl, lab, LAMP, LEDHEX, loop, R, readout, SW, tour } from './ckt';

const pushLab = lab('Hold the button down, then let go.', [ctl('b', 'Button', ['released', 'held down'], 'btn')], (v, power) => {
  const on = power && v.b === 1;
  return { panel: loop({ bat: BAT(9), top: [BTN(v.b === 1, { id: 'btn', label: 'button' }), R('470 Ω')], right: [{ kind: 'led', id: 'l', glow: on ? 1 : 0, color: LEDHEX.blue }], mA: on ? 13 : 0 }), readouts: [readout('LED', on ? 'on' : 'off', on ? 'active' : undefined)], note: on ? 'While you hold the button, its contacts close the loop.' : 'Let go and a spring pops the contacts apart: the loop opens again.' };
});

const slideLab = lab('Slide the switch. It stays wherever you leave it.', [ctl('s', 'Slide switch', ['off', 'on'], 'sw', 1)], (v, power) => {
  const on = power && v.s === 1;
  return { panel: loop({ bat: BAT(9), top: [SW(v.s === 1, { id: 'sw', label: 'slide switch' }), R('470 Ω')], right: [{ kind: 'led', id: 'l', glow: on ? 1 : 0, color: LEDHEX.green }], mA: on ? 14 : 0 }), readouts: [readout('LED', on ? 'on' : 'off', on ? 'active' : undefined)], note: on ? 'On: the switch stays closed without you holding it. That is latching action.' : 'Off: the gap stays open until you slide it back.' };
});

const andOrLab = lab('Two switches: in series (AND) or side by side (OR). Try every combination.', [ctl('m', 'Wiring', ['series: AND', 'parallel: OR']), ctl('a', 'Switch A', ['off', 'on'], 'A'), ctl('b', 'Switch B', ['off', 'on'], 'B')], (v, power) => {
  const A = v.a === 1;
  const B = v.b === 1;
  const and = v.m === 0;
  const on = power && (and ? A && B : A || B);
  const panel = and
    ? loop({ bat: BAT(6), top: [SW(A, { id: 'A', label: 'A' }), SW(B, { id: 'B', label: 'B' })], right: [LAMP(on ? 1 : 0)], mA: on ? 200 : 0 })
    : branches({ bat: BAT(6), cols: [[SW(A, { id: 'A', label: 'A' })], [SW(B, { id: 'B', label: 'B' })], [LAMP(on ? 1 : 0)]], mA: [power && A ? 200 : 0, power && B && !A ? 200 : 0, 0] });
  return { panel, readouts: [readout('A', A ? '1' : '0'), readout('B', B ? '1' : '0'), readout('lamp', on ? '1' : '0', on ? 'active' : undefined)], note: and ? `In series both must be closed: ${A && B ? 'they are, so the lamp lights' : 'one is open, so the loop is broken'}. That is AND.` : `Side by side, either one is enough: ${A || B ? 'at least one is closed, so the lamp lights' : 'both are open'}. That is OR.` };
});

const twoWayLab = lab('A stair light: flip either switch to change the light, from the top or the bottom.', [ctl('a', 'Downstairs', ['up', 'down'], 'A'), ctl('b', 'Upstairs', ['up', 'down'], 'B')], (v, power) => {
  const top = v.a === 0 && v.b === 0;
  const bot = v.a === 1 && v.b === 1;
  const on = power && (top || bot);
  return {
    panel: branches({ bat: BAT(9), main: LAMP(on ? 1 : 0, { label: 'stair light' }), cols: [[SW(v.a === 0, { id: 'A', label: 'A up' }), SW(v.b === 0, { label: 'B up' })], [SW(v.a === 1, { label: 'A down' }), SW(v.b === 1, { id: 'B', label: 'B down' })]], mA: [power && top ? 200 : 0, power && bot ? 200 : 0] }),
    readouts: [readout('downstairs', v.a ? 'down' : 'up'), readout('upstairs', v.b ? 'down' : 'up'), readout('light', on ? 'on' : 'off', on ? 'active' : undefined)],
    note: on ? 'Both switches point at the same wire, so there is a complete path and the light is on.' : 'The switches point at different wires, so neither path is complete. Flip either one to light it.',
  };
});

export const switches: Chapter = {
  id: 'switches',
  title: 'Switches and buttons',
  blurb: 'Making and breaking circuits on purpose, and the simple logic you get by combining switches.',
  lessons: [
    { id: 'push-button', title: 'Push to light', summary: 'A push button closes the circuit only while it is pressed', points: ['A push button is a momentary switch: it is closed only while you hold it down.', 'Inside, a spring pushes the contacts apart again as soon as you let go.', 'Doorbells, keyboards and game controllers are all momentary buttons.'], parts: ['button', 'led', 'resistor'], lab: pushLab, steps: tour(pushLab, [[{ b: 0 }, 'Released: the contacts are apart and the LED is off.'], [{ b: 1 }, 'Pressed: the loop is complete and the LED lights.'], [{ b: 0 }, 'Let go and it goes straight out.']]) },
    { id: 'slide-switch', title: 'Slide switch', summary: 'A latching switch stays put until you move it again', points: ['A slide or toggle switch latches: it stays in whichever position you leave it.', 'That makes it right for on/off power switches, where you do not want to hold anything down.', 'Many slide switches have three legs, so the middle can connect to either side: a changeover switch, used in the two-way lesson.'], parts: ['switch', 'led'], lab: slideLab, steps: tour(slideLab, [[{ s: 0 }, 'Off: the gap is open.'], [{ s: 1 }, 'Slide it on. It stays on by itself.']]) },
    { id: 'and-or', title: 'AND and OR', summary: 'Switches in series need both; switches in parallel need either', points: ['Two switches in series only light the lamp if A AND B are both closed.', 'Two switches in parallel light it if A OR B is closed, or both.', 'These are the first logic gates, built from nothing but switches. Chips do the same thing with transistors, billions of times a second.'], code: 'series: lamp = A AND B\nparallel: lamp = A OR B', parts: ['switch', 'lamp', 'gate'], lab: andOrLab, steps: tour(andOrLab, [[{ m: 0, a: 1, b: 0 }, 'Series, only A closed: the lamp stays off.'], [{ m: 0, a: 1, b: 1 }, 'Series, both closed: on. That is AND.'], [{ m: 1, a: 0, b: 1 }, 'Parallel, only B closed: on already. That is OR.']]) },
    { id: 'two-way', title: 'Two-way switch', summary: 'Control one light from two places', points: ['On a staircase you want to switch the light at the bottom and at the top.', 'Each end has a changeover switch connected to two wires between them. The light is on when both switches point at the same wire.', 'Flipping either switch changes which wire it points at, so it always toggles the light, whatever the other switch is doing.'], code: 'light = (A == B)', parts: ['switch', 'lamp'], lab: twoWayLab, steps: tour(twoWayLab, [[{ a: 0, b: 0 }, 'Both up: the upper wire carries current and the light is on.'], [{ a: 1, b: 0 }, 'Flip the downstairs switch: they no longer match, and the light goes off.'], [{ a: 1, b: 1 }, 'Flip the upstairs one too: they match again on the lower wire. On.']]) },
  ],
};
