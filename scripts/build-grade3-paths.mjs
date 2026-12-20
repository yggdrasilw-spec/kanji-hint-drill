import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';

const svgDirectory = process.argv[2];
if (!svgDirectory) throw Error('KanjiVGのkanjiディレクトリを指定してください。');

const curriculum = JSON.parse(readFileSync(new URL('../data/curriculum.json',import.meta.url)));
const characters = new Set();
for (const question of [...grade3Practice,...firstGrade3Paper.questions]) {
  for (const part of question.items || [question]) {
    if (part.type !== 'handwriting') continue;
    for (const char of part.answer) {
      if (!curriculum.glyphs[char]?.paths?.length) characters.add(char);
    }
  }
}
const paths = {};
for (const char of [...characters].sort()) {
  const filename = char.codePointAt(0).toString(16).padStart(5,'0') + '.svg';
  const svg = readFileSync(join(svgDirectory,filename),'utf8');
  const strokes = [...svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/gu)].map(match=>match[1]);
  if (!strokes.length) throw Error(char+'の筆順パスが見つかりません。');
  paths[char] = strokes;
}
const pathRows = Object.entries(paths).map(([char,strokes]) => '  '+JSON.stringify(char)+': '+JSON.stringify(strokes));
writeFileSync(new URL('../kanken3/data/kanjivg-paths.json',import.meta.url),'{\n'+pathRows.join(',\n')+'\n}\n');
console.log(characters.size+'字の筆順パスを保存');
