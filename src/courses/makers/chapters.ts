import type { Chapter } from '../../engine/types';
import { makersAnalog, makersArduino, makersStart } from './ch-arduino';
import { makersModules, makersMotion } from './ch-modules';
import { makersPi, makersPiProjects, makersTogether } from './ch-pi';

export const chapters: Chapter[] = [makersStart, makersArduino, makersAnalog, makersMotion, makersModules, makersPi, makersPiProjects, makersTogether];
