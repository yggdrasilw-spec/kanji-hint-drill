import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {grade3PracticeCoverage} from '../kanken3/practice-coverage.mjs';

const svgDirectory = process.argv[2];
if (!svgDirectory) throw Error('KanjiVGのkanjiディレクトリを指定してください。');

const read = path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const curriculum = read('data/curriculum.json').glyphs;
const earlierPaths = {...read('kanken3/data/kanjivg-paths.json'),...read('kanken3/data/kanjivg-practice-expansion-paths.json')};
const characters = new Set(grade3PracticeCoverage.filter(q=>q.type==='handwriting')
  .flatMap(q=>[...q.answer]).filter(char=>!curriculum[char]?.paths?.length && !earlierPaths[char]?.length));

const pathRows = [...characters].sort().map(char=>{
  const filename = char.codePointAt(0).toString(16).padStart(5,'0')+'.svg';
  const svg = readFileSync(join(svgDirectory,filename),'utf8');
  const strokes = [...svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/gu)].map(match=>match[1]);
  if (!strokes.length) throw Error(char+'の筆順パスが見つかりません。');
  return '  '+JSON.stringify(char)+': '+JSON.stringify(strokes);
});
writeFileSync(new URL('../kanken3/data/kanjivg-practice-coverage-paths.json',import.meta.url),'{\n'+pathRows.join(',\n')+'\n}\n');
console.log(characters.size+'字の筆順パスを保存');
