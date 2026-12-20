import {readFileSync} from 'node:fs';
import {practiceItems} from '../kanken2/practice.mjs';
import {paperSources} from '../kanken2/papers.mjs';
import {extras} from '../kanken2/practice-formats.mjs';

const raw = readFileSync(process.argv[2]);
const utf = raw.toString('utf8');
const html = utf.includes('\uFFFD') ? new TextDecoder('shift_jis').decode(raw) : utf;
const entries = [...html.matchAll(/<tr><td><font size="7">([^<]+)<\/font>.*?<\/td>\s*<td>(.*?)<\/td>/gsu)];
const decodeCodepoint = value=>value.replace(/&#x([0-9a-f]+);/giu,(_,hex)=>String.fromCodePoint(parseInt(hex,16)));
const index = new Map(entries.map(([,char,cell])=>[decodeCodepoint(char),cell.replace(/<[^>]+>/gu,' ').match(/[ぁ-ゖァ-ヺー]+/gu)||[]]));
if (index.size<2100) throw Error('文化庁の常用漢字表の音訓索引を指定してください。');
const indexEntries = index.size;
for (const [app,official] of Object.entries({'叱':'𠮟','頬':'頰','填':'塡','剥':'剝'})) {
  if (index.has(official)) index.set(app,index.get(official));
}
const isOn = value=>/^[ァ-ヺ]/u.test(value);
const spell = value=>value.replace(/[ぁ-ゖ]/gu,c=>String.fromCharCode(c.charCodeAt(0)+96))
  .normalize('NFD').replace(/[\u3099\u309a]/gu,'').replace(/ッ/gu,'ツ');
const issues = [];
const indexFor = word=>index.get(word) || [];
for (const q of practiceItems) {
  if (q.sectionId!=='reading' || !q.lessonWord) continue;
  if (q.focusKind==='word') continue;
  if (!index.get(q.targetChar)?.includes(q.focusReading)) issues.push([q.id,q.targetChar,q.focusReading,index.get(q.targetChar)]);
}
for (const source of [...paperSources,extras]) {
  for (const [char,word,on,kun,tail] of source.onkun) {
    const canonical = index.get(char) || [];
    if (!canonical.some(r=>isOn(r) && spell(on).includes(spell(r)))) issues.push([word,char,on,canonical]);
    if (!canonical.includes(kun+tail)) issues.push([word,char,kun+tail,canonical]);
  }
  for (const [char,stem,tail] of source.okurigana) {
    if (!(index.get(char) || []).some(reading=>!isOn(reading) && reading.startsWith(stem)) || !/^[ぁ-ゖ]+$/u.test(tail)) {
      issues.push([char,stem+tail,index.get(char)]);
    }
  }
  for (const [word,wrong,right] of source.correction) {
    if (!(index.get(wrong) || []).some(r=>isOn(r) && (index.get(right) || []).includes(r))) {
      issues.push([word,wrong,right,index.get(wrong),index.get(right)]);
    }
  }
}
for (const [index,source] of paperSources.entries()) {
  const cues = [...source.reading,...source.writing,...source.homophones.flat()];
  for (const [word,kana] of cues.filter(([word])=>[...word].length===1)) {
    const readings = indexFor(word);
    if (!readings.some(r=>isOn(r) ? spell(r)===spell(kana) : r.startsWith(kana))) {
      issues.push(['paper-'+(index+1),word,kana,readings]);
    }
  }
}
console.log(JSON.stringify({indexEntries,issues},null,2));
process.exitCode = issues.length ? 1 : 0;
