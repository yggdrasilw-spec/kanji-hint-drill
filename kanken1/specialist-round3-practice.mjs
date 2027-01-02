import {buildSpecialistPractice} from './specialist-practice.mjs';
import {round3Authored} from './specialist-round3-source.mjs';
import {round3Evidence} from './specialist-round3-evidence.mjs';

const approved = round3Authored.filter(({id})=>{
  const evidence = round3Evidence[id];
  return evidence && !evidence.hold && evidence.grade.length && (evidence.jmdict || evidence.dictionary);
});

export const specialistRound3Practice = buildSpecialistPractice(approved,31,'r3-');
