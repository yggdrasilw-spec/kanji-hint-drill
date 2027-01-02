import {readFileSync} from 'node:fs';
import {questions} from '../kanken1/practice-bank.mjs';

const kanjipedia = /^https:\/\/www\.kanjipedia\.jp\/kanji\/\d{10}$/u;
const singleKanji = /^\p{Unified_Ideograph}$/u;
const jis2 = /^2-(?:4[89]|[5-7]\d|8[0-4])-(?:0[1-9]|[1-8]\d|9[0-4])$/u;
const readTsv = name => readFileSync(new URL('../kanken1/'+name,import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/u).slice(1).map(line=>line.split('\t'));

const evidence = new Map();
const positions = new Map();
function addEvidence(char,position,source,hold='') {
  if (!singleKanji.test(char) || !jis2.test(position) || !kanjipedia.test(source)) {
    throw new Error('Invalid JIS level 2 evidence for '+char);
  }
  const previous = evidence.get(char);
  if ((previous && previous.position !== position) ||
      (positions.has(position) && positions.get(position) !== char)) {
    throw new Error('Conflicting JIS position for '+char);
  }
  evidence.set(char,{position,source,hold:hold || previous?.hold || ''});
  positions.set(position,char);
}

for (const [char,position,source,hold] of readTsv('jis2-candidate-review.tsv')) {
  addEvidence(char,position,source,hold === '—' ? '' : hold);
}
for (const {target,jis,sources} of questions) {
  const source = sources?.find(link=>kanjipedia.test(link));
  if (singleKanji.test(target) && source && jis2.test(jis)) addEvidence(target,jis,source);
}

const skills = new Map();
for (const [skill,char,,banks] of readTsv('coverage.tsv')) {
  if (!evidence.has(char) || !banks.split('・').includes('練習')) continue;
  if (!skills.has(char)) skills.set(char,new Set());
  skills.get(char).add(skill);
}
const summary = {confirmed:evidence.size,both:0,oneSkill:0,unstarted:0,held:0};
const details = [];
for (const [char,{position,source,hold}] of evidence) {
  const count = skills.get(char)?.size ?? 0;
  const status = count === 2 ? 'both' : hold ? 'held' : count === 1 ? 'oneSkill' : 'unstarted';
  summary[status]++;
  details.push([position,char,status,source,hold]);
}
if (process.argv.includes('--tsv')) {
  console.log('JIS区点\t字\t練習状況\t出典\t保留理由');
  details.sort(([a],[b])=>a.localeCompare(b));
  for (const row of details) console.log(row.join('\t'));
} else {
  console.log(JSON.stringify(summary));
}
