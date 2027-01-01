import {examSections,mockQuestions} from './kanken-runner.mjs';

const exposureKey = 'kanken-elementary-exposure-v1';
const parts = q => q.items || q.pair || [q];
const normalize = value => String(value ?? '').normalize('NFKC')
  .replace(/[ァ-ヶ]/gu,char => String.fromCharCode(char.charCodeAt(0)-96))
  .replace(/[\p{P}\p{Z}\s]/gu,'');
const pick = (part,...candidates) => candidates.map(field=>part[field]).find(value=>value != null && value !== '');

function partsInContext(q) {
  const list = parts(q);
  if (!Array.isArray(q.context)) return list;
  const content = q.context.map(segment => typeof segment === 'string' ? segment :
    segment.text || list[segment.slot]?.target || list[segment.slot]?.answer || '□');
  return q.context.flatMap((segment,index) => typeof segment === 'string' ? [] : [{
    ...list[segment.slot],before:content.slice(0,index).join(''),after:content.slice(index+1).join('')
  }]);
}

export function questionFingerprints(q) {
  return partsInContext(q).flatMap(part => {
    const type = part.type || q.type;
    const word = pick(part,'target','answer');
    if ((type === 'reading-choice' && part.target || type === 'handwriting') &&
      /\p{Unified_Ideograph}/u.test(word) && (part.before || part.after)) {
      const left = normalize(part.before), right = normalize(part.after);
      const target = normalize(word);
      return [
        ['sentence',left+target+right],
        [['slot',target,normalize(part.target ? part.answer : part.reading)].join('/'),left+'□'+right]
      ];
    }
    const shown = normalize(pick(part,'text','examWord','word','target','char') || q.radical || q.sharedReading);
    const kind = normalize(pick(part,'subtype','inkKind') || type);
    if (!shown) return [];
    return [[['prompt',kind].join('/'),[shown,part.highlightStroke ?? part.stroke ?? part.indices ?? '',
      normalize(part.readingBefore),normalize(part.readingAfter),normalize(part.cue),normalize(part.reading)].join('/')]];
  });
}

function oneEdit(first,second) {
  const a = [...first], b = [...second];
  if (a.length < 8 || b.length < 8 || Math.abs(a.length-b.length)>1) return false;
  if (a.length > b.length) return oneEdit(second,first);
  let index = 0;
  while (index < a.length && a[index] === b[index]) index++;
  if (a[index] === '□' || b[index] === '□') return false;
  return a.slice(index+Number(a.length===b.length)).join('') === b.slice(index+1).join('');
}

export function exposureIndex(entries = []) {
  const ids = new Set();
  const fingerprints = new Map();
  function add(id, signatures) {
    ids.add(id);
    for (const [key,body] of signatures) {
      if (!fingerprints.has(key)) fingerprints.set(key,new Set());
      fingerprints.get(key).add(body);
    }
  }
  for (const [id,signatures] of entries) add(id,signatures);
  function has(id, signatures) {
    return ids.has(id) || signatures.some(([key,body])=>{
      const matches = fingerprints.get(key);
      return matches?.has(body) || (key.startsWith('slot/') && matches && [...matches].some(other=>oneEdit(body,other)));
    });
  }
  return {add,has};
}

function readEntries(storage) {
  const raw = storage.getItem(exposureKey);
  const saved = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(saved) || !saved.every(entry=>Array.isArray(entry) && typeof entry[0]==='string' &&
    Array.isArray(entry[1]) && entry[1].every(pair=>Array.isArray(pair) && pair.length===2 && pair.every(v=>typeof v==='string')))) {
    throw new Error('Invalid exposure history');
  }
  return saved;
}

function mergeEntries(saved, additions) {
  const seen = new Map(saved);
  for (const q of additions) {
    const id = q.sourceId || q.id;
    const next = questionFingerprints(q);
    const combined = new Map([...(seen.get(id) || []),...next].map(pair=>[JSON.stringify(pair),pair]));
    seen.set(id,[...combined.values()]);
  }
  return [...seen];
}

export function rememberQuestions(storage, additions) {
  const serialized = JSON.stringify(mergeEntries(readEntries(storage),additions));
  if (storage.getItem(exposureKey)!==serialized) storage.setItem(exposureKey,serialized);
}

export function legacyExposures(state, byId) {
  const results = [state.lastResult,state.lastMockResult,state.lastUnseenResult,state.lastSupplementResult];
  const ids = new Set([...(state.saved?.ids || []),...Object.keys(state.weak || {}),
    ...results.flatMap(result=>(result?.rows || []).map(row=>row.id)),
    ...(state.history || []).flatMap(result=>[...(result.questionIds || []),...(result.kanjiErrors || []).map(q=>q.id)])]);
  return [...ids].map(id=>byId.get(id) || {id});
}

export function drawUnseen(bank, format, entries, random=Math.random, attempts=36) {
  const prior = exposureIndex(entries);
  const signatures = new Map(bank.questions.map(q=>[q.id,questionFingerprints(q)]));
  const questions = bank.questions.filter(q=>!prior.has(q.id,signatures.get(q.id)) &&
    !(q.supersedes && prior.has(q.supersedes,[])));
  const required = examSections(bank,format);
  const rows = pool => Map.groupBy(pool.filter(q=>!q.practiceOnly&&!q.retired&&!q.examLegacy),q=>q.sectionId);
  const original = rows(bank.questions);
  const remaining = rows(questions);
  // Do not let disappearance of a dedicated selector's entire input activate its fallback.
  for (const section of required) {
    const before = original.get(section.id)||[], after = remaining.get(section.id)||[];
    if (before.some(q=>q.dedicatedSection) && !after.some(q=>q.dedicatedSection)) return null;
    if (bank.kankenGrade===5 && section.id==='compound' && before.some(q=>q.examGroup) && !after.some(q=>q.examGroup)) return null;
    if (bank.kankenGrade===5 && ['sound-pair','homophone'].includes(section.id) &&
      before.some(q=>q.mockDedicated) && !after.some(q=>q.mockDedicated)) return null;
  }
  for (let i=0;i<attempts;i++) {
    let paper;
    try { paper = mockQuestions({...bank,questions},random,format); }
    catch { continue; }
    if (new Set(paper.map(q=>q.id)).size!==paper.length) continue;
    if (paper.some(q=>!required.some(section=>section.id===q.sectionId))) continue;
    if (!required.every(section=>paper.filter(q=>q.sectionId===section.id).flatMap(parts).length===section.mockCount*section.parts)) continue;
    const drawn = exposureIndex();
    if (paper.some(q=>{
      const keys = signatures.get(q.id);
      if (drawn.has(q.id,keys)) return true;
      drawn.add(q.id,keys);
      return false;
    })) continue;
    return paper;
  }
  return null;
}

export function reserveUnseen(storage, bank, format, known=[], random=Math.random) {
  const entries = mergeEntries(readEntries(storage),known);
  const paper = drawUnseen(bank,format,entries,random);
  if (!paper) return null;
  // Write before returning an unseen label, including when the paper is abandoned.
  storage.setItem(exposureKey,JSON.stringify(mergeEntries(entries,paper)));
  return paper;
}
