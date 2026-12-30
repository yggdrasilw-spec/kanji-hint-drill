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
  [70327,'森林','しんりん','たくさんの 木が 生えている、ひろい ところ。',['k10-unit-elementary2-word-森林-w']],
  // Reviewed against the published waves 2–4 registration manifests and the cited JMdict senses.
  [70704,"内臓","ないぞう","胃や 心ぞうのように、体の 中で いろいろな はたらきを する もの。",["k5-elementary-next-g6-08-w-臓-内臓-ないぞう","k5-elementary-wave4-g6-08-r-臓-内臓-ないぞう"]],
  [129310,"創刊","そうかん","新聞や 雑誌を 新しく 作り、最初の 号を 出す こと。",["k5-elementary-next-g6-03-w-創-創刊-そうかん"]],
  [71523,"創業","そうぎょう","店や 会社を 作って、商売を 始める こと。",["k5-elementary-next-g6-03-w-創-創業-そうぎょう"]],
  [67575,"区域","くいき","地図や 決まりなどで、ここから ここまでと 区切った 場所。",["k5-elementary-next-g6-04-w-域-区域-くいき"]],
  [67537,"危機","きき","このままだと 大きな 被害が 出たり、続けられなく なったり しそうな 状態。",["k5-elementary-next-g6-09-r-危-危機-きき"]],
  [11806,"吸収","きゅうしゅう","水などを 取りこみ、中に ためる こと。スポンジや 布が 水を すうときに 使う。",["k5-elementary-wave3-g6-20-r-収-吸収-きゅうしゅう"]],
  [6114,"冷蔵","れいぞう","食べ物などを、こおらせずに 低い 温度で 保存する こと。",["k5-elementary-wave4-g6-07-r-蔵-冷蔵-れいぞう","k5-elementary-wave4-g6-07-w-蔵-冷蔵-れいぞう"]],
  [3984,"内閣","ないかく","国の 政治を 進める ために、首相と 大臣で 作る 組織。",["k5-elementary-wave4-g6-27-r-閣-内閣-ないかく","k5-elementary-wave4-g6-27-w-閣-内閣-ないかく"]],
  [13884,"仏像","ぶつぞう","仏の 姿を、木や 石などで 形に した もの。",["k6-elementary-next-g5-12-w-仏-仏像-ぶつぞう","k6-elementary-wave3-g5-12-r-仏-仏像-ぶつぞう"]],
  [4191,"任務","にんむ","役目として まかされ、やりとげなければ ならない 仕事。",["k6-elementary-wave3-g5-36-w-務-任務-にんむ"]],
  [7831,"個別","こべつ","まとめて ではなく、一人ずつ、または 一つずつ 分けて あつかう こと。",["k6-elementary-next-g5-01-r-個-個別-こべつ"]],
  [68033,"任期","にんき","委員や 代表などの 役目を つとめる、決められた 期間。",["k6-elementary-wave4-g5-11-r-任-任期-にんき"]],
  [13591,"停電","ていでん","家や 建物に 電気が 届かなく なり、明かりや 電気の 道具が 使えなく なる こと。",["k6-elementary-wave4-g5-02-r-停-停電-ていでん"]],
  [13178,"句読点","くとうてん","文の 切れ目や 終わりを 示す、「、」や「。」の しるし。",["k6-elementary-wave4-g5-01-r-句-句読点-くとうてん"]],
  [7339,"均等","きんとう","分けた ものの 量や 大きさなどに 差が ない こと。",["k6-elementary-wave4-g5-14-r-均-均等-きんとう"]],
  [6782,"圧力","あつりょく","空気や 水などが、ふれている 面を おす 強さ。",["k6-elementary-wave4-g5-19-r-圧-圧力-あつりょく"]],
  [6160,"井戸","いど","地面に あなを ほり、地下の 水を くみ上げられる ように した もの。",["k7-unit-coverage4-r-4e95","k7-unit-coverage4-w-4e95"]],
  [120384,"功労","こうろう","人や 社会の ために 力を つくし、役に 立った こと。",["k7-unit-coverage4-r-52b4"]],
  [6464,"半径","はんけい","円の 真ん中の 点から、円の ふちまでの 長さ。",["k7-unit-coverage4-r-5f84"]],
  [717,"円周","えんしゅう","丸い 円の ふちを 一まわり した 長さ。",["k7-unit-coverage6-w-5468"]],
  [121828,"伝言","でんごん","その場に いない 人に とどけて ほしいと、ほかの 人に たのむ ことば。",["k7-unit-coverage5-w-4f1d"]],
  [68452,"上達","じょうたつ","練習などで、前より うまく できる ように なる こと。",["k7-unit-coverage5-w-9054"]],
  [6049,"和食","わしょく","日本の 昔からの 作り方や 味つけを 使った 料理。",["k8-unit-coverage4-r-548c","k8-unit-coverage4-w-548c"]],
  [67332,"住所","じゅうしょ","どこに 住んでいるかを 示す、町の 名前や 番地など。",["k8-unit-coverage3-w-4f4f-pattern"]],
  [70352,"助言","じょげん","こまっている 人に、どうしたら よいかを 教える こと。",["k8-unit-coverage6-r-52a9"]],
  [6167,"化石","かせき","大昔の 生きものの 体や 足あとなどが、石や 地層に 残った もの。",["k8-unit-coverage6-r-5316"]],
  [3937,"動物園","どうぶつえん","いろいろな 生きものを 飼い、人が 見たり 学んだり できる ところ。",["k8-unit-coverage3-w-52d5-pattern"]],
  [6171,"天体","てんたい","地球の 外の 月や 星、地球のような 惑星など、宇宙に ある もの。",["k9-unit-elementary3-天体-r"]],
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
