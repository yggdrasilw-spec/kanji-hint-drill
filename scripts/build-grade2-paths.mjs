import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {practiceItems} from '../kanken2/practice.mjs';
import {papers} from '../kanken2/papers.mjs';

const svgDirectory = process.argv[2];
if (!svgDirectory) throw Error('KanjiVGのkanjiディレクトリを指定してください。');

const curriculum = JSON.parse(readFileSync(new URL('../data/curriculum.json',import.meta.url)));
const sharedPaths = JSON.parse(readFileSync(new URL('../kanken-pre2/data/paths.json',import.meta.url)));
const chars = new Set();
for (const q of [...practiceItems,...papers.flatMap(paper=>paper.questions)]) {
  for (const part of q.items || [q]) {
    if (part.type !== 'handwriting') continue;
    for (const char of part.answer) if (!curriculum.glyphs[char]?.paths?.length && !sharedPaths[char]?.length) chars.add(char);
  }
}
const rows = [...chars].sort().map(char=>{
  const file = char.codePointAt(0).toString(16).padStart(5,'0')+'.svg';
  const svg = readFileSync(join(svgDirectory,file),'utf8');
  const strokes = [...svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/gu)].map(match=>match[1]);
  if (!strokes.length) throw Error(char+'の筆順パスが見つかりません。');
  return '  '+JSON.stringify(char)+': '+JSON.stringify(strokes);
});
writeFileSync(new URL('../kanken2/data/paths.json',import.meta.url),'{\n'+rows.join(',\n')+'\n}\n');
console.log(chars.size+'字の筆順パスを保存');
