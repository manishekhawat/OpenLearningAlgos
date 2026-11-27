import type { Chapter } from '../../engine/types';
import { foundations } from './ch01-foundations';
import { scaling } from './ch02-scaling';
import { data } from './ch03-data';
import { communication } from './ch04-communication';
import { reliability } from './ch05-reliability';
import { architecture } from './ch06-architecture';
import { security } from './ch07-security';
import { shipping } from './ch08-shipping';
import { caseStudies } from './ch09-case-studies';

export const chapters: Chapter[] = [foundations, scaling, data, communication, reliability, architecture, security, shipping, caseStudies];
