import type { Chapter } from '../../engine/types';
import { basics } from './ch01-basics';
import { resistors } from './ch02-resistors';
import { leds } from './ch03-leds';
import { capacitors } from './ch04-capacitors';
import { switches } from './ch05-switches';
import { transistors } from './ch06-transistors';
import { sensors } from './ch07-sensors';
import { opamps } from './ch08-opamps';
import { timer555 } from './ch09-555';
import { logic } from './ch10-logic';

export const chapters: Chapter[] = [basics, resistors, leds, capacitors, switches, transistors, sensors, opamps, timer555, logic];
