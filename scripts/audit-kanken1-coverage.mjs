import {practiceItems as upper} from '../kanken-pre1/questions.mjs';
import {practiceItems as gradeTwo} from '../kanken2/practice.mjs';
import {practiceItems as preTwo} from '../kanken-pre2/practice.mjs';
import {questions as practice} from '../kanken1/practice-bank.mjs';
import {questions as short} from '../kanken1/mock-bank.mjs';
import {questions as first} from '../kanken1/full-bank.mjs';
import {questions as second} from '../kanken1/full2-bank.mjs';
import {questions as third} from '../kanken1/full3-bank.mjs';
import {sections} from '../kanken1/build.mjs';
import {nextFormatQuestion} from '../kanken1/practice-review.mjs';

const banks = [['練習',practice],['短縮模試',short],['第1回',first],['第2回',second],['第3回',third]];
const parts = question=>question.items || question.pair || [question];
const kana = value=>String(value || '').normalize('NFC').trim();
const compare = (a,b)=>a===b ? 0 : a<b ? -1 : 1;
const sort = values=>[...values].sort(compare);
const isKanji = /^\p{Unified_Ideograph}+$/u;
const directWrite = new Set(['sentence-writing','article-write','writing']);
const excludedReading = new Set(['four-kanji','idiom-meaning','kana-fill']);

function lexicalTarget(question,part) {
  if (part.type === 'reading-choice' && !excludedReading.has(question.sectionId) &&
      part.target && isKanji.test(part.target) && kana(part.answer)) {
    return {skill:'読み',word:part.target,readings:[part.answer,...(part.acceptedReadings || [])].map(kana)};
  }
  if (part.type === 'handwriting' && directWrite.has(question.sectionId) &&
      isKanji.test(part.answer) && part.reading) {
    return {skill:'書き',word:part.answer,readings:[part.reading]};
  }
}

const lower = new Map();
for (const [grade,questions] of [['準1級',upper],['2級',gradeTwo],['準2級',preTwo]]) {
  for (const question of questions) for (const part of parts(question)) {
    const target = lexicalTarget(question,part);
    if (!target) continue;
    const id = target.skill+'/'+target.word;
    if (!lower.has(id)) lower.set(id,new Map());
    for (const reading of target.readings) {
      const evidence = lower.get(id);
      if (!evidence.has(reading)) evidence.set(reading,{grade,id:question.id});
    }
  }
}
const lexical = new Map();
const sectionCounts = new Map(sections.map(section=>[section.id,{}]));

for (const [label,bank] of banks) {
  for (const question of bank) for (const part of parts(question)) {
    const count = sectionCounts.get(question.sectionId);
    count[label]=(count[label] || 0)+1;
    const target = lexicalTarget(question,part);
    if (!target) continue;
    for (const reading of target.readings) {
      const id = [target.skill,target.word,reading].join('/');
      if (!lexical.has(id)) lexical.set(id,{...target,reading,banks:new Set(),items:new Set()});
      lexical.get(id).banks.add(label);
      lexical.get(id).items.add(question.id);
    }
  }
}

const rows = [...lexical.values()].map(entry=>{
  const otherReadings = lower.get(entry.skill+'/'+entry.word);
  const exact = otherReadings?.get(entry.reading);
  return {
    ...entry,exact,
    alternative:sort([...(otherReadings?.entries() || [])].filter(([reading])=>reading!==entry.reading)
      .map(([reading,{grade,id}])=>reading+'・'+grade+'・'+id)),
    counterpart:[...entry.word].length===1 ? sort([...(lower.get((entry.skill==='読み' ? '書き' : '読み')+'/'+entry.word)?.entries() || [])]
      .map(([reading,{grade,id}])=>reading+'・'+grade+'・'+id)) : [],
    status:exact ? '下位バンク同語同読' : otherReadings ? '下位バンク異読のみ' : '比較3バンクに同技能語なし',
  };
}).sort((a,b)=>compare(a.skill,b.skill) || compare(a.word,b.word) || compare(a.reading,b.reading));

if (process.argv.includes('--tsv')) {
  console.log('技能\t直接対象\t読み\t1級の収録先\t1級設問ID\t下位比較\t下位一致級\t下位一致ID\t下位の異読と参照ID\t一字の逆技能候補と参照ID');
  for (const row of rows) console.log([
    row.skill,row.word,row.reading,[...row.banks].join('・'),sort(row.items).join('・'),row.status,
    row.exact?.grade || '',row.exact?.id || '',row.alternative.join('／'),row.counterpart.join('／'),
  ].map(value=>value || '—').join('\t'));
} else {
  for (const section of sections) console.log(section.id,sectionCounts.get(section.id));
  for (const [label,bank] of banks) {
    const selected = rows.filter(row=>row.banks.has(label));
    const singles = skill=>new Set(selected.filter(row=>row.skill===skill && [...row.word].length===1).map(row=>row.word));
    const read = singles('読み');
    const write = singles('書き');
    const statuses = Object.fromEntries(Object.entries(Object.groupBy(selected,row=>row.status)).map(([key,value])=>[key,value.length]));
    const review = bank.reduce((sum,question)=>sum+(nextFormatQuestion(question,practice)?parts(question).length:0),0);
    console.log(label,{read:read.size,write:write.size,both:[...read].filter(char=>write.has(char)).length,review,statuses});
  }
  const statuses = Object.fromEntries(Object.entries(Object.groupBy(rows,row=>row.status)).map(([key,value])=>[key,value.length]));
  const read = new Set(rows.filter(row=>row.skill==='読み' && [...row.word].length===1).map(row=>row.word));
  const write = new Set(rows.filter(row=>row.skill==='書き' && [...row.word].length===1).map(row=>row.word));
  console.log('全バンク重複除外',{rows:rows.length,read:read.size,write:write.size,both:[...read].filter(char=>write.has(char)).length,statuses});
}
