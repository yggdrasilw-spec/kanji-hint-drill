import {readFileSync} from 'node:fs';
import {questions} from '../kanken1/practice-bank.mjs';

const dictionaryEntry = /^https:\/\/(?:www\.kanjipedia\.jp\/kanji\/\d{10}|kanji\.jitenon\.jp\/kanji[a-z]*\/\d+)$/u;
const singleKanji = /^\p{Unified_Ideograph}$/u;
const jis2 = /^2-(?:4[89]|[5-7]\d|8[0-4])-(?:0[1-9]|[1-8]\d|9[0-4])$/u;
const readTsv = name => readFileSync(new URL('../kanken1/'+name,import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/u).slice(1).map(line=>line.split('\t'));

const evidence = new Map();
const positions = new Map();
function addEvidence(char,position,source,hold='') {
  if (!singleKanji.test(char) || !jis2.test(position) || !dictionaryEntry.test(source)) {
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
  const source = sources?.find(link=>dictionaryEntry.test(link));
  if (singleKanji.test(target) && source && jis2.test(jis)) addEvidence(target,jis,source);
}

const skills = new Map();
for (const [skill,char,,banks] of readTsv('coverage.tsv')) {
  if (!singleKanji.test(char) || !banks.split('・').includes('練習')) continue;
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
function reportReference() {
  const loadJson = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
  const common = new Set([
    ...Object.keys(loadJson('data/curriculum.json').glyphs),
    ...loadJson('kanken/data/upper-allocation.json')['4'],
    ...loadJson('kanken3/data/allocation.json'),
    ...loadJson('kanken-pre2/data/allocation.json'),
    ...loadJson('kanken2/data/allocation.json'),
  ]);
  const decoder = new TextDecoder('euc-jp',{fatal:true});
  const listJis = (first,last) => {
    const chars = new Set();
    for (let row=first; row<=last; row++) for (let cell=1; cell<=94; cell++) {
      try {
        const char = decoder.decode(Uint8Array.of(row+0xa0,cell+0xa0));
        if (singleKanji.test(char)) chars.add(char);
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
      }
    }
    return chars;
  };
  const first = listJis(16,47);
  const second = listJis(48,84);
  if (first.size !== 2965 || second.size !== 3390 || common.size !== 2136) {
    throw new Error('Reference character counts changed');
  }
  const count = (chars,predicate) => [...chars].filter(predicate).length;
  const describe = chars => ({
    reference:chars.size,
    common:count(chars,char=>common.has(char)),
    pairedPractice:count(chars,char=>skills.get(char)?.size===2),
  });
  const needsPractice = char => skills.get(char)?.size!==2;
  const unpaired = chars => ({
    common:count(chars,char=>common.has(char) && needsPractice(char)),
    outsideCommon:count(chars,char=>!common.has(char) && needsPractice(char)),
  });
  console.log(JSON.stringify({
    first:describe(first),
    second:{...describe(second),outsideEvidence:count(second,char=>!evidence.has(char)),
      outsideEvidenceCommon:count(second,char=>!evidence.has(char) && common.has(char)),
      outsideEvidencePaired:count(second,char=>!evidence.has(char) && skills.get(char)?.size===2)},
    common:describe(common),
    unpairedByLevel:{first:unpaired(first),second:unpaired(second)},
    outsideJisPaired:count(skills.keys(),char=>skills.get(char).size===2 && !first.has(char) && !second.has(char)),
  }));
}

if (process.argv.includes('--reference')) {
  reportReference();
} else if (process.argv.includes('--sources')) {
  const counts = {};
  for (const [,,status,source] of details) {
    const host = new URL(source).hostname;
    const group = counts[host] ??= {total:0,both:0,oneSkill:0,unstarted:0,held:0};
    group.total++;
    group[status]++;
  }
  console.log(JSON.stringify(counts));
} else if (process.argv.includes('--tsv')) {
  console.log('JIS区点\t字\t練習状況\t出典\t保留理由');
  details.sort(([a],[b])=>a.localeCompare(b));
  for (const row of details) console.log(row.join('\t'));
} else {
  console.log(JSON.stringify(summary));
}
