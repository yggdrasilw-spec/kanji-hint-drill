import { ink, reading, writing } from '../kanken-pre2/items.mjs';

export const sections = [
  {id:'reading',title:'音読み・訓読み',sectionNo:1,officialCount:30,pointsPerQuestion:1},
  {id:'sentence-writing',title:'書き取り',sectionNo:2,officialCount:20,pointsPerQuestion:2},
  {id:'word-choice',title:'語選択・書き取り',sectionNo:3,officialCount:5,pointsPerQuestion:2},
  {id:'four-kanji',title:'四字熟語の二字補充',sectionNo:4,officialCount:10,pointsPerQuestion:2},
  {id:'idiom-meaning',title:'四字熟語の意味・部分読み',sectionNo:4,officialCount:5,pointsPerQuestion:2},
  {id:'ateji',title:'熟字訓・当て字',sectionNo:5,officialCount:10,pointsPerQuestion:1},
  {id:'onkun',title:'熟語の音読み・一字の訓読み',sectionNo:6,officialCount:10,pointsPerQuestion:1},
  {id:'relations',title:'対義語・類義語',sectionNo:7,officialCount:10,pointsPerQuestion:2},
  {id:'proverbs',title:'故事・ことわざの書き取り',sectionNo:8,officialCount:10,pointsPerQuestion:2},
  {id:'article-write',title:'文章題・書き取り',sectionNo:9,officialCount:10,pointsPerQuestion:2},
  {id:'article-read',title:'文章題・読み',sectionNo:9,officialCount:10,pointsPerQuestion:1},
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
