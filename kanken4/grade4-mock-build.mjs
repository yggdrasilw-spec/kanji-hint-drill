const kana = text => text.replace(/[ぁ-ゖ]/gu,c => String.fromCharCode(c.charCodeAt(0)+96));
const choice = (answer,choices,fields) => ({type:'choice-generic',answer,choices,...fields});
const ink = (answer,fields) => ({type:'handwriting',answer,boxes:[...answer].length,...fields});
export const structureOptions = [
  '意味の近い字を組み合わせる','反対または対になる字を組み合わせる',
  '上の字が下の字を詳しく説明する','下の字が上の字の動作の対象になる',
  '上の字が下の字を打ち消す',
];
export const rows = source => source.trim().split('\n').map(line=>line.split('|'));
export function buildPaper(number,data) {
  const base = (sectionId,index,q) => ({
    id:'k4-m'+number+'-'+sectionId+'-'+String(index+1).padStart(2,'0'),gradeId:'4',sectionId,examOnly:true,...q,
  });
  const groups = new Map();
  for (const [clue,candidates,answer,before,after] of data.homophones) {
    if (!groups.has(clue)) groups.set(clue,{choices:[...candidates],items:[]});
    const group=groups.get(clue);
    if (group.choices.join('')!==candidates) throw Error('候補が一致しません '+clue);
    group.items.push(choice(answer,group.choices,{target:kana(clue),reading:clue,before,after}));
  }
  const readings = data.relations.map(row=>row[3]).sort((a,b)=>a.localeCompare(b,'ja'));
  return {
    id:'k4-paper-'+number,label:'第'+number+'回',
    questions:[
      ...data.reading.map(([target,answer,before,after,alternate],i)=>
        base('reading',i,{type:'reading-choice',target,answer,before,after,acceptedReadings:alternate?.split('、')})),
      ...[...groups.values()].map(({items},i)=>base('homophone',i,{sameChoices:true,items})),
      ...data.identification.map(([answer,...words],i)=>base('kanji-identification',i,
        choice(answer,[...data.identificationOptions],{examGroup:'k4-m'+number+'-identification',word:words.join('・'),words}))),
      ...data.structures.map(([word,index],i)=>base('structure',i,
        choice(structureOptions[index],structureOptions,{examGroup:'k4-m'+number+'-structure',word}))),
      ...data.radicals.map(([word,answer,options],i)=>base('radical-pair',i,
        choice(answer,[...options],{word,targetChar:word}))),
      ...data.relations.map(([word,answer,shown,reading,sampleGroup,position],i)=>base('relations',i,
        ink(answer,{word,sampleGroup,reading,before:word+' ― '+(position==='後' ? shown : ''),after:position==='後' ? '' : shown,
          sharedKanaBank:readings}))),
      ...data.okurigana.map(([answer,reading,kanaTail,before,after,alternate],i)=>base('okurigana',i,
        ink(answer,{reading,kanaTail,before,after,acceptedKanaTails:alternate?.split('、')}))),
      ...data.idioms.map(([idiomWord,position,reading,before,after,meaning],i)=>{
        const slot=Number(position);
        return base('four-kanji',i,ink(idiomWord[slot],{reading,before:before+idiomWord.slice(0,slot),
          after:idiomWord.slice(slot+1)+after,idiomWord,slotIndices:[slot],explanation:idiomWord+'。'+meaning}));
      }),
      ...data.correction.map(([word,wrong,correct],i)=>base('correction',i,
        ink(wrong+correct,{word,boxLabels:['誤っている漢字','正しい漢字'],explanation:'「'+wrong+'」を「'+correct+'」に直します。'}))),
      ...data.writing.map(([answer,reading,before,after],i)=>base('sentence-writing',i,ink(answer,{reading,before,after}))),
    ],
  };
}
