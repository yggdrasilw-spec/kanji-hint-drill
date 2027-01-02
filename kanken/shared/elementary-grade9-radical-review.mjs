
import {radicalSlotReviewSource} from './kanji-review.mjs';

const names=new Map([
 ['氵','さんずい'],['言','ごんべん'],['亻','にんべん'],['木','きへん'],
 ['⻌','しんにょう'],['糸','いとへん'],['艹','くさかんむり'],['宀','うかんむり'],['雨','あめかんむり'],
 ['女','おんなへん'],['土','つちへん'],['日','ひへん'],
]);

export function elementaryGrade9RadicalPractice(bank,curriculum){
  if (bank.kankenGrade!==9) return [];
  const reusable=bank.questions.filter(q=>q.examLegacy && /^k9-radical-writing-\d+$/u.test(q.id) &&
    q.id!=='k9-radical-writing-10' && q.type==='handwriting' && q.boxes===1 && q.cue && q.reading &&
    !(q.before+q.after).includes(q.answer) && [...(q.before+q.answer+q.after).matchAll(/\p{Unified_Ideograph}/gu)]
      .every(([char])=>curriculum.glyphs[char]?.grade<=bank.schoolGrade));
  const byKey=new Map(reusable.map(q=>[q.cue+'/'+q.answer,q]));
  const review=new Map();
  for(const q of bank.questions){
    if (q.sectionId!=='radical-writing' || q.examLegacy || q.retired || q.practiceOnly || !q.radical)continue;
    for(const part of (q.items||[q])){
      const slot=radicalSlotReviewSource(q,part);
      if (!slot || review.has(slot.key))continue;
      const source=byKey.get(q.radical+'/'+part.answer);
      if (!source)continue;
      const {answer,reading,before,after,boxes}=source;
      const radicalName=names.get(q.radical);
      review.set(slot.key,{id:'k9-review-radical-writing-'+answer,sourceId:source.id,sectionId:q.sectionId,
        practiceOnly:true,type:'handwriting',answer,reading,before,after,boxes,
        radical:q.radical,radicalName,slotReviewKey:slot.key,
        explanation:'「'+answer+'」の ぶしゅは「'+q.radical+'」'+(radicalName?'（'+radicalName+'）':'')+'です。'});
    }
  }
  return [...review.values()];
}
