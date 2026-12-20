import {correction,fourKanji,okurigana,onkun,question,reading,relations,structure,writing} from './items.mjs';
import {paper1} from './paper-1.mjs';
import {paper2} from './paper-2.mjs';
import {paper3} from './paper-3.mjs';

export function buildPaper(number,source) {
  const note = ([word]) => source.notes?.[word] ? {explanation:source.notes[word]} : undefined;
  const rows = [
    ['reading',source.reading.map(row=>reading(row,note(row)))],
    ['onkun',source.onkun.map(onkun)],
    ['structure',source.structure.map(row=>({...structure(row),examGroup:'m'+number+'-structure'}))],
    ['four-kanji',fourKanji(source.idioms)],
    ['relations',relations(source.relations)],
    ['homophone',source.homophones.map(rows=>({items:rows.map(row=>writing(row))}))],
    ['correction',source.correction.map(correction)],
    ['okurigana',source.okurigana.map(okurigana)],
    ['sentence-writing',source.writing.map(row=>writing(row,note(row)))],
  ];
  return {
    id:'kp2-paper-'+number,label:'第'+number+'回・本番形式',
    questions:rows.flatMap(([section,items])=>items.map((fields,index)=>
      question(section,'m'+number+'-'+String(index+1).padStart(2,'0'),{...fields,examOnly:true}))),
  };
}

export const papers = [buildPaper(1,paper1),buildPaper(2,paper2),buildPaper(3,paper3)];
