import {assessmentMark} from './kanken-assessment.mjs';
import {kanjiReviewVersion} from './kanji-review.mjs';

export function strokeReviewTarget(part) {
  if (part?.type==='exam-ink' && part.inkKind==='ending' && part.char && Number.isInteger(part.stroke) &&
      part.stroke>0 && ['とめ','はね','はらい'].includes(part.answer)) {
    const {char,stroke,answer}=part;
    return {char,stroke,answer,kind:'ending',key:char+'/ending/'+stroke};
  }
  if (part?.type!=='stroke-order' || !part.char || !Number.isInteger(part.totalStrokes) || part.totalStrokes<1) return null;
  const {char,totalStrokes:count,highlightStroke:stroke,answer}=part;
  if (part.subtype==='total-strokes' || stroke==null) {
    return answer===count ? {char,kind:'count',count,key:char+'/count'} : null;
  }
  if (!Number.isInteger(stroke) || stroke<1 || stroke>count || answer!==stroke) return null;
  return {char,kind:'order',count,stroke,key:char+'/order/'+stroke};
}

export function elementaryStrokeErrors(result,byId) {
  if (!result?.mock || result.kanjiReviewVersion!==kanjiReviewVersion) return [];
  const entries=new Map();
  for (const [rowIndex,row] of result.rows.entries()) {
    const q=byId.get(row.id);
    if (!q || row.sectionId!==q.sectionId || q.retired || q.examLegacy ||
        (q.revised && !result.reviewedBank) || q.reviewRevision>(result.reviewRevision||0)) continue;
    const parts=q.items||q.pair||[q];
    for (const [index,part] of parts.entries()) {
      const mark=row.marks?.[index];
      if (!mark || mark.status==='blank' || assessmentMark(row,mark)!=='wrong') continue;
      const target=strokeReviewTarget(part);
      if (!target) continue;
      const entry=entries.get(target.key) || {target,refs:[]};
      entry.refs.push({id:q.id,rowIndex,index,group:parts.length>1});
      entries.set(target.key,entry);
    }
  }
  return [...entries.values()];
}

export function strokePracticeGlyphs(curriculum,schoolGrade) {
  return Object.entries(curriculum.glyphs).filter(([,g])=>g.grade<=schoolGrade && g.paths?.length)
    .map(([char,g])=>({char,grade:g.grade,count:g.paths.length}));
}

export function strokeEndingExamples(questions) {
  return [...questions].filter(q=>q.sectionId==='stroke-ending' && !q.retired && !q.examLegacy && !q.practiceOnly)
    .map(strokeReviewTarget).filter(q=>q?.kind==='ending');
}

export function strokePracticeQuestion(target,glyphs,mode,round=0,endingExamples=[]) {
  if (target.kind==='ending') {
    if (mode==='same') return null;
    const alternatives=endingExamples.filter(q=>q.char!==target.char && glyphs.some(g=>g.char===q.char && g.count>=q.stroke));
    const example=alternatives[round%alternatives.length];
    if (!example) return null;
    return {...example,options:['とめ','はね','はらい']};
  }
  const source=glyphs.find(g=>g.char===target.char && g.count===target.count);
  if (!source) return null;
  const same=mode==='same';
  const ordered=glyphs.filter(g=>g.char!==source.char && (target.kind==='count' || g.count>=2))
    .sort((a,b)=>Number(a.count<(target.stroke||0))-Number(b.count<(target.stroke||0)) ||
      Math.abs(a.grade-source.grade)-Math.abs(b.grade-source.grade) ||
      Math.abs(a.count-source.count)-Math.abs(b.count-source.count));
  const glyph=same ? source : ordered[round%ordered.length];
  if (!glyph) return null;
  if (target.kind==='order') {
    if (glyph.count<2) return null;
    const answer=Math.min(target.stroke,glyph.count);
    const options=[answer,...Array.from({length:glyph.count},(_,i)=>i+1)
      .filter(n=>n!==answer).sort((a,b)=>Math.abs(a-answer)-Math.abs(b-answer)).slice(0,2)];
    return {kind:'order',char:glyph.char,options:options.sort((a,b)=>a-b),answer,count:glyph.count};
  }
  const alternatives=glyphs.filter(g=>g.count!==glyph.count && g.char!==source.char)
    .sort((a,b)=>Math.abs(a.grade-glyph.grade)-Math.abs(b.grade-glyph.grade) ||
      Math.abs(a.count-glyph.count)-Math.abs(b.count-glyph.count));
  if (!alternatives.length) return null;
  const options=[glyph.char,...alternatives.slice(0,2).map(g=>g.char)];
  return {kind:'count',char:glyph.char,options,count:glyph.count,answer:glyph.char};
}
