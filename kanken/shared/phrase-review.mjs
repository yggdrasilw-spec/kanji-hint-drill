import {assessmentMark} from './kanken-assessment.mjs';
import {kanjiReviewVersion,reviewQuestionFingerprints} from './kanji-review.mjs';
import {exposureIndex} from './kanken-unseen.mjs';
import {relationReviewSources} from './relation-review-sources.mjs';

const parts = q=>q.items || q.pair || [q];
const normal = value=>String(value ?? '').normalize('NFKC').replace(/[□\p{P}\p{Z}\s]/gu,'');
const isReading = type=>type==='reading-choice' || type==='reading';
const upperGrades = new Set(['4','3','pre2','grade2','pre1']);
const reusedWriting = new Map([
  ['k4-m3-sentence-writing-01','k4-w3-04'],
  ['k4-m3-sentence-writing-04','k4-w3-08'],
]);
const alternateArticle = 'kp1-context-article-read-10'; // 鬱蒼, already written and graded as a whole word.
const compound = value=>/^(?=.{2,}$)[\p{Unified_Ideograph}々ぁ-ゖ]+$/u.test(value || '') &&
  /\p{Unified_Ideograph}/u.test(value || '');

function compoundTarget(q,p,type) {
  if (!upperGrades.has(q.gradeId) || !isReading(type) || !compound(p.target) ||
      !p.answer || !(p.before || p.after) || p.kanaBank?.length ||
      (q.sectionId !== 'reading' && q.id !== alternateArticle)) return null;
  const readings = [...new Set([p.answer,...(p.acceptedReadings || [])])].sort();
  return {section:'reading',skill:'reading',type,grade:q.gradeId,examId:q.id,
    word:p.target,term:p.target,context:normal((p.before || '')+'□'+(p.after || '')),
    answer:p.answer,readings,hiragana:Boolean(p.requireHiragana),boxes:0,withBank:false};
}

function writingTarget(q,p,type) {
  if (!upperGrades.has(q.gradeId) || q.sectionId !== 'sentence-writing' || type !== 'handwriting' ||
      !/^[\p{Unified_Ideograph}々]{2,3}$/u.test(p.answer || '') || [...p.answer].length !== p.boxes ||
      !p.reading || !(p.before || p.after) || p.kanaTail || p.blankWithoutReading ||
      p.kanaBank?.length || p.sharedKanaBank?.length) return null;
  return {section:q.sectionId,skill:'writing',type,grade:q.gradeId,examId:q.id,word:p.answer,term:p.answer,
    context:normal((p.before || '')+'□'+(p.after || '')),answer:p.answer,reading:p.reading,
    boxes:p.boxes,withBank:false};
}

const relationKind = value=>value==='対義語' ? 'antonym' : value==='類義語' ? 'synonym' : null;
export const relationReviewNotation = 'k4-m2-relations-09';
const relationKey = 'relation/pair/';
const relationPair = target=>[relationKey+target.skill,[target.word,target.partner].sort().join('/')];

function relationTarget(q,p,type) {
  if (!upperGrades.has(q.gradeId) || q.sectionId !== 'relations' || type !== 'handwriting' ||
      !p.word || !p.answer || !p.reading || ![1,2].includes(p.boxes)) return null;
  const skill = relationKind(p.sampleGroup || p.groupInstruction?.match(/対義語|類義語/u)?.[0]);
  if (!skill) return null;
  const partner = p.relationPartner || (p.before || '').split('―').at(-1).trim()+p.answer+(p.after || '');
  if (!partner || partner === p.word) return null;
  return {section:q.sectionId,skill,type,grade:q.gradeId,examId:q.id,
    word:p.word,partner,term:p.word+'/'+partner,context:normal((p.before || '')+'□'+(p.after || '')),
    answer:p.answer,reading:p.reading,boxes:p.boxes,withBank:false};
}

