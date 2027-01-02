const partsOf = question => question.items || [question];
const hasKanaBank = part => Boolean(part.kanaBank?.length || part.sharedKanaBank?.length);

export const reviewFormat = question => question.formatKey ?? [
  question.sectionId, question.reviewKind, Boolean(question.passageId),
  ...partsOf(question).map(part=>[
    part.type,part.subtype,hasKanaBank(part),Boolean(part.blankWithoutReading),Boolean(part.kanaTail),
  ]),
].join('|');

const normalize = text => (text || '').normalize('NFKC').replace(/\s+/gu,'');
export const reviewPrompt = question => JSON.stringify([
  normalize(question.context?.text || (typeof question.context === 'string' ? question.context : '')),
  ...partsOf(question).map(part=>[part.before,part.target,part.after,part.word].map(normalize)),
]);
// Index generation verifies that different descriptions in the banks have unique keys.
export function promptKey(question) {
  if (question.promptKey !== undefined) return question.promptKey;
  const text=reviewPrompt(question);
  let hash=2166136261;
  for (let i=0;i<text.length;i++) hash=Math.imul(hash^text.charCodeAt(i),16777619);
  return text.length+':'+(hash>>>0).toString(36);
}

export function compactReviewQuestion(question) {
  const {id,sectionId,passageId,word}=question;
  const keepPart = ({type,answer,reading,target,practiceWord,idiomWord,lexicalPair}) =>
    ({type,answer,reading,target,practiceWord,idiomWord,lexicalPair});
  return {
    id,sectionId,passageId,word,formatKey:reviewFormat(question),promptKey:promptKey(question),
    ...(question.items ? {items:question.items.map(keepPart)} : keepPart(question)),
  };
}

const word = part => part.idiomWord || part.practiceWord ||
  (part.type==='handwriting' ? part.answer : part.target);
const reading = part => part.type==='handwriting' ? part.reading : part.answer;
const sameSense = (a,b) => !a.lexicalPair || !b.lexicalPair || a.lexicalPair===b.lexicalPair;

function exactVocabulary(question,candidate) {
  if (question.word && question.word!==candidate.word) return false;
  const parts=partsOf(candidate);
  return partsOf(question).every((part,index)=>{
    const other=parts[index];
    if (!word(part) || word(part)!==word(other) || !sameSense(part,other)) return false;
    return part.idiomWord ? part.answer===other.answer : Boolean(reading(part)) && reading(part)===reading(other);
  });
}

// A stable source-specific order spreads fresh choices without changing on reload.
function reviewRank(sourceId,candidateId) {
  let hash=2166136261;
  for (const character of sourceId+'|'+candidateId) hash=Math.imul(hash^character.charCodeAt(0),16777619);
  hash ^= hash >>> 16;
  return Math.imul(hash,0x85ebca6b) >>> 0;
}

const banks = new WeakMap();
function formatCandidates(pool,format) {
  if (!banks.has(pool)) banks.set(pool,Map.groupBy(pool,reviewFormat));
  return banks.get(pool).get(format) || [];
}

export function nextFormatQuestion(question,pool,recent=[]) {
  const visits=new Map(recent.map((id,index)=>[id,index]));
  const context=promptKey(question);
  let best, bestExact, bestVisit, bestRank;
  for (const candidate of formatCandidates(pool,reviewFormat(question))) {
    if (candidate.id===question.id || (question.passageId && candidate.passageId===question.passageId)) continue;
    // Text equality is relevant only for the same displayed target.
    if (word(question)===word(candidate) && promptKey(candidate)===context) continue;
    const exact=Number(exactVocabulary(question,candidate));
    const visit=visits.get(candidate.id) ?? -1;
    const rank=reviewRank(question.id,candidate.id);
    if (!best || exact>bestExact || (exact===bestExact &&
        (visit<bestVisit || (visit===bestVisit && rank<bestRank)))) {
      best=candidate;
      bestExact=exact;
      bestVisit=visit;
      bestRank=rank;
    }
  }
  return best;
}

export function counterpartTarget(question) {
  const parts=question.items || [question];
  for (const [index,part] of parts.entries()) {
    const wrote=part.type==='handwriting';
    const character=wrote ? part.answer : part.target;
    const reading=wrote ? part.reading : part.answer;
    const word=Boolean(part.lexicalPair);
    if (!(word || /^\p{Unified_Ideograph}$/u.test(character)) || !reading) continue;
    const sectionId=wrote ? 'reading' : 'sentence-writing';
    const unit=word && [...character].length>1 ? '語' : '字';
    const label='同じ'+unit+(wrote ? 'の読みを練習' : 'の書き取りを練習');
    return {character,reading,sectionId,label,index,lexicalPair:part.lexicalPair};
  }
}

export function counterpartPractice(target,pool) {
  return pool.find(candidate=>candidate.practiceWord===target.character &&
    candidate.sectionId===target.sectionId && (!target.lexicalPair || candidate.lexicalPair===target.lexicalPair) &&
    (candidate.type==='handwriting' ? candidate.reading : candidate.answer)===target.reading);
}
