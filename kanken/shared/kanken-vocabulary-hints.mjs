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
  // Reviewed waves 2–5: explicit question IDs with context and dictionary sense checked.
  [6166,"並木","なみき","道に そって 一列に 植えられた 木。",["k5-elementary-wave5-g6-02-w-並-並木-なみき"]],
  [68473,"伝承","でんしょう","昔話や 習わしなどを、年下の 人たちへ 語ったり 教えたり して 伝える こと。",["k5-elementary-wave5-g6-28-r-承-伝承-でんしょう","k5-elementary-wave5-g6-28-w-承-伝承-でんしょう"]],
  [71457,"住宅","じゅうたく","人が 生活する ための 建物。",["k5-elementary-wave5-g6-24-r-宅-住宅-じゅうたく"]],
  [5678,"優勝","ゆうしょう","大会で 勝ち進んで、一番に なる こと。",["k5-elementary-wave5-g6-25-r-優-優勝-ゆうしょう","k5-elementary-wave5-g6-25-w-優-優勝-ゆうしょう"]],
  [69186,"冊子","さっし","紙を とじて 作った、ページ数の 少ない 本。",["k5-elementary-wave5-g6-22-w-冊-冊子-さっし"]],
  [2022,"劇場","げきじょう","舞台で 行われる おしばいなどを、客席から 見る ことが できる 施設。",["k5-elementary-wave5-g6-28-r-劇-劇場-げきじょう","k5-elementary-wave5-g6-28-w-劇-劇場-げきじょう"]],
  [69051,"加盟","かめい","決まりに 同意して、団体の 一員に なる こと。",["k5-elementary-wave5-g6-06-r-盟-加盟-かめい","k5-elementary-wave5-g6-06-w-盟-加盟-かめい"]],
  [129286,"両眼","りょうがん","右の 目と 左の 目の ふたつ。",["k6-elementary-wave5-g5-02-w-眼-両眼-りょうがん"]],
  [6844,"主張","しゅちょう","自分が 正しいと 思う 意見を、はっきり 述べる こと。また、その 意見。",["k6-elementary-wave5-g5-26-w-張-主張-しゅちょう"]],
  [6857,"伝統","でんとう","歌や 行事、やり方などで、長い 間、次の 世代へ 受けつがれて きた もの。",["k6-elementary-wave5-g5-21-r-統-伝統-でんとう","k6-elementary-wave5-g5-21-w-統-伝統-でんとう"]],
  [23342,"似顔絵","にがおえ","その 人だと わかるように、顔の 特ちょうを とらえて かいた 絵。",["k6-elementary-wave6-g5-29-r-似-似顔絵-にがおえ"]],
  [67481,"住居","じゅうきょ","人が 住んで くらす 家や 建物。",["k6-elementary-wave5-g5-33-r-居-住居-じゅうきょ","k6-elementary-wave5-g5-33-w-居-住居-じゅうきょ"]],
  [42246,"余白","よはく","紙の 上で、文字や 絵が 入っていない 空いた ところ。",["k6-elementary-wave5-g5-35-r-余-余白-よはく","k6-elementary-wave5-g5-35-w-余-余白-よはく"]],
  [2485,"先程","さきほど","今より 少しだけ 前の 時。",["k6-elementary-wave5-g5-28-w-程-先程-さきほど","k6-elementary-wave6-g5-28-r-程-先程-さきほど"]],
  [6839,"再利用","さいりよう","一度 使った 物を、もう 一度 役立てる こと。別の 使い方を する 場合も ある。",["k6-elementary-wave6-g5-21-r-再-再利用-さいりよう"]],
  [67680,"制限","せいげん","数や 時間などに、ここまでという 限りを 決める こと。",["k6-elementary-wave5-g5-21-w-限-制限-せいげん"]],
  [69392,"低下","ていか","高さや 温度などが、前より 低く なる こと。",["k7-unit-coverage7-w-4f4e","k7-unit-coverage6-r-4f4e"]],
  [11597,"各自","かくじ","一人 一人が、それぞれ 自分で。",["k7-unit-coverage7-w-5404"]],
  [4122,"日課","にっか","毎日 決まって 行う 仕事や 活動。",["k7-unit-coverage7-r-8ab2"]],
  [123036,"松林","まつばやし","松の 木が たくさん 生えている ところ。",["k7-unit-coverage7-r-677e","k7-unit-coverage7-w-677e"]],
  [6444,"牧草","ぼくそう","牛や 羊などの えさに なる 草。",["k7-unit-coverage7-r-7267"]],
  [6463,"直径","ちょっけい","円の ふちから、真ん中の 点を 通って 反対の ふちまでの 長さ。",["k7-unit-coverage7-r-5f84"]],
  [69951,"会談","かいだん","人が 集まり、大事な ことについて 意見を 交わす こと。",["k8-unit-coverage7-r-8ac7"]],
  [7453,"医学","いがく","人の 体や 病気の しくみ、治し方を 調べる 学問。",["k8-unit-coverage7-r-533b"]],
  [71412,"商品","しょうひん","店などで、売る ために 用意した 品物。",["k8-unit-coverage7-w-5546"]],
  [68436,"商店","しょうてん","品物を 売る 店。",["k8-unit-coverage7-r-5546"]],
  [2806,"宿題","しゅくだい","学校などで、授業の 外で やってくる ように 出された 課題。",["k8-unit-coverage7-r-5bbf"]],
  [68945,"悪化","あっか","ものごとの 状態が、前より 悪く なる こと。",["k8-unit-coverage7-r-60aa","k8-unit-coverage7-w-60aa"]],
  [119580,"一丸","いちがん","みんなが 気持ちや 力を 合わせ、ひとつの まとまりに なる こと。",["k9-unit-ranked-final-一丸-r"]],
  [13231,"交番","こうばん","町の 中で、おまわりさんが まわりを 見守り、道あんないや 落とし物の 相談も 受ける ところ。",["k9-unit-exhaustive-delta-交番-w"]],
  [7160,"会話","かいわ","ひとりが 話し、もう ひとりが 返す ように、ことばを やりとりする こと。",["k9-unit-exhaustive-delta-会話-w"]],
  [3250,"体内","たいない","人や 動物の 体の 内がわ。",["k9-unit-exhaustive-delta-体内-w"]],
  [3130,"先頭","せんとう","ならんだ 人や 物の いちばん 前。",["k9-unit-ranked-final-先頭-w"]],
  [4930,"分数","ぶんすう","一つを 同じ 大きさに 分けた とき、その いくつ分かを、上下に 数を 書いて 表す 数。",["k9-unit-exhaustive-delta-分数-r"]],
  [122747,"分母","ぶんぼ","分数の 横線より 下に 書く 数。もとの 一つを、同じ 大きさに いくつに 分けたかを 表す。",["k9-unit-exhaustive-delta-分母-w"]],
  [122858,"北上","ほくじょう","南の ほうから 北の ほうへ 進む こと。",["k9-unit-ranked-final-北上-w"]],
  [122517,"一人一人","ひとりひとり","みんなを まとめず、それぞれの 人を 数えたり 見たり するときに 使う ことば。",["k10-unit-ranked-final-一人一人-r"]],
  [6284,"七夕","たなばた","七月 七日ごろに、ねがいごとを 紙に かいて、ささに かざる 行事。",["k10-unit-ranked-final-七夕-r"]],
  [121093,"上空","じょうくう","ある 場所の ずっと 上に ある 空。",["k10-unit-ranked-final-上空-w"]],
  [12276,"人口","じんこう","ある 町や 国などに 住んでいる 人の 数。",["k10-unit-ranked-final-人口-w"]],
  [71617,"入手","にゅうしゅ","買ったり もらったり して、自分の 物に する こと。",["k10-unit-exhaustive-delta-入手-r"]],
  [100113,"出土","しゅつど","昔の 道具などが、地面の 下から 見つかる こと。",["k10-unit-ranked-final-出土-r"]],
  [6630,"収納","しゅうのう","物を、箱や たななどの 中に しまう こと。",["k5-elementary-wave3-g6-23-r-納-収納-しゅうのう","k5-elementary-wave3-g6-23-w-納-収納-しゅうのう"]],
  [34206,"大腸","だいちょう","おなかの 中で、小腸の 次に つながる 太い つつ。食べ物の 残りから 水分を 取る。",["k5-elementary-next-g6-08-r-腸-大腸-だいちょう"]],
  [533,"宇宙","うちゅう","地球の 空の 外に 広がり、太陽や 星が ある 広い 空間。",["k5-elementary-wave3-g6-06-w-宇-宇宙-うちゅう"]],
  [11585,"価格","かかく","物を 買ったり 売ったり するときの 金がく。",["k6-elementary-wave3-g5-19-r-価-価格-かかく"]],
  [6843,"修理","しゅうり","こわれた 道具などを、使える ように なおす こと。",["k6-elementary-wave3-g5-16-r-修-修理-しゅうり"]],
  [2250,"個性","こせい","ほかの 人と ちがう、その 人ならではの 特ちょう。",["k6-elementary-next-g5-06-r-個-個性-こせい"]],
  [67230,"住民","じゅうみん","ある 町や 地域に 住んでいる 人たち。",["k7-unit-coverage4-r-6c11","k7-unit-coverage4-w-6c11"]],
  [12045,"作業","さぎょう","物を 作ったり 片づけたり する ために 行う、一つ 一つの 仕事。",["k8-unit-coverage3-r-696d","k8-unit-coverage3-w-696d"]],
  [6127,"医者","いしゃ","人の 病気や けがを しらべ、手当てや 治りょうを する 仕事の 人。",["k8-unit-coverage4-r-533b"]],
  [2185,"呼吸","こきゅう","空気を すって、はく こと。",["k5-elementary-wave4-g6-02-r-呼-呼吸-こきゅう","k5-elementary-wave4-g6-02-w-呼-呼吸-こきゅう"]],
  [11543,"回収","かいしゅう","ばらばらに なった 物や 使いおわった 物を、集めて 取りもどす こと。",["k5-elementary-wave4-g6-20-r-収-回収-かいしゅう"]],
  [13392,"増加","ぞうか","数や 量が、前より ふえる こと。",["k6-elementary-wave4-g5-02-r-増-増加-ぞうか","k6-elementary-wave4-g5-02-w-増-増加-ぞうか"]],
  [13824,"復元","ふくげん","こわれたり 失われたり した ものを、もとの 状態に もどす こと。",["k6-elementary-wave4-g5-23-r-復-復元-ふくげん"]],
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
