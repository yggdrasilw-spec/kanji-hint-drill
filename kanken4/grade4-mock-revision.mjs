// Replacements for the original Grade 4 papers. Changed IDs keep saved answers
// and past results attached to the question that was actually shown.
const homophones = [
  [
    ['かん','監官歓環感',
      ['環','野鳥が暮らせる','境を残すため、池の周りには木を植えた。'],
      ['監','無断で入る人がいないか、警備員は通用口を','視した。'],
      ['歓','転校してきた生徒を、クラス全員で','迎した。']],
    ['きょう','共響驚教恐',
      ['驚','紙一枚でこんなに重い模型を支えるとは、','異の技術だ。'],
      ['恐','高い所で感じる','怖に慣れるため、低い台から練習した。'],
      ['響','予算の変更は、工事の日取りにも影','した。']],
    ['とう','答逃塔投倒',
      ['塔','山頂の展望','から、川が海に注ぐ様子が見えた。'],
      ['倒','雨でぬれた床で転','しないよう、入口に敷物を置いた。'],
      ['逃','警備員は、防犯カメラの映像で','走した人物の行方を追った。']],
    ['しょう','紹章賞称詳',
      ['詳','観測の手順を再現できるよう、使った器具の','細を記録した。'],
      ['紹','放送部は、地域で活動する人を番組で','介した。'],
      ['称','花びらを写した画像で、左右対','の形を探した。']],
    ['しん','震新信侵慎',
      ['侵','風による岩石の','食で、地面に深いくぼみができた。'],
      ['慎','伝聞を記事にする前に、本当かどうか','重に確かめた。'],
      ['震','地面が大きくゆれた後、各地区で観測された','度を確認した。']],
  ],
  [
    ['こう','港抗航荒攻',
      ['荒','降水の少ない','野を抜けるまで、次に水をくめる場所はなかった。'],
      ['抗','小さな店が大手の店に対','し、地元の果物だけを売り始めた。'],
      ['攻','両チームは最後まで激しい','防を続けた。']],
    ['せい','声清姓征成',
      ['姓','申込書の','名欄には、名字と名前を両方書く。'],
      ['征','試合に出る選手は、遠','先まで夜行バスで移動した。'],
      ['清','水が澄んだ','流に、小さな魚が何匹も泳いでいた。']],
    ['か','暇歌夏科菓',
      ['暇','休','を取って、家族の住む町まで自転車で旅をした。'],
      ['菓','製','店の作業場で、焼き上がったせんべいを選別した。'],
      ['夏','公園では、春から初','にかけて池を泳ぐカモの姿が見られる。']],
    ['はん','般反搬判販',
      ['搬','大きな展示台は二人がかりで運','した。'],
      ['般','一','の人も利用できるように、週末だけ研究所の庭を開放する。'],
      ['販','畑で取れた野菜は、道の駅で直','する。']],
    ['けい','景継経計傾',
      ['傾','坂道の','斜が急になる手前で、荷物を下ろして休んだ。'],
      ['継','職人の技を次の世代が','承できるよう、道具の使い方を映像に残した。'],
      ['経','作業の','過は、日付ごとに一冊のノートにまとめた。']],
  ],
  [
    ['そう','層草燥争騒',
      ['騒','図書室にまで機械の','音が響き、読書に集中できなかった。'],
      ['燥','土が乾','しないよう、植えた木の根元にわらを敷いた。'],
      ['層','切り通しの壁を観察すると、何色もの地','が重なって見えた。']],
    ['じょう','城情丈畳場',
      ['畳','和室は八','の広さがあり、机を置いても通れるほど広かった。'],
      ['丈','よく曲がる見た目とは違い、竹で編んだかごは','夫で、重い石を入れてもこわれなかった。'],
      ['情','別々の学校に進んでも、二人の友','は長く続いた。']],
    ['き','記祈幾期奇',
      ['祈','家族の無事を','願して、神社で手を合わせた。'],
      ['奇','二で割ると一余る整数を','数と呼ぶ。'],
      ['幾','三角形や円の性質を学ぶ','何の授業で、折り紙から角度を求めた。']],
    ['えん','煙縁園援遠',
      ['援','最後の走者にスタンドから大きな声','が送られた。'],
      ['縁','風がやんだので、母は','側で日向ぼっこをした。'],
      ['煙','火を入れると、屋根の','突から白いものが立ち上った。']],
    ['せん','鮮戦扇宣占',
      ['扇','教室の','風機を窓の方へ向け、空気を外に送った。'],
      ['鮮','港に着いたばかりの船から、新','な魚が市場へ運ばれた。'],
      ['占','一社が技術を独','しないよう、使用の条件を公開した。']],
  ],
];

const identification = [
  {options:'整濃団録開描読環強援',rows:[
    ['濃','□度','□厚','□縮'],['環','□境','□流','□状'],['援','□助','支□','応□'],
    ['描','□写','素□','点□'],['録','記□','□音','目□'],
  ]},
  {options:'拍問継防料回透積捨占',rows:[
    ['継','□続','後□','中□'],['占','独□','□有','□領'],['透','□明','□過','浸□'],
    ['拍','□手','□子','□動'],['料','原□','□金','資□'],
  ]},
  {options:'送猛経閉鋭検攻知向婚',rows:[
    ['鋭','□角','□利','精□'],['猛','□烈','□獣','□暑'],['婚','結□','□約','離□'],
    ['攻','□撃','□防','□略'],['経','□験','□済','□由'],
  ]},
];

const structures = new Map([
  ['登山','避雷'],['未完','未詳'],['無色','無税'],['不安','不治'],['無害','無煙'],
]);

export function reviseGrade4Paper(original,number) {
  const sameSound = homophones[number-1];
  const common = identification[number-1];
  const indices = {homophone:0,identification:0};
  const previous = [];
  const questions = original.map(question => {
    if (number === 2 && question.id === 'k4-m2-relations-09') {
      const revisedId = question.id+'-r2';
      previous.push({...question,answer:'仕',before:'作業 ― 事',examLegacy:true,supersededBy:revisedId,
        archiveNote:'この問題は訂正前の記録です。現在は「仕□」の空欄に「事」を書きます。この結果の点数は受験時のままです。'});
      return {...question,id:revisedId};
    }
    let edits;
    if (question.sectionId === 'reading' || question.sectionId === 'okurigana') {
      edits = {requireHiragana:true};
    } else if (question.sectionId === 'homophone') {
      const [reading,characters,...rows] = sameSound[indices.homophone++];
      const choices = [...characters];
      const target = reading.replace(/[ぁ-ゖ]/gu,c=>String.fromCharCode(c.charCodeAt(0)+96));
      edits = {items:rows.map(([answer,before,after])=>({type:'choice-generic',answer,choices,target,reading,before,after}))};
    } else if (question.sectionId === 'kanji-identification') {
      const [answer,...words] = common.rows[indices.identification++];
      edits = {answer,words,word:words.join('・'),choices:[...common.options]};
    } else if (question.sectionId === 'structure' && structures.has(question.word)) {
      edits = {word:structures.get(question.word)};
    }
    if (!edits) return question;
    previous.push(question);
    return {...question,...edits,id:question.id+'-r2'};
  });
  return {questions,previous};
}
