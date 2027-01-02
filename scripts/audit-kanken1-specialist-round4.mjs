import {readFileSync} from 'node:fs';
import {round4Authored} from '../kanken1/specialist-round4-source.mjs';
import {round4Evidence} from '../kanken1/specialist-round4-evidence.mjs';
import {specialistRound4Practice} from '../kanken1/specialist-round4-practice.mjs';

const coverage = readFileSync(new URL('../kanken1/coverage.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/u).slice(1).map(line=>line.split('\t'));
const pairs = Map.groupBy(specialistRound4Practice,question=>question.lexicalPair);
const rows = round4Authored.map(({id,word,kana,suffix,sense,acceptedReadings})=>{
  const {grade,jmdict,dictionary,hold} = round4Evidence[id];
  const pair = pairs.get('r4-'+id);
  const prior = new Set(coverage.filter(row=>row[1]===word && row[2]===kana && row[7]!=='—')
    .map(row=>row[6]+' '+row[7]));
  return [id,word,kana,sense,word+suffix,kana+suffix,acceptedReadings?.join(' / '),pair?'採用':'保留',
    grade.map(([char,url,position])=>char+' '+position+' '+url).join(' / '),jmdict,dictionary,
    [...prior].join(' / '),pair?.map(question=>question.id).join(' / '),hold];
});

if (process.argv.includes('--tsv')) {
  console.log('候補ID\t対象\t読み\t語義\t照合見出し\t見出しの読み\t許容読み\t判定\t1級字の確認先とJIS区点\tJMdict ID\t読み・語義の確認先\t下位級の同語同読元ID\t出題ID\t保留理由');
  for (const row of rows) console.log(row.map(value=>value || '—').join('\t'));
} else {
  const headwords = new Set(rows.filter(row=>row[7]==='採用').map(row=>row[4]));
  console.log({candidates:rows.length,accepted:pairs.size,held:rows.length-pairs.size,
    headwords:headwords.size,prompts:specialistRound4Practice.length});
}
