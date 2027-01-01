import {correction,okurigana,onkun,reading,relations,structure,writing} from '../kanken-pre2/items.mjs';
import {fourKanji,question} from './items.mjs';
import {paper1} from './paper-1.mjs';
import {paper2} from './paper-2.mjs';
import {paper3} from './paper-3.mjs?v=fixed-spelling-2';

export const grade2Previous = [];

export function buildPaper(number,source) {
  const key='m'+number;
  const rows = [
    ['reading',source.reading.map(row=>reading(row))],
    ['onkun',source.onkun.map(row=>{
      const pair = onkun(row);
      if (row[5]) pair.items[0].acceptedReadings = row[5];
      return pair;
    })],
    ['structure',source.structure.map(row=>({...structure(row),examGroup:key+'-structure'}))],
    ['four-kanji',fourKanji(source.idioms,key+'-idiom')],
    ['relations',relations(source.relations)],
    ['homophone',source.homophones.map(rows=>({items:rows.map(row=>writing(row))}))],
    ['correction',source.correction.map(correction)],
    ['okurigana',source.okurigana.map(okurigana)],
    ['sentence-writing',source.writing.map(row=>writing(row))],
  ];
  return {
    id:'k2-paper-'+number,label:'第'+number+'回・本番形式',
    questions:rows.flatMap(([section,items])=>items.map((fields,index)=>
      question(section,key+'-'+String(index+1).padStart(2,'0'),{...fields,examOnly:true}))),
  };
}
export const paperSources = [paper1,paper2,paper3];
export const papers = paperSources.map((source,index)=>{
  const paper = buildPaper(index+1,source);
  return {...paper,questions:paper.questions.map(q=>{
    if (q.id !== 'k2-okurigana-m3-02') return q;
    const revisedId = q.id+'-r2';
    grade2Previous.push({...q,reading:'たずさえる',kanaTail:'える',target:'タズサエル',
      examLegacy:true,supersededBy:revisedId,
      archiveNote:'訂正前の記録です。受験時の問題と採点を表示しています。訂正版では「記者は録音機を携えて取材に向かった。」と、送り仮名を「えて」にします。'});
    return {...q,id:revisedId};
  })};
});
