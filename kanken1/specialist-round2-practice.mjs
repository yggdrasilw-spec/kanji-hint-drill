import {buildSpecialistPractice} from './specialist-practice.mjs';
import {round2Authored} from './specialist-round2-source.mjs';
import {round2Evidence} from './specialist-round2-evidence.mjs';

const approved = round2Authored.filter(({id})=>round2Evidence[id]?.entry && !round2Evidence[id].hold);

export const specialistRound2Practice = buildSpecialistPractice(approved,20,'r2-');
