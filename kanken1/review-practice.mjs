import {ink} from '../kanken-pre2/items.mjs';
import {build} from './build.mjs';

// 漢字ペディアの見出し番号と照合。設問と解説は練習用に作成。
const idioms = `
un-en|雲煙縹渺|ひょうびょう|遠くに雲やかすみが薄く広がるさま。後半には「縹緲」「縹眇」の表記もある。|0000370700
u-en|烏焉魯魚|ろぎょ|字形の似た文字を取り違えて書くこと。|0000322000
uko|右顧左眄|さべん|周囲を気にするあまり、なかなか自分の態度を決められないこと。|0000308700
kyokuten|跼天蹐地|せきち|身を縮めるようにして、恐る恐る行動すること。|0001583500
gyomo|魚網鴻離|こうり|目当てと違うものを得るたとえ。魚を狙った網に大鳥がかかったことにちなむ。|0001453100
chimi|魑魅魍魎|もうりょう|山や川などにひそむとされた、さまざまな化け物。|0004694200
enpi|鳶飛魚躍|ぎょやく|生き物がそれぞれの性質に従って、のびのびと活動するたとえ。|0000482200
unjo|雲壌月鼈|げつべつ|比べる二つのものの間に、非常に大きな差があること。|0000372200
rogyo|魯魚亥豕|がいし|形がよく似ていて書き間違えやすい文字のたとえ。|0007327800
unjo-ryu|雲蒸竜変|りょうへん|すぐれた人物が時機を得て活躍するたとえ。|0000372400
`.trim().split('\n').map(line=>line.split('|'));
const kanaBank = idioms.map(([, , kana])=>kana).sort();

const completionPractice = idioms.map(([key,word,kana,note,source])=>({
  id:'k1-practice-review-idiom-'+key,gradeId:'1',sectionId:'four-kanji',set:2,
  ...ink(word.slice(2),{
    before:word.slice(0,2),after:'',blankWithoutReading:true,kanaBank,
    idiomWord:word,subtype:'completion',
    instruction:'読みの候補から選び、四字熟語の後半二字を漢字で書きましょう。',
    explanation:word+'。後半の読みは「'+kana+'」。'+note,
    dictionary:'https://www.kanjipedia.jp/kotoba/'+source,
  }),
}));

const additionalReading = build('practice-review','reading',`
hozo|臍|ほぞ|警告を聞き流して契約を結んだ彼は、損失が出てから□をかんだ。|「臍をかむ」は、取り返しがつかなくなってから悔やむこと。
namasu|膾|なます|板前は薄く切った魚を酢でしめ、□にして小鉢に盛った。|生の魚などを酢であえた料理。
kura|罔|くら|師は、暗記だけで仕組みまで分かったつもりの弟子に、『論語』の「則ち□し」の一節を引いた。|「罔し」は、物事の道理に通じていないことをいう文語。
usagi|兎|うさぎ|干し草を届けると、飼育小屋の□が長い耳を立てて近寄ってきた。|長い耳と短い尾を特徴とする動物。
namazu-read|鯰|なまず|水族館では、砂にまぎれていた□が夕方になると泳ぎ始めた。|口の周りにひげがある淡水魚。
`);
const dictionaries = ['0003934700','0000835300','0000927300','0005103000','0005493900'];
for (const [index,question] of additionalReading.entries()) {
  question.practiceWord = question.target;
  question.dictionary = 'https://www.kanjipedia.jp/kotoba/'+dictionaries[index];
}

const [namazuWriting] = build('practice-review','sentence-writing',`
namazu-write|鯰|なまず|水辺の観察記録に、ひげの長い淡水魚を魚へんに念の一字で「□」と記した。|口の周りにひげがある淡水魚。魚へんに念を書く国字。
`);
Object.assign(namazuWriting,{practiceWord:'鯰',dictionary:'https://www.kanjipedia.jp/kanji/0005493600'});

export const reviewPractice = [...completionPractice,...additionalReading,namazuWriting];
