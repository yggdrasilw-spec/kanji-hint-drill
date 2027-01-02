import {readFileSync} from 'node:fs';
import {authored} from '../kanken1/specialist-source.mjs';
import {scopeEvidence,lexicalEvidence,dictionaryEvidence,holdWords} from '../kanken1/specialist-evidence.mjs';
import {specialistPractice} from '../kanken1/specialist-practice.mjs';
import {studiedCharacters} from '../kanken-pre1/studied-characters.mjs';

const decoder=new TextDecoder('euc-jp',{fatal:true});
const jis=new Map();
for(let ku=16;ku<=84;ku++) for(let ten=1;ten<=94;ten++) {
  try { jis.set(decoder.decode(Uint8Array.of(160+ku,160+ten)),[ku,ten]); }
  catch(error) { if (!(error instanceof TypeError)) throw error; }
}
const location=char=>{
  const code=jis.get(char);
  if (!code) return '';
  const [ku,ten]=code;
  return '1-'+ku+'-'+String(ten).padStart(2,'0');
};

const data=readFileSync(new URL('../kanken1/coverage.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/u).slice(1)
  .map(line=>line.split('\t'));
const covered=data.filter(([, , , ,ids])=>ids.split('・').some(id=>!id.startsWith('k1-practice-specialist-')));
const earlierWords=new Set(covered.map(([,word])=>word));
const directOld=new Set([...earlierWords].filter(word=>[...word].length===1));
const exposed=new Set([...studiedCharacters]);
const aliases={
  臍:'既存ほぞは慣用句の読み（k1-full2-p01）。今回の人体語はへそ。',
  悖:'悖徳と意味が近いが一字訓の練習。用例の重複を避ける。',
  悖徳:'背徳と語義が近い。今回は悖の字を指定した書き取り。',
  含嗽:'うがいの意味。咳嗽とは同じ嗽でも別の語義・読み。',
  咳嗽:'せきの意味。含嗽とは異なる。',
  眩暈:'目眩も見られる。和語めまいの読みを指定。',
  遺趾:'遺址も見られる。今回は足へんの字を指定。',
  炬燵:'火燵とも書く。ここでは火へんに巨の第一字を指定。',
  鰰:'鱩も見られる。ここでは魚へんに神の字を指定。',
};
const records=authored.map(row=>{
  const {id,word,kana,anchor,sense}=row;
  const recorded=dictionaryEvidence[id];
  const verified=[...anchor].every(char=>scopeEvidence[char]?.grade==='1級' && scopeEvidence[char].url);
  const codes=[...anchor].map(char=>char+':'+location(char)).filter(code=>!code.endsWith(':'));
  if (codes.sort().join('/')!==[...recorded.jis].sort().join('/')) throw Error('JIS位置の照合差: '+word);
  const hold=Object.hasOwn(holdWords,word);
  if (!hold && (!verified || codes.length!==[...anchor].length)) throw Error('級・JIS根拠不足: '+word);
  const compare=data.filter(([,entry,reading])=>entry===word && reading===kana);
  const lower=[...new Set(compare.filter(fields=>fields[7]!=='—').map(fields=>fields[6]+'・'+fields[7]))];
  const olderReadings=[...new Set(covered.filter(([,entry,reading])=>entry===word && reading!==kana).map(([, ,reading])=>reading))];
  const priorCharacter=[...anchor].filter(char=>exposed.has(char));
  const progress=hold ? '保留' : [...anchor].every(char=>!directOld.has(char) && !exposed.has(char)) ? 'A・1級表示を確認した新規用例' : 'B・既出構成字に別読み・語義';
  return [
    progress,word,kana,anchor,sense,codes.join('／'),[...anchor].map(char=>scopeEvidence[char].url).join('／'),
    lexicalEvidence[word] || [...anchor].map(char=>scopeEvidence[char].url).join('／'),
    recorded.jmdict || '',lower.join('／'),priorCharacter.join(''),
    [olderReadings.length ? '既出読み '+olderReadings.join('・') : '',aliases[word] || '',hold ? holdWords[word] : ''].filter(Boolean).join(' '),
  ];
});

const reuse={
  鐙:['あぶみ','準1級・kp1-cross-article-read-04'],
  甑:['こしき','準1級・kp1-longform-reading-29'],
  肋:['ろっこつ','準1級・kp1-coverage8-sentence-writing-01（肋骨）'],
  垢:['あか','準1級・kp1-register-sentence-writing-02'],
};
for(const [char,e] of Object.entries(scopeEvidence)) if(e.hold) {
  records.push([e.grade==='準1級' ? 'C・下位級再利用候補' : '保留',char,reuse[char]?.[0] || '',char,'',location(char),e.url,'','',reuse[char]?.[1] || '','',e.hold]);
}
const sectionCounts=new Map();
for(const level of [1,2]) {
  const glyphs=[...jis].filter(([, [ku]])=>(ku<48 ? 1 : 2)===level);
  sectionCounts.set(level,{size:glyphs.length,earlierExposure:glyphs.filter(([char])=>exposed.has(char)).length});
}
if(process.argv.includes('--tsv')) {
  console.log('優先・判定\t対象語\t読み\t根拠字\t語義\tJIS座標\t級の参照\t読み・語義の参照\tJMdict ID\t既存の下位同語同読の参照\t準1級の既出構成字\t重複または保留の記録');
  for(const r of records.sort((a,b)=>a[0]<b[0] ? -1 : a[0]>b[0] ? 1 : 0)) console.log(r.map(value=>value || '—').join('\t'));
} else {
  console.log('JIS目安',Object.fromEntries(sectionCounts));
  const admitted=authored.filter(row=>!Object.hasOwn(holdWords,row.word));
  console.log('採用',admitted.length,'採点欄',specialistPractice.length,
    '採用の1級根拠字',new Set(admitted.flatMap(row=>[...row.anchor])).size,
    '一字読み書き',admitted.filter(row=>[...row.word].length===1).length,
    'JMdict一致',admitted.filter(row=>dictionaryEvidence[row.id].jmdict).length);
  console.log('判定別',Object.fromEntries(Object.entries(Object.groupBy(records,row=>row[0])).map(([k,v])=>[k,v.length])));
}
