import {readFileSync} from 'node:fs';
import {round2Authored} from '../kanken1/specialist-round2-source.mjs';
import {round2Evidence} from '../kanken1/specialist-round2-evidence.mjs';
import {specialistRound2Practice} from '../kanken1/specialist-round2-practice.mjs';

const coverage = readFileSync(new URL('../kanken1/coverage.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/u).slice(1).map(line=>line.split('\t'));
const pairs = Map.groupBy(specialistRound2Practice,question=>question.lexicalPair);
const records = round2Authored.map(({id,word,kana,sense})=>{
  const {scope,jis,entry,suffix,hold} = round2Evidence[id];
  const pair = pairs.get('r2-'+id);
  const lower = new Set(coverage.filter(row=>row[1]===word && row[2]===kana && row[7]!=='—')
    .map(row=>row[6]+' '+row[7]));
  return [
    id,word,kana,sense,word+suffix,kana+suffix,pair?'採用':'保留',
    scope.map(([glyph,grade,url])=>glyph+' '+grade+' '+url).join(' / '),
    jis.join(' / '),entry,[...lower].join(' / '),pair?.map(question=>question.id).join(' / ') ?? '',hold,
  ];
});

if (process.argv.includes('--tsv')) {
  console.log('候補ID\t対象\t読み\t語義\t照合した見出し\t見出しの読み\t判定\t級の確認先\tJIS区点\tJMdict ID\t下位級の同語同読元ID\t出題ID\t保留理由');
  for (const record of records) console.log(record.map(value=>value || '—').join('\t'));
} else {
  console.log({candidates:records.length,accepted:pairs.size,held:records.length-pairs.size,
    prompts:specialistRound2Practice.length,headwords:new Set(records.filter(r=>r[6]==='採用').map(r=>r[4])).size});
}
