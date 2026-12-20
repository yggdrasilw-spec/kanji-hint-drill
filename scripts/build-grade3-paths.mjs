import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';
import {grade3PracticeExpansion} from '../kanken3/practice-expansion.mjs';
import {secondGrade3Paper} from '../kanken3/paper2.mjs';
import {thirdGrade3Paper} from '../kanken3/paper3.mjs';

const svgDirectory = process.argv[2];
if (!svgDirectory) throw Error('KanjiVGのkanjiディレクトリを指定してください。');

const curriculum = JSON.parse(readFileSync(new URL('../data/curriculum.json',import.meta.url)));
const second = process.argv.includes('--paper2');
const third = process.argv.includes('--paper3');
const expansion = process.argv.includes('--practice-expansion');
const firstReferences = (second || third || expansion) ? JSON.parse(readFileSync(new URL('../kanken3/data/kanjivg-paths.json',import.meta.url))) : {};
const earlierReferences = third ?
  {...firstReferences,...JSON.parse(readFileSync(new URL('../kanken3/data/kanjivg-paper2-paths.json',import.meta.url)))} : firstReferences;
const questions = third ? thirdGrade3Paper.questions : expansion ? grade3PracticeExpansion : second ? secondGrade3Paper.questions : [...grade3Practice,...firstGrade3Paper.questions];
const characters = new Set();
for (const question of questions) {
  for (const part of question.items || [question]) {
    if (part.type !== 'handwriting') continue;
    for (const char of part.answer) {
      if (!curriculum.glyphs[char]?.paths?.length && !earlierReferences[char]?.length) characters.add(char);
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
const filename = third ? 'kanjivg-paper3-paths.json' : expansion ? 'kanjivg-practice-expansion-paths.json' : second ? 'kanjivg-paper2-paths.json' : 'kanjivg-paths.json';
writeFileSync(new URL('../kanken3/data/'+filename,import.meta.url),'{\n'+pathRows.join(',\n')+'\n}\n');
console.log(characters.size+'字の筆順パスを保存');
