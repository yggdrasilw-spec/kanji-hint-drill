import {practiceSource} from './practice-source.mjs';
import * as firstPaperSource from './paper-source.mjs';

const katakana = text => text.replace(/[ぁ-ゖ]/gu,char => String.fromCharCode(char.charCodeAt(0)+96));
const choice = (answer,choices,fields) => ({type:'choice-generic',answer,choices,...fields});
const ink = (answer,fields) => ({type:'handwriting',answer,boxes:[...answer].length,...fields});
const item = (pool,sectionId,index,fields) => ({
  id:`k3-${pool}-${sectionId}-${String(index+1).padStart(2,'0')}`,gradeId:'3',sectionId,...fields,
});
const practice = (section,index,fields) => item('p1',section,index,{practiceOnly:true,...fields});

export const grade3PracticeBatches = {reading:[[1,12],[10,19]]};

export const structureOptions = [
  '意味の近い字を重ねる','反対または対になる字を重ねる',
  '上の字が下の字を説明する','下の字が上の字の目的語や補語になる',
  '上の字が下の字の意味を打ち消す',
];

function idiomFields([word,position,reading,before,after,meaning]) {
  const from = Number(position);
  return {
    answer:word.slice(from,from+2),target:katakana(reading),reading,idiomWord:word,
    before:before+word.slice(0,from),after:word.slice(from+2)+after,
    slotIndices:[from,from+1],explanation:meaning ? word+'。'+meaning : word,
  };
}

export function buildGrade3Paper(number,paper) {
  const mock = (section,index,fields) => item('m'+number,section,index,{examOnly:true,...fields});
  const relationsBank = paper.relations.map(row=>row[3]).sort((a,b)=>a.localeCompare(b,'ja'));

  return {
    id:`k3-paper-${number}`,label:`第${number}回・本番形式`,
    questions:[
      ...paper.reading.map(([target,answer,before,after,alternate],i) =>
        mock('reading',i,{type:'reading-choice',target,answer,before,after,requireHiragana:true,acceptedReadings:alternate?.split('、')})),
      ...paper.homophones.map(({reading,choices,rows},i) =>
        mock('homophone',i,{sameChoices:true,items:rows.map(([answer,before,after]) =>
          choice(answer,[...choices],{target:katakana(reading),reading,before,after}))})),
      ...paper.identification.map(([answer,...words],i) =>
        mock('kanji-identification',i,choice(answer,[...paper.identificationChoices],{
          words,word:words.join('・'),examGroup:`k3-m${number}-identification`,
        }))),
      ...paper.structures.map(([word,category],i) =>
        mock('structure',i,choice(structureOptions[category],structureOptions,{word,examGroup:`k3-m${number}-structure`}))),
      ...paper.radicals.map(([word,answer,...options],i) =>
        mock('radical-pair',i,choice(answer,options,{word,targetChar:word}))),
      ...paper.relations.map(([word,answer,shown,reading,sampleGroup,position],i) =>
        mock('relations',i,ink(answer,{word,sampleGroup,reading,sharedKanaBank:relationsBank,
          groupInstruction:sampleGroup+'を完成させる漢字を一字書きましょう。',
          before:word+' ― '+(position==='後' ? shown : ''),after:position==='後' ? '' : shown,
        }))),
      ...paper.okurigana.map(([answer,stem,kanaTail,before,after],i) => {
        const reading = stem+kanaTail;
        return mock('okurigana',i,ink(answer,{reading,kanaTail,before,after,requireHiragana:true,requireWholeAnswer:true}));
      }),
      ...paper.idioms.map((row,i) => {
        const fields = idiomFields(row);
        return mock('four-kanji',i,ink(fields.answer,fields));
      }),
      ...paper.correction.map(([word,wrong,correct],i) =>
        mock('correction',i,ink(wrong+correct,{word,boxLabels:['誤字','正字'],explanation:`「${wrong}」を「${correct}」に訂正。`}))),
      ...paper.writing.map(([word,reading,before,after],i) => {
        const [answer] = word.match(/^\p{Unified_Ideograph}+/u);
        return mock('sentence-writing',i,ink(answer,{reading,before,after:word.slice(answer.length)+after,word}));
      }),
    ],
  };
}

export const firstGrade3Paper = buildGrade3Paper(1,firstPaperSource);

