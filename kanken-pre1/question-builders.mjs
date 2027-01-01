import {reading, writing, ink, relations, katakana} from '../kanken-pre2/items.mjs';

export const rows = source => source.trim().split('\n').map(line => line.split('|'));
export const comment = (answer,note) => ({explanation:note ? answer+'。'+note : answer});
export const readRow = ([word,kana,text,note,aliases]) =>
  reading([word,kana,text,aliases?.split('、')],comment(word+'（'+kana+'）',
    [aliases && 'この文で成り立つ別の読みは「'+aliases+'」',note].filter(Boolean).join('。')));
export const writeRow = ([word,kana,text,note,aliases]) =>
  writing([word,kana,text],comment(word+'（'+kana+'）',
    [aliases && 'この出題の別の解答例は「'+aliases+'」。検定の許容字体を示すものではありません。',note].filter(Boolean).join(' ')));

export function poolsFor(paper) {
  const commonRows = rows(paper.common);
  const commonBank = [...new Set([...commonRows.map(row=>row[1]),'こう','さい'])].sort();
  const fillRows = rows(paper.idiomFill);
  const fillBank = fillRows.map(row=>row[2]).sort();
  const meanings = rows(paper.idiomMeaning);
  const meaningBank = meanings.map(([word,part])=>word.replace(part,'〈'+part+'〉'));
  const targetsFor = (source,kind) => source.flatMap(({label,text,write,read}) => {
    const hiding = new Map(write.map(([word,kana])=>[word,katakana(kana)]));
    const marked = [...text.matchAll(/〔([^〕]+)〕/gu)].map(match=>match[1]);
    const targets = [...write,...read].map(([word])=>word);
    if (new Set(marked).size !== marked.length || new Set(targets).size !== targets.length ||
        !targets.every(word=>marked.includes(word))) {
      throw Error('文章題の出題箇所と解答欄が一致しません。 '+label);
    }
    return (kind==='write' ? write : read).map(([word,kana,aliases]) => {
      const excerpt = label+'\n'+text.replace(/〔([^〕]+)〕/gu,(_,term)=>
        term===word ? '□' : hiding.get(term) || term);
      return (kind==='write' ? writeRow : readRow)([word,kana,excerpt,undefined,aliases]);
    });
  });

  return [
    ['reading',rows(paper.reading).map(readRow)],
    ['outside',rows(paper.hyogai).map(readRow)],
    ['onkun',rows(paper.onkun).map(([word,on,char,kun,context])=>{
      const [before,after]=context.split('□');
      return {targetChar:char,items:[readRow([word,on,'音　□']),readRow([char,kun,'訓　'+before+'□'+after])]};
    })],
    ['common',commonRows.map(([char,kana,first,second])=>ink(char,{
      before:first+'\n'+second+'\n解答欄　',after:'',blankWithoutReading:true,kanaBank:commonBank,
      ...comment(char+'（'+kana+'）',first.replace('□',char)+' ／ '+second.replace('□',char)),
    }))],
    ['sentence-writing',rows(paper.writing).map(writeRow)],
    ['correction',rows(paper.corrections).map(([text,wrong,right,note])=>ink(wrong+right,{
      word:text,boxLabels:['誤字','正字'],...comment(wrong+' → '+right,note),
    }))],
    ['four-kanji',[
      ...fillRows.map(([word,offset,kana,note])=>{
        const start=Number(offset);
        return ink(word.slice(start,start+2),{
          before:word.slice(0,start)+'□',after:word.slice(start+2),blankWithoutReading:true,kanaBank:fillBank,
          idiomWord:word,subtype:'completion',instruction:'問1　読みの候補から選び、熟語を完成させる二字を書きましょう。',
          ...comment(word,note),
        });
      }),
      ...meanings.filter(row=>row[3]).map(([word,part,kana,meaning])=>({
        type:'reading-choice',word:meaning,kanaBank:meaningBank,requireHiragana:true,answer:kana,
        idiomWord:word,subtype:'meaning',instruction:'問2　意味に合う熟語を選び、〈 〉の部分の読みだけを書きましょう。',
        ...comment(word+'（'+part+'＝'+kana+'）',meaning),
      })),
    ]],
    ['relations',relations(rows(paper.relations))],
    ['proverbs',rows(paper.proverbs).map(writeRow)],
    ['article-write',targetsFor(paper.passages,'write')],
    ['article-read',targetsFor(paper.passages,'read')],
  ];
}

export function buildQuestions(pools,series,setFor=()=>1) {
  return pools.flatMap(([sectionId,list])=>list.map((fields,index)=>({
    ...fields,id:'kp1-'+series+'-'+sectionId+'-'+String(index+1).padStart(2,'0'),sectionId,gradeId:'pre1',set:setFor(sectionId),
  })));
}
