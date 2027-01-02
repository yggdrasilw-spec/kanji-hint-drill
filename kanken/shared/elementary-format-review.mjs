import {normalizeReading} from '../../reading.mjs';
import {approvedElementaryRelation,elementaryRelationTarget} from './elementary-relation-review.mjs';
import {approvedElementaryFormation,elementaryFormationTarget} from './elementary-word-formation.mjs';
import {elementaryReadingUseTarget,elementaryWordSlotTarget} from './elementary-context-reading-review.mjs';
import {elementaryCompletionTarget} from './elementary-completion-review.mjs';
import {assessmentMark} from './kanken-assessment.mjs';
import {kanjiReviewVersion} from './kanji-review.mjs';
import {exposureIndex,questionFingerprints} from './kanken-unseen.mjs';

const labels = {
  homophone:'同じ読みの漢字',
  antonym:'反対のことば',
  relations:'ことばの関係',
  'four-kanji':'四字熟語の一字書き取り',
  'three-kanji':'三字熟語の一字書き取り',
  'sec4-kana':'ひらがなの書き方',
  onkun:'音読みと訓読み',
  'sec3-onkun':'同じ字の読み分け',
  'sec6-word-write':'ことばの中の書き取り',
  compound:'熟語作り',
  'kanji-choice':'文に合う漢字',
  structure:'熟語の組み立て',
  'sound-pair':'熟語の音と訓',
};
const parts = q=>q.items || q.pair || [q];
const wordOf = p=>p.word?.split(/[（(]/u)[0].trim();
const context = p=>(p.before || '')+'□'+(p.after || '');
const structureKind=new Map([
  ['反対・対になる','contrast'],['反対のいみやひと組','contrast'],
  ['似た意味','similar'],['にたいみ','similar'],
  ['上の字が下の字を説明','modifier'],['前の字が後ろの字をくわしくする','modifier'],
  ['下から上へ読むと意味が分かる','verb-complement'],
  ['後ろの字に「を・に」をつけて前の字につなげる','verb-complement'],
  ['前の字が後の字のいみをうちけす','negation'],
]);

export function elementaryHomophoneNote(q,p) {
  if (q.sectionId==='homophone' && p.answer==='短' &&
      normalizeReading(p.reading || '')==='たん' && p.after?.startsWith('い時間')) {
    return '出題の読みを確認。「短い時間」の「短」は「みじか」と読みます。';
  }
  return null;
}

function reviewPart(q,p) {
  const section=q.sectionId;
  if (section==='homophone' && (p.type || q.type)==='handwriting' && p.boxes===1 && p.reading) {
    return {section,answer:p.answer,reading:normalizeReading(p.reading),
      context:context(p),word:p.reviewWord};
  }
  const relation=elementaryRelationTarget(q,p);
  if (relation) return relation;
  const formation=elementaryFormationTarget(q,p);
  if (formation) return formation;
  const contextReading=elementaryReadingUseTarget(q,p)||elementaryWordSlotTarget(q,p);
  if (contextReading) return contextReading;
  const completion=elementaryCompletionTarget(q,p);
  if (completion) return completion;
  if (section!=='structure' && section!=='sound-pair') return null;
  const word=wordOf(p);
  if (!word || !(p.choices || []).includes(p.answer)) return null;
  const reading=p.referenceReading || p.word.match(/[（(]([^）)]+)[）)]/u)?.[1];
  const kind=section==='structure' ? structureKind.get(p.answer) : p.answer;
  return kind ? {section,word,answer:p.answer,reading,kind} : null;
}

export function elementaryFormatErrors(result,byId) {
  if (!result?.mock || result.kanjiReviewVersion!==kanjiReviewVersion) return [];
  return result.rows.flatMap((row,rowIndex)=>{
    const q=byId.get(row.id);
    if (!q || !labels[q.sectionId] || q.sectionId!==row.sectionId || q.retired || q.examLegacy ||
        (q.revised && !result.reviewedBank) || q.reviewRevision>(result.reviewRevision || 0)) return [];
    return parts(q).flatMap((p,index)=>{
      const mark=row.marks?.[index];
      if (!mark || mark.status==='blank' || assessmentMark(row,mark)!=='wrong') return [];
      const target=reviewPart(q,p);
      return target ? [{id:q.id,index,rowIndex,label:target.left ? (target.kind==='similar'?'類義語':p.sampleGroup) : labels[target.section],target}] : [];
    });
  });
}

function hasWord(target,next) {
  if (!next.word || target.answer!==next.answer || target.reading!==next.reading) return false;
  const word=next.word.split(next.answer);
  if (word.length!==2) return false;
  const [left,right]=word;
  const [before,after]=target.context.split('□');
  return before.endsWith(left) && after.startsWith(right);
}

function otherWord(target,next) {
  if (target.kind==='completion') return next.kind===target.kind && next.word!==target.word;
  if (target.kind==='kana-spelling') return next.kind===target.kind && next.skill===target.skill && next.answer!==target.answer;
  if (target.kind==='word-slot') return next.answer===target.answer && next.word!==target.word;
  if (['reading-use','reading-contrast'].includes(target.kind)) return next.kind===target.kind && next.word!==target.word;
  if (target.left) return next.kind===target.kind && ![next.left,next.right].some(word=>[target.left,target.right].includes(word));
  if (target.formation) return next.kind===target.kind && next.word!==target.word &&
    (target.kind!=='choice' || next.answer!==target.answer);
  return target.section==='homophone' ? target.answer!==next.answer :
    target.kind===next.kind && target.word!==next.word;
}

export function elementaryFormatCandidates(practice,mockQuestions,originals=[]) {
  const exams=exposureIndex([...mockQuestions,...originals].map(q=>[q.id,questionFingerprints(q)]));
  return practice.flatMap(q=>{
    if (!q.practiceOnly || q.examOnly || q.examLegacy || q.retired || (!labels[q.sectionId] && q.sectionId!=='sec7-sentence-write')) return [];
    if (parts(q).some(p=>elementaryHomophoneNote(q,p))) return [];
    const signatures=questionFingerprints(q);
    if (exams.has(q.id,signatures) || (q.sourceId && exams.has(q.sourceId,signatures))) return [];
    const targets=parts(q).map(p=>reviewPart(q,p));
    return targets.every(target=>target && (!target.left || approvedElementaryRelation(q,target)) &&
      (!target.formation || approvedElementaryFormation(q))) ? [{q,targets}] : [];
  });
}

export function elementaryFormatPractice(candidates,target,mode,limit=3) {
  const seen=exposureIndex();
  const words=new Set();
  const results=[];
  // When a matching reading exists, practice it before other uses of the same written character.
  const pool=target.kind==='word-slot' ? candidates.toSorted((a,b)=>
    Number(b.targets[0].reading===target.reading)-Number(a.targets[0].reading===target.reading)) : candidates;
  for (const {q,targets} of pool) {
    if (targets[0].section!==target.section) continue;
    if (mode==='same' ? target.section!=='homophone' ||
        !targets.some(next=>hasWord(target,next) && next.context!==target.context) :
        !targets.every(next=>otherWord(target,next))) continue;
    const keys=targets.map(next=>next.key || next.word || next.answer);
    if (keys.some(word=>words.has(word))) continue;
    if (target.kind==='reading-use' && results.length===limit-1 && results.length>1 &&
        results.every(item=>item.answer===q.answer)) continue;
    const signatures=questionFingerprints(q);
    if (seen.has(q.id,signatures)) continue;
    seen.add(q.id,signatures);
    keys.forEach(word=>words.add(word));
    results.push(q);
    if (results.length===limit) break;
  }
  return results;
}
