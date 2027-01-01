import {assessmentMark} from './kanken-assessment.mjs';
import {kanjiReviewVersion,reviewQuestionFingerprints} from './kanji-review.mjs';
import {exposureIndex} from './kanken-unseen.mjs';

const parts = q=>q.items || q.pair || [q];
const normal = value=>String(value ?? '').normalize('NFKC').replace(/[□\p{P}\p{Z}\s]/gu,'');
const isReading = type=>type==='reading-choice' || type==='reading';

export function phraseReviewTarget(q,index=0) {
  const p = parts(q)[index];
  if (!p || q.retired || q.examLegacy || q.radical || p.cue || p.givenKanji) return null;
  const type = p.type || q.type;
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
    return target ? [['slot/phrase/'+target.section+'/'+target.skill+'/'+target.term,target.context]] : [];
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
    const overlappingProverb = target.section === 'proverbs' &&
      (next.term.includes(target.term) || target.term.includes(next.term));
    if (mode === 'same' ? next.term !== target.term || next.answer !== target.answer || !next.context || next.context === target.context :
        next.term === target.term || overlappingProverb || terms.has(next.term)) continue;
    const signatures = phraseReviewFingerprints(q);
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

export const hasSamePhraseReview = (id,index)=>sameTermSlots.has(id+'/'+index);
