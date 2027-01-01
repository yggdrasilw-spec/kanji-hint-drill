import {assessmentMark} from './kanken-assessment.mjs';
import {kanjiReviewVersion,reviewQuestionFingerprints} from './kanji-review.mjs';
import {exposureIndex} from './kanken-unseen.mjs';
import {relationReviewSources} from './relation-review-sources.mjs';
import {kunReviewSources,soundReviewSources,structureReviewSources} from './structure-homophone-sources.mjs';
import {normalizeReading} from '../../reading.mjs';
import {correctionReviewSources,reusedEndingReviews} from './editing-review-sources.mjs?v=fixed-spelling-2';
import {remainingFormatSources} from './remaining-format-sources.mjs';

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

function structureTarget(q,p,type) {
  if (!upperGrades.has(q.gradeId) || q.sectionId !== 'structure' || type !== 'choice-generic' ||
      !p.word || p.choices?.length !== 5) return null;
  const category = p.choices.indexOf(p.answer);
  if (category<0) return null;
  const term = p.structureWord || p.word;
  return {section:q.sectionId,skill:'structure',category,type,grade:q.gradeId,examId:q.id,
    word:term,term,context:normal(p.word),answer:p.answer,boxes:0,withBank:false};
}

function soundTarget(q,p,type,index) {
  if (q.sectionId !== 'homophone' || !p.answer || !p.reading || !(p.before || p.after)) return null;
  const supported = (q.gradeId === '4' || q.gradeId === '3') && type === 'choice-generic' ||
    q.gradeId === 'grade2' && type === 'handwriting' && p.boxes === 2;
  if (!supported) return null;
  const origin = p.soundSource?.split('/')[0] || q.id;
  const skill = kunReviewSources.has(origin) ? 'homophone-kun' : 'homophone-on';
  const reading = normalizeReading(p.reading);
  return {section:q.sectionId,skill,type,grade:q.gradeId,examId:q.id,index,
    word:p.focusWord || p.answer,term:p.answer+'/'+reading,reading,
    context:normal((p.before || '')+'□'+(p.after || '')),answer:p.answer,boxes:p.boxes || 0,withBank:false};
}

function editingTarget(q,p,type) {
  if (!upperGrades.has(q.gradeId) || type !== 'handwriting' || !p.answer) return null;
  if (q.sectionId === 'okurigana' && p.boxes === 1 && p.reading && p.kanaTail && (p.before || p.after)) {
    return {section:q.sectionId,skill:'okurigana',type,grade:q.gradeId,examId:q.id,
      term:p.answer+p.kanaTail,reading:normalizeReading(p.reading),answer:p.answer,
      tail:p.kanaTail,alternates:[...new Set(p.acceptedKanaTails || [])].sort().join('/'),
      needsWhole:Boolean(p.requireWholeAnswer),hiragana:Boolean(p.requireHiragana),
      context:normal((p.before || '')+'□'+(p.after || '')),boxes:1,withBank:false};
  }
  if (q.sectionId === 'correction' && p.boxes === 2 && p.boxLabels?.length === 2 && p.word) {
    const [wrong,correct] = [...p.answer];
    if (!wrong || !correct || wrong===correct || p.word.split(wrong).length!==2) return null;
    return {section:q.sectionId,skill:'correction',type,grade:q.gradeId,examId:q.id,
      term:p.answer,answer:p.answer,correct,context:normal(p.word),boxes:2,withBank:false};
  }
  return null;
}

const remainingLabels = {
  'kanji-identification':['漢字識別','共通する字','同じ字を別の熟語で見分ける','ほかの字を熟語で見分ける'],
  onkun:['音訓','熟語の読み','同じ熟語の読みを別の文で確認','別の熟語の音読みを練習'],
  common:['共通漢字','書き取り','同じ共通漢字を別の文で書く','ほかの共通漢字を書く'],
  'article-read':['文章題','読み','同じ語の読みを別の文章で確認','別の文章で読みを練習'],
  'article-write':['文章題','書き取り','同じ語を別の文章で書く','別の文章で書き取りを練習'],
};

function remainingTarget(q,p,type,index) {
  const section=q.sectionId;
  if (index!==0 || !upperGrades.has(q.gradeId) || !p.answer || !remainingLabels[section]) return null;
  const base={section,skill:section,type,grade:q.gradeId,examId:q.id,answer:p.answer,
    boxes:p.boxes || 0,withBank:Boolean(p.blankWithoutReading)};
  if (section==='kanji-identification') {
    if (type!=='choice-generic' || p.words?.length!==3 || !p.choices?.includes(p.answer)) return null;
    return {...base,term:p.answer,context:normal(p.words.slice().sort().join('/'))};
  }
  const context=normal((p.before || '')+'□'+(p.after || ''));
  if (section==='common') {
    if (type!=='handwriting' || p.boxes!==1 || !p.blankWithoutReading ||
        !p.kanaBank?.length || p.before?.split('□').length!==3) return null;
    return {...base,term:p.answer,context};
  }
  if (section==='article-write') {
    if (type!=='handwriting' || !p.reading || !compound(p.answer) || !(p.before || p.after)) return null;
    return {...base,term:p.answer,reading:normalizeReading(p.reading),context};
  }
  if (!isReading(type) || !compound(p.target)) return null;
  if (section==='article-read' && !(p.before || p.after)) return null;
  return {...base,term:p.target,context,hiragana:Boolean(p.requireHiragana),
    readings:[...new Set([p.answer,...(p.acceptedReadings || [])])]};
}

