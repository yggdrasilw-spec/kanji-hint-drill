import {buildSpecialistPractice} from './specialist-practice.mjs';
import {round6Authored} from './specialist-round6-source.mjs';
import {round6Evidence} from './specialist-round6-evidence.mjs';

const approved = round6Authored.filter(({id})=>{
  const evidence = round6Evidence[id];
  return evidence && !evidence.hold && evidence.grade.length && (evidence.jmdict || evidence.dictionary);
});

export const specialistRound6Practice = buildSpecialistPractice(approved,64,'r6-');
