import {normalizeReading} from '../../reading.mjs';
import {gradeCharacters} from '../../core.mjs';
import {exposureIndex,questionFingerprints} from './kanken-unseen.mjs';
import {wordReadingFor} from './grade7-word-reading.mjs?v=elementary-word-review-2';

export const kanjiReviewVersion = 1;
// Fixed papers keep their printed form and scoring. These slots are reviewed in context.
const fixedReviewExceptions = new Map([
  ['kp1-m3-outside-03/0','「いわゆる」は「所謂」と語全体で読む熟字訓。'],
  ['kp1-m2-outside-10/0','辞書の「一に」は「いつに」。「ひとえに」は同じ意味で使われる別の読みの語。'],
  ['kp1-m2-onkun-05/1','辞書の表記は「擢んでる（ぬきんでる）」。「ぬき」が漢字部分で、「んでる」は送り仮名。'],
  ['kp1-m1-sentence-writing-08/0','「とりで」には砦・塞・寨の表記がある。字形を見比べる。'],
  ['kp1-m2-sentence-writing-14/0','ここで指す生き物の「たこ」には蛸・鮹の表記がある。'],
  ['kp1-m2-sentence-writing-15/0','「はえ」は蠅とも書き、蝿はその異体字。'],
  ['kp1-m2-article-write-04/0','燈は灯の旧字体。「ともしび」は火をともした明かりを指す。'],
]);

export const fixedReviewException = (id,index) => fixedReviewExceptions.get(id+'/'+index);


const han = text => typeof text === 'string' ? text.match(/\p{Unified_Ideograph}/gu) || [] : [];
const single = text => typeof text === 'string' && /^\p{Unified_Ideograph}$/u.test(text);
const lexicalWriting = new Set(['relations','antonym','four-kanji','three-kanji','homophone','proverbs','common']);
const reading = type => type === 'reading-choice' || type === 'reading';
const smallKana = text => typeof text === 'string' && /^[ぁ-ゖァ-ヶー\s]+$/u.test(text);
const partsOf = q => q.items || q.pair || [q];
const normalized = text => String(text ?? '').normalize('NFKC').replace(/[\p{P}\p{Z}\s]/gu,'');
const contextKey = (detail,part) => [
  detail.text,part.answer,part.reading,part.before,part.after,part.word
].map(normalized).join('/');

