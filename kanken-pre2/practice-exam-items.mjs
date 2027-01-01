import {correction,okurigana,reading,writing} from './items.mjs';

export function examPracticeSets(data,practice,sets,prefix = 'r3-exam') {
  const sound = data.sound.map(([char,word,kana,kun,tail,wordContext,kunContext])=>({
    targetChar:char,groupLabel:'対象の漢字　'+char,
    items:[reading([word,kana,wordContext]),reading([char,kun,kunContext.replace('□','□'+tail)])],
  }));
  const homophones = data.homophones.map(rows=>({items:rows.map(row=>writing(row))}));
  const corrections = data.corrections.map(([sentence,wrong,right,word,kana,sound,meaning])=>({
    ...correction([sentence,wrong,right,'「'+wrong+'」を「'+right+'」に訂正。　'+word+'（'+kana+'）。'+meaning]),
    correctionWord:word,correctionReading:kana,correctionSound:sound,
  }));
  return [
    ['onkun',sound],['homophone',homophones],['correction',corrections],
    ['okurigana',data.suffix.map(okurigana)],
  ].flatMap(([section,rows])=>rows.map((row,index)=>
    practice(section,prefix+'-'+(index+1),sets[section],{...row,practiceInOrder:true})));
}
