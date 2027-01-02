import {buildSpecialistPractice} from './specialist-practice.mjs';
import {round4Authored} from './specialist-round4-source.mjs';
import {round4Evidence} from './specialist-round4-evidence.mjs';

const approved = round4Authored.filter(({id})=>{
  const evidence = round4Evidence[id];
  return evidence && !evidence.hold && evidence.grade.length && (evidence.jmdict || evidence.dictionary);
});

export const specialistRound4Practice = buildSpecialistPractice(approved,42,'r4-');