function targetOf(q, part) {
  const type = part.type || q.type;
  if (q.sectionId === 'radical-pair') return {skill:'radical', text:q.target || q.targetChar, direct:type === 'choice-generic'};
  if (type === 'handwriting' || type === 'correction') {
    return {skill:'writing', text:part.answer, direct:type === 'handwriting' && part.boxes === 1 && !part.kanaTail && !part.givenKanji && !lexicalWriting.has(q.sectionId)};
  }
  if (reading(type)) return {skill:'reading', text:part.target || part.word, direct:Boolean(part.target)};
  if (type === 'compound-build') return {skill:'other', text:part.answer};
  if (part.char) return {skill:'other', text:part.char};
  if (['sound-pair','onkun','structure'].includes(q.sectionId)) {
    return {skill:'other', text:part.word?.split(/[（(]/u)[0]};
  }
  if (['compound','kanji-choice'].includes(q.sectionId)) return {skill:'other', text:part.answer};
  return {skill:'other'};
}

const labels = {
  legacy:'この記録には字別の採点に必要な情報がありません。',
  word:'ことば・組として見直す',
  wordCorrect:'ことば・組は正解（字ごとの採点なし）',
  other:'字ごとの正誤を分けられない形式',
  hint:'手がかりつきの問題',
  blank:'未解答・飛ばした問題',
  timeout:'時間切れまでに未解答',
  ink:'手書きの判定を見直す',
  form:'語の形・表記の違いを確認する問題',
  unknown:'採点の根拠を確認できない問題'
};
export const kanjiReviewReasons = labels;

function outcome(q, part, detail, row, index, result) {
  if (result.kanjiReviewVersion !== kanjiReviewVersion || row.sectionId !== q.sectionId ||
    q.retired || (q.revised && !result.reviewedBank) || q.reviewRevision > (result.reviewRevision || 0)) return 'legacy';
  const mark = row.marks?.[index];
  if (!mark) return 'unknown';
  if (mark.status === 'blank') return result.kanjiReviewTimedOut ? 'timeout' : 'blank';
  if (row.assisted || q.radical || (part.cue && !part.practiceCue) || part.givenKanji) return 'hint';
  if (!detail.direct || !single(detail.text)) {
    return han(detail.text).length > 1 ? (mark.status === 'correct' ? 'wordCorrect' : 'word') : 'other';
  }
  const value = q.items || q.pair ? row.answer?.[index] : row.answer;
  if (detail.skill === 'writing') {
    if (!Array.isArray(value?.[0]) || !value[0].length) return 'ink';
    if (typeof mark.manual === 'boolean' && ['review','unavailable'].includes(mark.status)) {
      return mark.manual ? 'correct' : 'wrong';
    }
    return mark.status === 'correct' ? 'correct' : 'ink';
  }
  if (row.kanjiKanaInk?.[index]) return 'ink';
  if (!(detail.skill === 'radical' ? typeof value === 'string' && value.trim() : row.kanjiKanaInk?.[index] === false && smallKana(value))) return 'unknown';
  return ['correct','wrong'].includes(mark.status) ? mark.status : 'unknown';
}

export function collectKanjiReview(result, byId, curriculum, history, newGroup) {
  const newCharacters = new Set(newGroup?.characters);
  const priorGroups = newGroup?.priorGroups || [];
  const priorGrade = new Map(priorGroups.flatMap(({grade,characters})=>characters.map(char=>[char,grade])));
  const entries = new Map();
  const followups = new Map();
  const errors = [];
  const wordMistakes = new Map();
  const previous = new Map();
  for (const record of history) {
    if (record.id === result.id || !Number.isFinite(record.date) || !(record.date < result.date) ||
      record.kanjiReviewVersion !== kanjiReviewVersion || !Array.isArray(record.kanjiErrors)) continue;
    for (const failure of record.kanjiErrors) {
      if (typeof failure?.context !== 'string') continue;
      const source = byId.get(failure.id);
      if (failure.skill==='writing' && lexicalWriting.has(source?.sectionId)) continue;
      if (failure.skill === 'reading' && source && partsOf(source).some((part,index)=>
        wordReadingFor(source,index) && part.target === failure.char &&
        contextKey(targetOf(source,part),part) === failure.context)) continue;
      const key = failure.char + '/' + failure.skill;
      if (!previous.has(key)) previous.set(key,[]);
      previous.get(key).push({...failure,date:record.date});
    }
  }
  for (const row of result.rows) {
    const q = byId.get(row.id);
    if (!q) continue;
    for (const [index,part] of partsOf(q).entries()) {
      const note = result.mock && fixedReviewException(q.id,index);
      if (note && result.kanjiReviewVersion === kanjiReviewVersion) {
        if (!followups.has('form')) followups.set('form',new Map());
        followups.get('form').set(q.id,{id:q.id,index,note});
        continue;
      }
      const term = wordReadingFor(q,index);
      if (term) {
        const status = outcome(q,part,{skill:'reading',text:term.word,direct:false},row,index,result);
        const value = q.items || q.pair ? row.answer?.[index] : row.answer;
        if (term.reading && status === 'word' && row.marks[index].status === 'wrong' &&
          row.kanjiKanaInk?.[index] === false && smallKana(value)) {
          if (!wordMistakes.has(term.word)) wordMistakes.set(term.word,{...term,id:q.id});
        }
        continue;
      }
      const detail = targetOf(q,part);
      const chars = [...new Set(han(detail.text).filter(char=>(curriculum.glyphs[char]?.grade || newCharacters.has(char) || priorGrade.has(char))))];
      const status = outcome(q,part,detail,row,index,result);
      const ref = {id:q.id,index};
      if (!['correct','wrong'].includes(status)) {
        if (!followups.has(status)) followups.set(status,new Map());
        followups.get(status).set(q.id,{...ref,word:detail.text});
      }
      for (const char of chars) {
        if (!entries.has(char)) entries.set(char,{char,grade:newCharacters.has(char) ? newGroup.grade : priorGrade.get(char) ?? curriculum.glyphs[char].grade,skills:new Map()});
        const {skills} = entries.get(char);
        if (!skills.has(detail.skill)) skills.set(detail.skill,{kind:detail.skill,correct:0,wrong:0,unknown:0,refs:[],repeat:false,priorDates:new Set()});
        const skill = skills.get(detail.skill);
        if (status === 'correct') skill.correct++;
        else if (status === 'wrong') {
          skill.wrong++;
          const context = contextKey(detail,part);
          errors.push({char,skill:detail.skill,id:q.id,context});
          for (const failure of previous.get(char + '/' + detail.skill) || []) {
            if (failure.id !== q.id && failure.context !== context) skill.priorDates.add(failure.date);
          }
          skill.repeat = skill.priorDates.size > 0;
        } else skill.unknown++;
        skill.refs.push({...ref,status});
      }
    }
  }
  const priority = entry => Math.max(...Array.from(entry.skills.values(),s=>s.repeat ? 4 : s.wrong ? 3 : s.correct ? 2 : 1));
  const ordered = [...entries.values()].sort((a,b)=>priority(b)-priority(a)||a.char.localeCompare(b.char,'ja'));
  return {
    recorded:result.kanjiReviewVersion === kanjiReviewVersion,
    groups:[...(newGroup ? [newGroup] : []),...priorGroups,...curriculum.grades].map(({grade,characters,label})=>{
      const total = characters || gradeCharacters(curriculum,grade);
      const asked = ordered.filter(entry=>entry.grade===grade);
      const unknown = asked.filter(entry=>[...entry.skills.values()].every(skill=>!skill.wrong && !skill.correct)).length;
      return {...(label ? {label} : {}),grade,total:total.length,asked,unknown,unasked:total.filter(char=>!entries.has(char))};
    }),
    followups, errors, wordMistakes:[...wordMistakes.values()]
  };
}

// A shared radical or a supplied radical clue is evidence about that task alone.
export function radicalSlotReviewSource(q,part) {
  if (q.sectionId === 'radical-pair' && q.items?.[1]?.inkKind === 'radical') {
    const type = part.type === 'choice-generic' ? 'name' : 'shape';
    const label = type === 'name' ? '共通の部首名' : '共通の部首の形';
    return {key:type+'/'+q.items[0].answer,label:[...q.target].join('・')+'の'+label};
  }
  if (q.sectionId === 'radical-writing' && q.radical && part.type === 'handwriting') {
    return {key:'write/'+q.radical+'/'+part.answer,label:(q.radicalName || '「'+q.radical+'」')+'を手がかりに「'+part.answer+'」を書く'};
  }
  return null;
}

export function radicalSlotMistakes(result,byId) {
  if (!result.mock || result.kanjiReviewVersion !== kanjiReviewVersion) return [];
  const mistakes = new Map();
  for (const row of result.rows) {
    const q = byId.get(row.id);
    if (!q || row.sectionId !== q.sectionId || row.assisted || q.retired ||
      (q.revised && !result.reviewedBank) || q.reviewRevision > (result.reviewRevision || 0)) continue;
    for (const [index,part] of partsOf(q).entries()) {
      const mark = row.marks?.[index];
      const value = q.items || q.pair ? row.answer?.[index] : row.answer;
      if (!mark || !value?.length || mark.status === 'blank' ||
        !(mark.manual === false || (mark.manual === undefined && mark.status === 'wrong'))) continue;
      const source = radicalSlotReviewSource(q,part);
      if (source && !mistakes.has(source.key)) mistakes.set(source.key,source);
    }
  }
  return [...mistakes.values()];
}

export function kanjiPracticePool(bank, char, skill, excluded) {
  return bank.questions.filter(q=>{
    if (excluded.has(q.id) || q.retired || q.examOnly || q.examLegacy || q.radical) return false;
    if (skill === 'radical') return q.sectionId === 'radical-pair' && (q.target || q.targetChar) === char &&
      partsOf(q).every(part=>part.type === 'choice-generic');
    if (q.items || q.pair || (skill === 'reading' && wordReadingFor(q,0))) return false;
    const detail = targetOf(q,q);
    return detail.skill === skill && detail.direct && detail.text === char && !q.cue;
  });
}

export function reviewQuestionFingerprints(q) {
  // The kana printed next to a writing blank is a clue, not the filled-in text.
  const writingAnswer = part => (part.type || q.type) === 'handwriting' ? {...part,target:undefined} : part;
  const fingerprints = questionFingerprints(q.items ? {...q,items:q.items.map(writingAnswer)} :
    q.pair ? {...q,pair:q.pair.map(writingAnswer)} : writingAnswer(q));
  if (q.sectionId !== 'radical-pair') return fingerprints;
  // Choosing a radical's shape and recalling its name are distinct tasks.
  const isName = partsOf(q).every(part=>/^[ぁ-ゖー]+$/u.test(part.answer));
  return fingerprints.map(([key,text])=>[key+(isName ? '/radical-name' : '/radical-shape'),text]);
}

export function distinctPracticeQuestions(candidates,exclusions,limit=3) {
  const seen = exposureIndex(exclusions);
  const items = [];
  for (const q of candidates) {
    const signatures = reviewQuestionFingerprints(q);
    if (seen.has(q.id,signatures) || (q.sourceId && seen.has(q.sourceId,signatures))) continue;
    seen.add(q.id,signatures);
    if (q.sourceId) seen.add(q.sourceId,signatures);
    items.push(q);
    if (items.length === limit) break;
  }
  return items;
}

export function readingReviewPractice(bank, reviewPractice, char, exclusions, shuffle, expectedReadings) {
  const ids = new Set(exclusions.map(([id])=>id));
  const matching = source => kanjiPracticePool(source,char,'reading',ids)
    .filter(q=>!expectedReadings || expectedReadings.has(q.answer));
  const candidates = [...shuffle(matching(bank)),...matching({questions:reviewPractice})];
  const grouped = expectedReadings && expectedReadings.size > 1 ?
    [...expectedReadings].map(reading=>candidates.filter(q=>q.answer === reading)) : [candidates];
  const firstChoices = grouped.flatMap(items=>distinctPracticeQuestions(items,exclusions,1));
  return distinctPracticeQuestions([...firstChoices,...candidates],exclusions);
}

export function fixedKanjiReviewPractice(bank,char,skill,exclusions,expectedReadings,shuffle = items=>items,limit=3) {
  const expected = new Set(Array.isArray(expectedReadings) ? expectedReadings.map(normalizeReading) : []);
  const pool = shuffle(kanjiPracticePool(bank,char,skill,new Set())).filter(q=>
    skill !== 'writing' || !q.blankWithoutReading);
  if (skill !== 'reading' || !expected.size) return distinctPracticeQuestions(pool,exclusions,limit);
  const matching = [...expected].map(kana=>pool.filter(q=>
    [q.answer,...(q.acceptedReadings || [])].some(value=>normalizeReading(value) === kana)));
  const firstChoices = matching.flatMap(items=>distinctPracticeQuestions(items,exclusions,1));
  return distinctPracticeQuestions([...firstChoices,...matching.flat()],exclusions,limit);
}

export function matchesReadingReference(q, reference, curriculum, schoolGrade) {
  const [,char,answer,,id] = reference;
  return q?.id === id && q.sectionId === 'reading' && reading(q.type) && q.target === char &&
    q.answer === answer && !q.items && !q.pair && !q.cue && !q.radical && !q.examOnly &&
    !q.retired && !q.examLegacy && typeof q.before === 'string' && typeof q.after === 'string' &&
    han(q.before+char+q.after).every(c=>curriculum.glyphs[c]?.grade<=schoolGrade);
}

export function matchesWritingReference(q, reference, curriculum, schoolGrade) {
  const [,char,reading,path,id] = reference;
  const sourceGrade = Number(/^kanken(\d+)\//u.exec(path)?.[1]);
  const allocation = curriculum.glyphs[char]?.grade;
  const section = sourceGrade === 10 ? 'sec7-sentence-write' : 'sentence-writing';
  return sourceGrade === 11-allocation && allocation < schoolGrade &&
    q?.id === id && q.practiceOnly === true && q.sectionId === section &&
    q.type === 'handwriting' && q.boxes === 1 && q.answer === char && q.reading === reading &&
    !q.items && !q.pair && !q.cue && !q.radical && !q.givenKanji && !q.kanaTail && !q.examOnly &&
    !q.retired && !q.examLegacy && typeof q.before === 'string' && typeof q.after === 'string' &&
    han(q.before+char+q.after).every(c=>curriculum.glyphs[c]?.grade<=allocation);
}