export function phraseReviewTarget(q,index=0) {
  const p = parts(q)[index];
  if (!p || q.retired || q.examLegacy || q.radical || p.cue || p.givenKanji) return null;
  const type = p.type || q.type;
  const wordQuestion = (q.id===alternateArticle ? compoundTarget(q,p,type) : remainingTarget(q,p,type,index)) ||
    compoundTarget(q,p,type) || writingTarget(q,p,type) ||
    structureTarget(q,p,type) || soundTarget(q,p,type,index) || editingTarget(q,p,type);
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
  const base = reviewQuestionFingerprints(q);
  // The generic choice fingerprint would identify these questions by kana alone.
  // For review, keep the complete sentence and the position of its target instead.
  const fingerprints = q.sectionId === 'homophone' ?
    base.filter(([key])=>key!=='prompt/choicegeneric') : base;
  return [...fingerprints,...parts(q).flatMap((part,index)=>{
    const target = phraseReviewTarget(q,index);
    if (!target) return [];
    const signature = ['slot/phrase/'+target.section+'/'+target.skill+'/'+target.term,target.context];
    if (target.section === 'relations') return [signature,relationPair(target)];
    if (target.section === 'homophone') {
      return [signature,['sentence',normal((part.before || '')+part.answer+(part.after || ''))]];
    }
    return [signature];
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
      if (!target || (remainingLabels[target.section] && !remainingFormatSources.has(q.id))) return [];
      return [{id:q.id,index,target}];
    });
  });
}

export function phraseReviewPractice(questions,target,mode,exclusions,limit=3) {
  if (!target || !['same','other'].includes(mode)) return [];
  const seen = exposureIndex(exclusions);
  const terms = new Set();
  const candidates = [];
  for (const q of questions) {
    if (q.examOnly || ((q.items || q.pair) && !['homophone','onkun'].includes(target.section))) continue;
    const next = phraseReviewTarget(q);
    if (!next || next.section !== target.section || next.grade !== target.grade || next.skill !== target.skill || next.type !== target.type ||
        next.boxes !== target.boxes || next.withBank !== target.withBank) continue;
    if (remainingLabels[target.section]) {
      if (next.hiragana!==target.hiragana) continue;
      if (mode==='same' && (q.id!==remainingFormatSources.get(target.examId) ||
          target.readings?.some(reading=>!next.readings.includes(reading)) ||
          next.reading!==target.reading)) continue;
      if (mode==='other' && next.reading && next.reading===target.reading) continue;
    }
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
    if (target.section === 'structure') {
      if (next.category !== target.category) continue;
      if (mode==='same' ? q.structureSource !== target.examId : !structureReviewSources.has(q.id)) continue;
    }
    if (target.section === 'homophone') {
      const source = target.examId+'/'+target.index;
      if (mode==='same') {
        if (q.soundSource !== source &&
            !(source==='k4-m2-homophone-02-r2/2' && q.id==='k4-practice-exam-depth-homophone-3')) continue;
      } else if (!soundReviewSources.has(q.id) ||
          parts(q).some((p,i)=>p.answer===target.answer || phraseReviewTarget(q,i)?.skill!==target.skill)) continue;
    }
    if (target.section === 'okurigana') {
      if (next.needsWhole !== target.needsWhole || next.hiragana !== target.hiragana) continue;
      if (mode==='same' ? next.reading !== target.reading || next.alternates !== target.alternates ||
          (q.editingSource !== target.examId && q.id !== reusedEndingReviews.get(target.examId)) :
          (next.answer === target.answer || (!q.editingSource && !q.practiceOnly))) continue;
    }
    if (target.section === 'correction') {
      if (mode==='same' ? q.editingSource !== target.examId || next.correct !== target.correct :
          (!correctionReviewSources.has(q.id) || next.correct === target.correct)) continue;
    }
    const isRelation = target.section === 'relations';
    if (isRelation) {
      if (mode === 'same' && (q.relationSource !== target.examId ||
          next.partner !== target.partner || next.reading !== target.reading)) continue;
      if (mode === 'other' && (!relationReviewSources.has(q.id) ||
          [next.word,next.partner].some(word=>word===target.word || word===target.partner))) continue;
    }
    const overlappingProverb = target.section === 'proverbs' &&
      (next.term.includes(target.term) || target.term.includes(next.term));
    if (mode === 'same' ? next.term !== target.term || next.answer !== target.answer ||
        !next.context || next.context === target.context :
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
  const remaining=remainingLabels[target.section];
  if (remaining) {
    const [family,skill,same,other]=remaining;
    return {family,skill,same,other};
  }
  if (target.section === 'correction') {
    return {family:'誤字訂正',skill:'誤字と正字',same:'同じ語の誤字を別の文で直す',other:'別の語で誤字訂正を練習'};
  }
  if (target.section === 'okurigana') {
    return {family:'送り仮名',skill:'書き取り',same:'同じ語の送り仮名を別の文で確認',other:'別の語で送り仮名を練習'};
  }
  if (target.section === 'structure') {
    return {family:'熟語構成',skill:'成り立ち',same:'同じ熟語の成り立ちを確認',other:'別の熟語で同じ成り立ちを練習'};
  }
  if (target.section === 'homophone') {
    const family = target.skill === 'homophone-kun' ? '同訓異字' : '同音異字';
    return {family,skill:'漢字',same:'同じ語の漢字を別の文脈で確認',other:'別の語で'+family+'を練習'};
  }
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

export const hasSamePhraseReview = (id,index,target)=>target?.skill === 'reading' || target?.skill === 'writing' || ['relations','structure','homophone','okurigana','correction'].includes(target?.section) || (index===0 && remainingFormatSources.has(id)) || sameTermSlots.has(id+'/'+index);