function lessonQuestions(source) {
  const questions = [];
  let set, targetChar, row;
  for (const line of source.trim().split('\n')) {
    if (line.startsWith('@')) {
      set = Number(line.slice(1));
    } else if (!line.includes('|')) {
      targetChar = line;
      row = 0;
    } else {
      const [word,reading,focusReading,before,after] = line.split('|');
      const common = {set,targetChar,focusReading,lessonWord:word,explanation:`${word}（${reading}）`};
      if (row < 2) {
        questions.push(practice('reading',questions.length,{...common,type:'reading-choice',target:word,answer:reading,before,after}));
      } else {
        const [answer] = word.match(/^\p{Unified_Ideograph}+/u);
        const tail = word.slice(answer.length);
        const stem = reading.slice(0,reading.length-tail.length);
        questions.push(practice('sentence-writing',questions.length,ink(answer,{
          ...common,target:katakana(stem),reading:stem,before,after:tail+after,
        })));
      }
      row++;
    }
  }
  return questions;
}

const practiceIdioms = [
  ['急転直下',0,'きゅうてん','協議は最後まで難航したが、新提案で事態は','の展開を見せた。'],
  ['首尾一貫',2,'いっかん','最初の主張から最後の説明まで、発表は','していた。'],
  ['盛者必衰',2,'ひっすい','どれほど栄えた一族もやがて衰えるという','の考え方を古典で学んだ。'],
  ['独立独歩',0,'どくりつ','助言を参考にしながらも、彼は','の姿勢で自分の道を選んだ。'],
  ['深謀遠慮',0,'しんぼう','先々のことまで考えて組まれた都市計画には、担当者の','が表れている。'],
  ['緩急自在',2,'じざい','熟練の指揮者は、演奏の速度を','に変えた。'],
  ['才色兼備',2,'けんび','伝記には、才能に優れ容姿も美しく、','とうたわれた人物が登場する。'],
  ['盛衰興亡',2,'こうぼう','この本は、海上貿易で力を得た国々の','をたどっている。'],
  ['傍若無人',0,'ぼうじゃく','人が静かに本を読んでいる横で、大声で電話を続けるとは','な振る舞いだ。','周りに人がいないかのように、他人を気にせず勝手に振る舞うこと。'],
  ['当代随一',2,'ずいいち','技術も表現力も並ぶ者がなく、彼女は','の舞踊家と評されている。','今の時代で最も優れていること。'],
  ['離合集散',2,'しゅうさん','この地方の小国は、戦乱のたびに同盟を結んだり解いたりして、','を繰り返した。','人や集団が、集まって結び付いたり、離れて散ったりすること。'],
  ['言語道断',0,'ごんご','落とし主が分かっている財布を自分の物にするとは、','だ。','もってのほかで、あきれて言葉も出ないほどひどいこと。'],
  ['群雄割拠',2,'かっきょ','中央の支配が弱まると、各地で力を持った武将が領地を構え、','の時代となった。','多くの実力者が各地に勢力を張って競い合うこと。'],
  ['新陳代謝',0,'しんちん','皮膚では、古くなった細胞がはがれ、新しい細胞に入れ替わる','が起きている。','古いものが新しいものに入れ替わること。ここでは皮膚の細胞の入れ替わりを指す。'],
  ['用意万端',0,'ようい','予備の電池までそろえ、発表はいつ始まってもよい。','だ。','あらゆる点について準備が整っていること。'],
  ['玉石混交',0,'ぎょくせき','中古品の市場には価値の高い品も粗悪な品も並び、','の状態だ。','価値のあるものと価値の低いものが入り交じっていること。'],
  ['金科玉条',2,'ぎょくじょう','部員たちは古い練習法を','のように守り、見直そうとしなかった。','絶対に守るべき決まりや教え。異論を認めずに守る態度についても使う。'],
  ['驚天動地',2,'どうち','二千年も前の都市が地中から見つかったという知らせは、研究者にとって','の出来事だった。','世の中を大いに驚かせるほどの大事件であること。'],
  ['平穏無事',0,'へいおん','心配していた停電もなく、冬休みは','に過ぎた。','変わったことや心配事がなく、穏やかであること。'],
  ['興味本位',0,'きょうみ','友人が話したくなさそうな事情を、','で聞き出すべきではない。','知りたい、おもしろそうだという気持ちだけを基準にすること。'],
];

export const grade3Practice = [
  ...lessonQuestions(practiceSource),
  ...practiceIdioms.map((row,i) => {
    const fields = idiomFields(row);
    return practice('four-kanji',i,ink(fields.answer,{...fields,set:Math.floor(i/4)+1}));
  }),
];
