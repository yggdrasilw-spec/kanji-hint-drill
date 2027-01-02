import {buildSpecialistPractice} from './specialist-practice.mjs';
import {round5Authored} from './specialist-round5-source.mjs';
import {round5Evidence} from './specialist-round5-evidence.mjs';

const approved = round5Authored.filter(({id})=>{
  const evidence = round5Evidence[id];
  return evidence && !evidence.hold && evidence.grade.length && (evidence.jmdict || evidence.dictionary);
});

export const specialistRound5Practice = buildSpecialistPractice(approved,54,'r5-');
