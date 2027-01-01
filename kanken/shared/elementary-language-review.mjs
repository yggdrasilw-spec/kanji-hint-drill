import {normalizeReading} from '../../reading.mjs';
import {assessmentMark} from './kanken-assessment.mjs';
import {kanjiReviewVersion} from './kanji-review.mjs';
import {questionFingerprints,exposureIndex} from './kanken-unseen.mjs';
import {wordReadingFor} from './grade7-word-reading.mjs?v=elementary-word-review-2';

const readingSections=new Set(['reading','reading-pair','sec1-reading']);
const kanaSections=new Set(['kana-fill','sec5-fill']);
const writingSections=new Set(['sentence-writing','sec7-sentence-write','okurigana']);
const parts=q=>q.items||q.pair||[q];
const plainWord=word=>word.normalize('NFKC').replace(/\s/gu,'');
const normalize=value=>normalizeReading(value ?? '');
const oneKana=/^[ぁ-ゖ]$/u;
const kanaText=/^[ぁ-ゖー]+$/u;
const placeNames=new Set('北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' '));

function readingTarget(q,p,index) {
  if (!readingSections.has(q.sectionId) || !['reading-choice','reading'].includes(p.type||q.type) ||
      p.cue || q.radical || p.givenKanji) return null;
  const term=wordReadingFor(q,index);
  const word=plainWord(term?.word || p.target || '');
  if (!word || (!term && ([...word].length<2 || !/\p{Unified_Ideograph}/u.test(word)))) return null;
  const reading=normalize(term ? term.reading : p.answer);
  if (!kanaText.test(reading)) return null;
  const aliases=[...new Set([reading,...(term ? [] : (p.acceptedReadings||[]).map(normalize).filter(kana=>kanaText.test(kana)))])];
  const kind=placeNames.has(word) ? 'place' : 'word';
  return {family:'reading',kind,key:'reading/'+word+'/'+reading,word,reading,aliases,note:term?.note};
}

const longKana={
  う:'おこごそぞとどのほぼぽもよろをょおうくぐすずつづぬふぶぷむゆるゅ',
  お:'おこごそぞとどのほぼぽもよろをょ',
  い:'えけげせぜてでねへべぺめれいきぎしじちぢにひびぴみり',
  え:'えけげせぜてでねへべぺめれ',
  あ:'あかがさざただなはばぱまやらわゃ',
};

function kanaSkill(reading,offset) {
  const char=reading[offset];
  if ('ゃゅょ'.includes(char)) return 'small-y';
  if (char==='っ') return 'small-tsu';
  if (char==='ん') return 'n';
  if (char.normalize('NFD').includes('\u309a')) return 'handaku';
  if (char.normalize('NFD').includes('\u3099')) return 'daku';
  const previous=reading[offset-1];
  if (previous && (char==='ー' || longKana[char]?.includes(previous))) return 'long';
  return 'kana';
}

export const kanaSkillLabels={
  'small-y':'小さい「ゃ・ゅ・ょ」',
  'small-tsu':'小さい「っ」',
  n:'「ん」',
  handaku:'半だく点のある かな',
  daku:'だく点のある かな',
  long:'音がのびる ところ',
  kana:'ことばの中の かな',
};

function kanaTarget(q,p,index) {
  if (!kanaSections.has(q.sectionId) || !q.word || !oneKana.test(normalize(p.answer))) return null;
  let left,right;
  if (q.contextKind==='kana' && Array.isArray(q.context)) {
    const at=q.context.findIndex(x=>typeof x!=='string' && x.slot===index);
    if (at<0) return null;
    const fill=x=>typeof x==='string' ? x : parts(q)[x.slot]?.answer || '□';
    left=q.context.slice(0,at).map(fill).join('');
    right=q.context.slice(at+1).map(fill).join('');
  } else if (!q.items && typeof p.readingBefore==='string') {
    left=p.readingBefore;
    right=p.readingAfter ?? '';
  } else return null;
  left=normalize(left);
  right=normalize(right);
  const letter=normalize(p.answer);
  const reading=left+letter+right;
  if (!kanaText.test(reading)) return null;
  const word=plainWord(q.reviewKanaWord||q.word);
  const kind=kanaSkill(reading,left.length);
  return {family:'kana',kind,key:'kana/'+word+'/'+reading+'/'+left.length,word,reading,left,right,letter,
    context:q.reviewSentence||''};
}

function writingTarget(q,p) {
  if (!writingSections.has(q.sectionId) || (p.type||q.type)!=='handwriting' ||
      q.radical || !p.answer || [...p.answer].length!==p.boxes) return null;
  const reading=normalize(p.reading);
  if (!kanaText.test(reading)) return null;
  if (q.sectionId==='okurigana') {
    const tail=normalize(p.kanaTail);
    if (!kanaText.test(tail) || !reading.endsWith(tail) || tail.length>=reading.length) return null;
    const word=p.answer+tail;
    const kind=p.givenKanji ? 'shown' : 'recall';
    return {family:'okurigana',kind,key:'okurigana/'+word+'/'+reading+'/'+kind,word,reading,
      kanji:p.answer,tail,stem:reading.slice(0,-tail.length),givenKanji:p.givenKanji,boxes:p.boxes,
      requireWholeAnswer:p.requireWholeAnswer,requireHiragana:p.requireHiragana,
      acceptedKanaTails:p.acceptedKanaTails};
  }
  if (p.kanaTail || p.givenKanji || p.boxes<2 || !/^\p{Unified_Ideograph}+$/u.test(p.answer)) return null;
  const word=p.answer;
  return {family:'writing',kind:String(p.boxes),key:'writing/'+word+'/'+reading,word,reading,boxes:p.boxes};
}

export function elementaryLanguageTarget(q,index=0) {
  const p=parts(q)[index];
  return p ? readingTarget(q,p,index)||kanaTarget(q,p,index)||writingTarget(q,p) : null;
}

export function elementaryLanguageErrors(result,byId) {
  if (!result?.mock || result.kanjiReviewVersion!==kanjiReviewVersion) return [];
  const entries=new Map();
  for (const [rowIndex,row] of result.rows.entries()) {
    const q=byId.get(row.id);
    if (!q || q.sectionId!==row.sectionId || q.retired || q.examLegacy ||
        (q.revised && !result.reviewedBank) || q.reviewRevision>(result.reviewRevision||0)) continue;
    for (const [index,mark] of (row.marks||[]).entries()) {
      if (mark.status==='blank' || assessmentMark(row,mark)!=='wrong') continue;
      const target=elementaryLanguageTarget(q,index);
      if (!target) continue;
      const entry=entries.get(target.key)||{target,refs:[]};
      entry.refs.push({q,index,rowIndex,group:parts(q).length>1});
      entries.set(target.key,entry);
    }
  }
  return [...entries.values()];
}

export function elementaryLanguageCandidates(practice,mocks) {
  const exam=exposureIndex();
  const kanaKeys=new Set();
  for (const q of mocks) {
    if (!readingSections.has(q.sectionId) && !kanaSections.has(q.sectionId) && !writingSections.has(q.sectionId)) continue;
    exam.add(q.id,questionFingerprints(q));
    if (kanaSections.has(q.sectionId)) {
      parts(q).forEach((_,index)=>{
        const target=elementaryLanguageTarget(q,index);
        if (target) kanaKeys.add(target.key);
      });
    }
  }
  return practice.flatMap(q=>{
    if (!q.practiceOnly || q.items || q.pair || q.examOnly || q.examLegacy || q.retired || q.cue) return [];
    const target=elementaryLanguageTarget(q);
    if (!target || (target.family!=='kana' && !(q.before || q.after))) return [];
    const signatures=questionFingerprints(q);
    // An authored sentence can reuse a blank position because it adds a new cue.
    // A bare kana blank with the same word and position is still the mock prompt.
    if (exam.has(q.id,signatures) || (q.sourceId && exam.has(q.sourceId,signatures)) ||
        (target.family==='kana' && !target.context && kanaKeys.has(target.key))) return [];
    return [{q,target}];
  });
}

export function elementaryLanguagePractice(candidates,target,mode,limit=3) {
  const seen=exposureIndex();
  const words=new Set();
  const results=[];
  for (const {q,target:next} of candidates) {
    if (next.family!==target.family || next.kind!==target.kind) continue;
    if (mode==='same' ? next.key!==target.key :
        next.word===target.word || words.has(next.word)) continue;
    const signatures=questionFingerprints(q);
    if (seen.has(q.id,signatures)) continue;
    seen.add(q.id,signatures);
    words.add(next.word);
    results.push(q);
    if (results.length===limit) break;
  }
  return results;
}
