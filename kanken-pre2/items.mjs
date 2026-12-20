import {idiomNotes} from './idiom-notes.mjs';

export const katakana = text => text.replace(/[ぁ-ゖ]/gu,char=>String.fromCharCode(char.charCodeAt(0)+96));
const context = sentence => {
  const [before,after,extra] = sentence.split('□');
  if (after === undefined || extra !== undefined) throw Error('空欄が一つ必要です。 '+sentence);
  return {before,after};
};

export const question = (sectionId,key,fields) => ({
  id:'kp2-'+sectionId+'-'+key,gradeId:'pre2',sectionId,...fields,
});
export const reading = ([target,answer,sentence,acceptedReadings],fields = {}) => ({
  type:'reading-choice',target,answer,acceptedReadings,requireHiragana:true,...context(sentence),...fields,
});
export const ink = (answer,fields) => ({type:'handwriting',answer,boxes:[...answer].length,...fields});
export const choice = (word,answer,choices,fields) => ({type:'choice-generic',word,answer,choices,...fields});
export const writing = ([answer,kana,sentence],fields) =>
  ink(answer,{reading:kana,target:katakana(kana),...context(sentence),...fields});
export const radical = ([word,answer,...wrong]) =>
  choice(word,answer,[answer,...wrong],{targetChar:word});
export const onkun = ([targetChar,on,kana,kun,tail]) => ({
  targetChar,groupLabel:'対象の漢字　'+targetChar,
  items:[reading([on,kana,'□']),reading([targetChar,kun,'□'+tail])],
});
export const structureLabels = [
  '意味の近い字を重ねる','対になる意味の字を重ねる',
  '上の字が下の字を説明する','下の字が上の字の目的語・補語になる','上の字が下の字を打ち消す',
];
export const structure = ([word,index,explanation]) => choice(word,structureLabels[index],structureLabels,{explanation});
export const sortKana = values => [...values].sort((a,b)=>a.localeCompare(b,'ja'));
export function fourKanji(rows) {
  const blanks = rows.map(([word,index])=>word.slice(0,index)+'□'+word.slice(index+1));
  const kanaBank = sortKana(rows.map(row=>row[2]));
  const explain = (word,meaning) => word+'。'+(meaning || idiomNotes[word]);
  return [
    ...rows.map(([idiomWord,index,kana,meaning],i)=>ink(idiomWord[index],{
      ...context(blanks[i]),blankWithoutReading:true,kanaBank,reading:kana,idiomWord,subtype:'completion',
      instruction:'問1　候補の読みを一度ずつ使い、空欄に漢字を一字書きましょう。',
      explanation:explain(idiomWord,meaning),
    })),
    ...rows.flatMap(([idiomWord,index,kana,meaning],i)=>meaning ? [choice(meaning,blanks[i],blanks,{
      idiomWord,subtype:'meaning',examGroup:'idiom-'+rows[0][0],
      instruction:'問2　意味に当てはまる四字熟語を一つ選びましょう。問1と同じ空欄付きの候補です。',
      explanation:explain(idiomWord,meaning),
    })] : []),
  ];
}
export function relations(rows) {
  const sharedKanaBank = sortKana(rows.map(row=>row[2]));
  return rows.map(([word,answer,kana,sampleGroup])=>ink(answer,{
    word,reading:kana,sharedKanaBank,sampleGroup,
    before:word+' ― ',after:'',blankWithoutReading:true,
    instruction:sampleGroup+'を漢字二字で書きましょう。候補の読みは一度ずつ使います。',
  }));
}
export const correction = ([word,wrong,correct,reason]) =>
  ink(wrong+correct,{word,boxLabels:['誤字','正字'],explanation:reason || '「'+wrong+'」を「'+correct+'」に訂正。'});
export const okurigana = ([answer,stem,kanaTail,sentence,...acceptedKanaTails]) =>
  writing([answer,stem+kanaTail,sentence],{kanaTail,acceptedKanaTails,requireHiragana:true,requireWholeAnswer:true});
