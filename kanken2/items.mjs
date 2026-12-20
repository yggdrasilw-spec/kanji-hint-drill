import {choice,ink,sortKana} from '../kanken-pre2/items.mjs';

export const question = (sectionId,key,fields) => ({
  id:'k2-'+sectionId+'-'+key,gradeId:'grade2',sectionId,...fields,
});

export function fourKanji(rows, group) {
  const choices = rows.map(([word,offset])=>word.slice(0,offset)+'□□'+word.slice(offset+2));
  const kanaBank = sortKana(rows.map(row=>row[2]));
  const explanation = (word,index,meaning)=>word+'（補う二字の読み '+rows[index][2]+'）。'+meaning;
  return [
    ...rows.map(([word,offset,kana,meaning],index)=>ink(word.slice(offset,offset+2),{
      before:word.slice(0,offset)+'□',after:word.slice(offset+2),
      blankWithoutReading:true,kanaBank,reading:kana,
      idiomWord:word,subtype:'completion',
      instruction:'問1　候補の読みを一度ずつ使い、空欄に漢字二字を書きましょう。',
      explanation:explanation(word,index,meaning),
    })),
    ...rows.flatMap(([word,offset,kana,meaning],index)=>{
      if (!meaning || index>=5) return [];
      return [choice(meaning,choices[index],choices,{
        idiomWord:word,subtype:'meaning',examGroup:group,
        instruction:'問2　意味に当てはまる四字熟語を選びましょう。問1と同じ候補です。',
        explanation:explanation(word,index,meaning),
      })];
    }),
  ];
}