export function phraseReviewTarget(q,index=0) {
  const p = parts(q)[index];
  if (!p || q.retired || q.examLegacy || q.radical || p.cue || p.givenKanji) return null;
  const type = p.type || q.type;
  const wordQuestion = compoundTarget(q,p,type) || writingTarget(q,p,type);
  if (wordQuestion) return wordQuestion;
  const relation = relationTarget(q,p,type);
  if (relation) return relation;
  const isIdiom = q.sectionId === 'four-kanji';
  const isProverb = q.sectionId === 'proverbs';
  if (!isIdiom && !isProverb) return null;
  const mode = p.subtype || q.subtype;
  const skill = mode === 'meaning' && (type === 'choice-generic' || isReading(type)) ? 'meaning' :
    type === 'handwriting' && Number.isInteger(p.boxes) && p.boxes > 0 ? 'completion' : null;
  if (!skill || !p.answer || (isIdiom && !p.idiomWord && !q.idiomWord)) return null;
  const filled = (p.before || '')+p.answer+(p.after || '');
  const word = isIdiom ? p.idiomWord || q.idiomWord : p.reviewPhrase || filled;
  const term = normal(word);
  if (!term || (!isIdiom && !p.before && !p.after)) return null;
  const text = normal(filled);
  const context = skill === 'meaning' ? normal(p.word) :
    text.includes(term) ? text.replace(term,'') : normal(p.before)+normal(p.after);
  return {
    section:q.sectionId,skill,type,grade:q.gradeId,word,term,context,answer:p.answer,
    boxes:p.boxes || 0,withBank:Boolean(p.blankWithoutReading || (skill === 'meaning' && p.kanaBank?.length)),
  };
}

export function phraseReviewFingerprints(q) {
  return [...reviewQuestionFingerprints(q),...parts(q).flatMap((_,index)=>{
    const target = phraseReviewTarget(q,index);
    if (!target) return [];
    const signature = ['slot/phrase/'+target.section+'/'+target.skill+'/'+target.term,target.context];
    return target.section === 'relations' ? [signature,relationPair(target)] : [signature];
  })];
}

export function phraseReviewErrors(result,byId) {
  if (!result?.mock || result.kanjiReviewVersion !== kanjiReviewVersion) return [];
  return result.rows.flatMap(row=>{
    const q = byId.get(row.id);
    if (!q || row.sectionId !== q.sectionId ||
        (q.revised && !result.reviewedBank) || q.reviewRevision > (result.reviewRevision || 0)) return [];
    return parts(q).flatMap((_,index)=>{
      const mark = row.marks?.[index];
      if (!mark || mark.status==='blank' || assessmentMark(row,mark)!=='wrong') return [];
      const target = phraseReviewTarget(q,index);
      return target ? [{id:q.id,index,target}] : [];
    });
  });
}

export function phraseReviewPractice(questions,target,mode,exclusions,limit=3) {
  if (!target || !['same','other'].includes(mode)) return [];
  const seen = exposureIndex(exclusions);
  const terms = new Set();
  const candidates = [];
  for (const q of questions) {
    if (q.items || q.pair || q.examOnly) continue;
    const next = phraseReviewTarget(q);
    if (!next || next.section !== target.section || next.grade !== target.grade || next.skill !== target.skill || next.type !== target.type ||
        next.boxes !== target.boxes || next.withBank !== target.withBank) continue;
    if (target.skill === 'reading') {
      if (next.hiragana !== target.hiragana) continue;
      if (mode === 'same' && (next.readings.join('/') !== target.readings.join('/') ||
          (q.id !== 'compound-context-'+target.examId &&
          !(target.examId === 'kp1-m2-reading-04' && q.id === alternateArticle)))) continue;
    }
    if (target.skill === 'writing') {
      if (mode === 'same' && (next.reading !== target.reading ||
          (q.id !== 'compound-writing-'+target.examId && q.id !== reusedWriting.get(target.examId)))) continue;
      if (mode === 'other' && next.reading === target.reading) continue;
    }
    const isRelation = target.section === 'relations';
    if (isRelation) {
      if (mode === 'same' && (q.relationSource !== target.examId ||
          (target.examId !== relationReviewNotation &&
          (next.partner !== target.partner || next.reading !== target.reading)))) continue;
      if (mode === 'other' && (!relationReviewSources.has(q.id) ||
          [next.word,next.partner].some(word=>word===target.word || word===target.partner))) continue;
    }
    const overlappingProverb = target.section === 'proverbs' &&
      (next.term.includes(target.term) || target.term.includes(next.term));
    const differentTerm = isRelation && target.examId === relationReviewNotation ? next.word !== target.word :
      next.term !== target.term;
    if (mode === 'same' ? differentTerm || next.answer !== target.answer || !next.context || next.context === target.context :
        next.term === target.term || overlappingProverb || terms.has(next.term)) continue;
    const fingerprints = phraseReviewFingerprints(q);
    const signatures = isRelation && mode === 'same' ? fingerprints.filter(([key])=>!key.startsWith(relationKey)) : fingerprints;
    if (seen.has(q.id,signatures) || (q.sourceId && seen.has(q.sourceId,signatures))) continue;
    seen.add(q.id,signatures);
    if (q.sourceId) seen.add(q.sourceId,signatures);
    terms.add(next.term);
    candidates.push(q);
    if (candidates.length === limit) break;
  }
  return candidates;
}

