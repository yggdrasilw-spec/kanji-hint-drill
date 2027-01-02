import { ink, reading, writing } from '../kanken-pre2/items.mjs';

export const sections = [
  {id:'reading',title:'音読み・訓読み',pointsPerQuestion:1},
  {id:'sentence-writing',title:'書き取り',pointsPerQuestion:2},
  {id:'ateji',title:'熟字訓・当て字',pointsPerQuestion:1},
  {id:'four-kanji',title:'四字熟語の二字補充',pointsPerQuestion:2},
  {id:'proverbs',title:'故事・ことわざの書き取り',pointsPerQuestion:2},
].map(section=>({...section,parts:1}));

export function build(prefix, sectionId, table) {
  return table.trim().split('\n').map(row=>{
    const [key,word,kana,context,note]=row.split('|');
    const explanation = word+'（'+kana+'）。'+note;
    const read=sectionId==='reading' || sectionId==='ateji';
    const question = sectionId==='four-kanji'
      ? ink(word.slice(2),{
          before:word.slice(0,2)+'□',after:'　意味の手がかり　'+context,
          blankWithoutReading:true,idiomWord:word,subtype:'completion',
          instruction:'意味を手がかりに、後半の二字を書きましょう。',
        })
      : read ? reading([word,kana,context],{
          instruction:'下線部の読みを、ひらがなで答えましょう。',
        })
      : writing([word,kana,context],{
          instruction:'カタカナの部分を漢字で書きましょう。',
        });
    return {id:'k1-'+prefix+'-'+key,gradeId:'1',sectionId,set:1,explanation,...question};
  });
}
