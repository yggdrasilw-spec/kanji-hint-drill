import {buildSpecialistPractice} from './specialist-practice.mjs';

// 辞典の個別項目で確認した一字をJIS水準と区点の順に並べる。
const rows = [
  {"id":"72d2","word":"狒","kana":"ひ","anchor":"狒","sense":"オナガザル科の大型のサルの一群。『々』は直前の「狒」を繰り返す。「狒狒」とも書く。","readContext":"群れで岩場を移動する□々を観察した。","writeContext":"アフリカにすむ大型のサルの一群を、同じ字を繰り返す表記で□々と書く。","note":"オナガザル科の大型のサルの一群。『々』は直前の「狒」を繰り返す。「狒狒」とも書く。","sources":["https://www.kanjipedia.jp/kanji/0005806200"],"jis":"2-64-33"},
  {"id":"83b5","word":"莵","kana":"と","anchor":"莵","sense":"つる性の寄生植物の種子に由来する生薬名。ここでは標本の名称にある10画の「莵」を問う。11画の「菟」を用いる表記もある。","readContext":"生薬の標本箱には、採集地を記した□糸子のラベルが付いていた。","writeContext":"つる性の寄生植物の種子に由来する生薬名を、草冠の下を「兎」とする字体で□糸子と書く。","note":"つる性の寄生植物の種子に由来する生薬名。ここでは標本の名称にある10画の「莵」を問う。11画の「菟」を用いる表記もある。","sources":["https://kanji.jitenon.jp/kanjif/2781"],"jis":"2-72-25"},
  {"id":"8ade","word":"諞","kana":"へつら","anchor":"諞","sense":"人の機嫌を取ろうと振る舞うこと。この訓では「諂う」などと同じ意味で、ここでは字形を指定している。","readContext":"上役に□うばかりでは、会議で必要な異論が出なくなる。","writeContext":"人の機嫌を取ろうと振る舞う意を、言偏に扁を添えて□うと書く。","note":"人の機嫌を取ろうと振る舞うこと。この訓では「諂う」などと同じ意味で、ここでは字形を指定している。","sources":["https://www.kanjipedia.jp/kanji/0006279400"],"jis":"2-75-70"},
  {"id":"900e","word":"逎","kana":"しゅう","anchor":"逎","sense":"書画や文章の筆勢が力強いさま。「遒勁」とも書く。","readContext":"写経に残る□勁な筆運びには、細い線にも力が感じられる。","writeContext":"書や文章の筆勢に力があるさまを、酉にしんにょうを添える字体で□勁と書く。","note":"書画や文章の筆勢が力強いさま。「遒勁」とも書く。","sources":["https://www.kanjipedia.jp/kanji/0003145000"],"jis":"2-78-05"},
  {"id":"9452","word":"鑒","kana":"かん","anchor":"鑒","sense":"昔の失敗を今の戒めにすること。また、その戒めとなる先例。「殷鑑」とも書く。","readContext":"他国の失政を殷□として、改革の手順を見直した。","writeContext":"先例の失敗を戒めとする意味の殷□を、監の下に金を置く字体で書く。","note":"昔の失敗を今の戒めにすること。また、その戒めとなる先例。「殷鑑」とも書く。","sources":["https://www.kanjipedia.jp/kanji/0001147800"],"jis":"2-79-40"},
  {"id":"9d2a","word":"鴪","kana":"いつ","anchor":"鴪","sense":"漢文で、鳥が速く飛ぶさま。『説文解字』が引く『詩経』の字形は「鴪」で、「鴥」とする本文もある。","readContext":"『詩経』の「晨風」を読み、□たる鳥の速さを描いた冒頭について話し合った。","writeContext":"漢文の訓読で鳥が勢いよく飛ぶさまを□たると表す。鳥の右に穴を置く字体で書く。","note":"漢文で、鳥が速く飛ぶさま。『説文解字』が引く『詩経』の字形は「鴪」で、「鴥」とする本文もある。","sources":["https://www.kanjipedia.jp/kanji/0000253800"],"jis":"2-82-82"},
];

const prefix = 'r40-';
const evidence = new Map(rows.map(({id,sources,jis})=>[prefix+id,{sources,jis}]));
export const specialistRound40Practice = buildSpecialistPractice(rows,638,prefix)
  .map(question=>({...question,practiceInOrder:true,...evidence.get(question.lexicalPair)}));
