// Reviewed question contexts and published Shiritori meaning IDs.
const entries = [
  [1314,'学校','がっこう','子どもたちが 先生や 友だちと いっしょに べんきょうする ところ。',[
    'k5-reading-41','k5-sentence-writing-40','k6-reading-41','k6-sentence-writing-40',
    'k7-reading-41','k7-sentence-writing-40','k8-reading-41','k9-reading-41','k10-whole-practice-write-学校'
  ]],
  [3804,'電車','でんしゃ','電気の 力で 線ろを 走り、人を のせて えきから えきへ はこぶ のりもの。',[
    'k5-reading-245','k5-sentence-writing-243','k6-reading-243','k6-sentence-writing-241',
    'k7-reading-243','k7-sentence-writing-241','k8-reading-243','k9-reading-239','k9-unit-elementary2-word-電車-r'
  ]],
  [3872,'図書館','としょかん','いろいろな 本を 読んだり、かりたり できる しせつ。',[
    'k5-reading-336','k6-reading-334','k7-reading-332','k8-reading-328'
  ]],
  [100080,'油田','ゆでん','地面の 下に 石油が あり、井どを ほって 取り出す ところ。',['k8-unit-coverage3-r-6cb9']],
  [6138,'野原','のはら','草の 生えた、ひろく 開けた 土地。',['k9-whole-practice-read-野原']],
  [954,'親子','おやこ','親と、その 子ども。人にも ほかの 生きものにも 使う ことば。',['k9-whole-practice-read-親子']],
  [3253,'台風','たいふう','あたたかい 海で 生まれ、とても 強い 風と 大雨を もたらす ことが ある。',['k9-unit-elementary2-word-台風-r']],
  [3438,'地図','ちず','道や 建物が どこに あるのかを、上から 見た ように かいた もの。',['k9-unit-elementary2-word-地図-w']],
  [6118,'青空','あおぞら','よく 晴れて、青く 見える 空。',['k10-whole-practice-read-青空']],
  [1045,'火山','かざん','地面の 下から、とけた 岩や 灰などを ふき出す ことが ある 山。',['k10-unit-elementary2-word-火山-w']],
  [68211,'水田','すいでん','水を はって、米になる いねを そだてる ところ。',['k10-unit-elementary2-word-水田-w']],
  [70327,'森林','しんりん','たくさんの 木が 生えている、ひろい ところ。',['k10-unit-elementary2-word-森林-w']]
];

// Original Shiritori illustrations. The numbered batches and published bytes were checked.
const shiritoriImages = 'https://shiritori-images.yggdrasil-learning.workers.dev/assets/shiritori/';
const images = new Map([
  [100080,{file:'general1218o-word-100080.png',alt:'地面の下から 石油を くみ上げる 機械の絵'}],
  [1045,{file:'wave8-word-1045.png',alt:'山の上から けむりや とけた岩が 出ている絵'}],
  [6118,{file:'wave9-word-6118.png',alt:'白い雲が 浮かぶ 晴れた 空の絵'}]
]);

const hints = new Map(entries.flatMap(([senseId,word,reading,definition,ids]) =>
  ids.map(id => [id,{senseId,word,reading,definition}])));

function kana(value = '') {
  return value.normalize('NFKC').replace(/[ァ-ヶ]/gu,char => String.fromCodePoint(char.codePointAt(0)-0x60));
}

export function vocabularyHint(question) {
  if (question.items || question.pair || question.retired || question.examOnly || question.examLegacy) return null;
  const hint = hints.get(question.id);
  if (!hint) return null;
  const [word,reading] = question.type === 'reading-choice' ? [question.target,question.answer] :
    question.type === 'handwriting' ? [question.answer,question.reading] : [];
  if (word !== hint.word || kana(reading) !== hint.reading) return null;
  const compact = kana(hint.definition).replace(/[\p{P}\s]/gu,'');
  if (compact.includes(hint.word) || compact.includes(hint.reading)) return null;
  const image = images.get(hint.senseId);
  return image ? {...hint,image:{url:shiritoriImages+image.file,alt:image.alt}} : hint;
}
