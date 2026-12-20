import {practiceSets44To50} from './grade4-practice-sets-44-50.mjs';
import {practiceSets51To57} from './grade4-practice-sets-51-57.mjs';
import {practiceSets58To64} from './grade4-practice-sets-58-64.mjs';

export const finishingPracticeSets = [...practiceSets44To50,...practiceSets51To57,...practiceSets58To64];
export const lastPracticeSet = finishingPracticeSets.at(-1).set;