export function phraseReviewLabels(target) {
  if (target.section === 'relations') {
    const family = target.skill === 'antonym' ? '対義語' : '類義語';
    return {family,skill:'漢字',same:'同じ語の'+family+'を別の文脈で確認',other:'別の語で'+family+'を練習'};
  }
  if (target.skill === 'reading') {
    return {family:'熟語',skill:'読み',same:'同じ熟語の読みを別の文脈で確認',other:'別の熟語の読みを練習'};
  }
  if (target.skill === 'writing') {
    return {family:'語句',skill:'書き取り',same:'同じ語句を別の文脈で書く',other:'別の語句の書き取りを練習'};
  }
  const family = target.section === 'four-kanji' ? '四字熟語' : '故事・ことわざ';
  const skill = target.skill === 'meaning' ? (isReading(target.type) ? '意味と読み' : '意味') : '補充';
  return {family,skill,same:'同じ語の'+skill+'を別の文脈で確認',other:'別の語で'+skill+'を練習'};
}

// Verified independent same-term slots. The practice bank stays on the practice route.
const sameTermSlots = new Set(`
k4-m1-four-kanji-01/0
k4-m1-four-kanji-02/0
k4-m1-four-kanji-03/0
k4-m1-four-kanji-04/0
k3-m1-four-kanji-01/0
k3-m1-four-kanji-02/0
k3-m1-four-kanji-03/0
k3-m1-four-kanji-04/0
kp2-four-kanji-m1-01/0
kp2-four-kanji-m1-02/0
kp2-four-kanji-m1-03/0
kp2-four-kanji-m1-05/0
kp2-four-kanji-m1-11/0
kp2-four-kanji-m1-12/0
kp2-four-kanji-m1-13/0
k2-four-kanji-m1-01/0
k2-four-kanji-m1-02/0
k2-four-kanji-m1-03/0
k2-four-kanji-m1-05/0
k2-four-kanji-m1-11/0
k2-four-kanji-m1-12/0
k2-four-kanji-m1-13/0
kp1-m1-four-kanji-01/0
kp1-m1-four-kanji-02/0
kp1-m1-four-kanji-04/0
kp1-m1-four-kanji-05/0
kp1-m1-four-kanji-11/0
kp1-m1-four-kanji-12/0
kp1-m1-four-kanji-13/0
kp1-m1-proverbs-02/0
kp1-m1-proverbs-03/0
kp1-m1-proverbs-08/0
kp1-m2-proverbs-01/0
kp1-m2-proverbs-08/0
kp1-m3-proverbs-05/0
kp1-m3-proverbs-08/0
kp1-m3-proverbs-09/0
`.trim().split('\n'));

export const hasSamePhraseReview = (id,index,target)=>target?.skill === 'reading' || target?.skill === 'writing' || target?.section === 'relations' || sameTermSlots.has(id+'/'+index);
