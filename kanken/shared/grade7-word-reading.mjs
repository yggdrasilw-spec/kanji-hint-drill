const fruit = {word:'果物',reading:'くだもの'};
const yesterday = {word:'昨日',reading:'きのう'};

// Review metadata for published mock slots. Scoring continues to use the original answers.
const wholeWordRepeatGroups = [
  [{word:'愛媛県',reading:'えひめけん'},'k5-reading-561/0 k6-reading-557/0 k7-reading-553/0'],
  [{word:'岡山県',reading:'おかやまけん'},'k5-reading-564/0 k6-reading-560/0'],
  [{word:'埼玉県',reading:'さいたまけん'},'k5-reading-580/0 k6-reading-576/0 k7-reading-572/0'],
  [{word:'宮崎県',reading:'みやざきけん'},'k5-reading-585/0 k6-reading-581/0 k7-reading-577/0'],
  [{word:'滋賀県',reading:'しがけん'},'k5-reading-588/0 k6-reading-584/0 k7-reading-580/0'],
  [{word:'鹿児島県',reading:'かごしまけん'},'k5-reading-592/0 k6-reading-588/0 k7-reading-584/0'],
  [{word:'奈良県',reading:'ならけん'},'k5-reading-605/0 k6-reading-601/0 k7-reading-597/0'],
  [{word:'大阪府',reading:'おおさかふ'},'k5-reading-610/0 k6-reading-606/0 k7-reading-602/0'],
  [{word:'佐賀県',reading:'さがけん'},'k5-reading-613/0 k6-reading-609/0'],
  [{word:'子供',reading:'こども'},'k5-reading-1205/0'],
  [{word:'皇后',reading:'こうごう'},'k5-reading-1240/0'],
];

const groups = [
  ...wholeWordRepeatGroups,
  [{word:'時計',reading:'とけい'},'k5-reading-151/0 k6-reading-149/0 k7-reading-149/0 k8-reading-149/0 k9-reading-145/0'],
  [{word:'茨城県',reading:'いばらきけん'},'k5-reading-557/0 k6-reading-553/0 k7-reading-549/0 k7-reading-pair-112/0'],
  [{word:'愛媛県',reading:'えひめけん'},'k5-reading-560/0 k6-reading-556/0 k7-reading-552/0 k7-reading-pair-113/0'],
  [{word:'新潟県',reading:'にいがたけん'},'k5-reading-568/0 k6-reading-564/0 k7-reading-560/0 k7-reading-pair-79/1 k8-reading-543/0 k8-reading-pair-70/1 k9-reading-301/0 k9-reading-pair-54/1'],
  [{word:'岐阜県',reading:'ぎふけん'},'k5-reading-572/0 k6-reading-568/0 k7-reading-564/0 k5-reading-573/0 k6-reading-569/0 k7-reading-565/0'],
  [{word:'熊本県',reading:'くまもとけん'},'k5-reading-577/0 k6-reading-573/0 k7-reading-569/0 k7-reading-pair-54/1 k8-reading-546/0 k8-reading-pair-45/1 k9-reading-302/0 k9-reading-pair-31/1'],
  [{word:'鹿児島県',reading:'かごしまけん'},'k5-reading-593/0 k6-reading-589/0 k7-reading-585/0 k7-reading-pair-109/1'],
  [{word:'栃木県',reading:'とちぎけん'},'k5-reading-602/0 k6-reading-598/0 k7-reading-594/0 k7-reading-pair-53/1 k8-reading-556/0 k8-reading-pair-44/1 k9-reading-304/0 k9-reading-pair-30/1'],
  [{word:'奈良県',reading:'ならけん'},'k5-reading-606/0 k6-reading-602/0 k7-reading-598/0 k7-reading-pair-114/0'],
  [fruit,'k5-reading-639/0 k6-reading-635/0 k7-reading-631/0 k7-reading-632/0 k7-reading-633/0'],
  [yesterday,'k5-reading-723/0 k6-reading-719/0 k7-reading-715/0 k5-reading-724/0 k6-reading-720/0 k7-reading-716/0 k7-reading-pair-51/1 k8-reading-576/0 k8-reading-pair-42/1 k9-reading-315/0 k9-reading-pair-28/1 k7-reading-717/0'],
  [{word:'易',note:'「たやすい」と読む場合は、送り仮名の「い」が必要です。ここでは元の小問を確認できます。'},'k5-reading-895/0 k6-reading-891/0'],
];

export const elementaryWholeWordRepeatSlots = wholeWordRepeatGroups;

const wordSlots = new Map(groups.flatMap(([term,slots])=>
  slots.split(' ').map(slot=>[slot,term])));

export function wordReadingFor(question,index) {
  return wordSlots.get(question.id+'/'+index);
}

const practiceQuestion = ([id,{word,reading},before,after])=>({
  id,sectionId:'reading',type:'reading-choice',target:word,answer:reading,before,after,practiceOnly:true,
});

export const grade7WordReadingReview = [
  ['k7-word-reading-fruit-1',fruit,'お昼を食べた後で、','を食べた。'],
  ['k7-word-reading-fruit-2',fruit,'店の入り口には、今が食べごろの','がならんでいた。'],
  ['k7-word-reading-yesterday-1',yesterday,'友だちから借りた本を、','返しに行った。'],
].map(practiceQuestion);

const placeAndClockPractice = [
  ['elementary-word-reading-ehime-2',{word:'愛媛県',reading:'えひめけん'},'松山城は、','の 松山市に ある。'],
  ['elementary-word-reading-okayama-1',{word:'岡山県',reading:'おかやまけん'},'白い かべの 建物が ならぶ 倉しき市を 見に、','へ 行った。'],
  ['elementary-word-reading-okayama-2',{word:'岡山県',reading:'おかやまけん'},'せと大橋は 香川県と','を つないでいる。'],
  ['elementary-word-reading-saitama-1',{word:'埼玉県',reading:'さいたまけん'},'川ごえの 古い 町なみを 見に、','へ 出かけた。'],
  ['elementary-word-reading-saitama-2',{word:'埼玉県',reading:'さいたまけん'},'長とろの 川で 舟に のった。長とろ町は','に ある。'],
  ['elementary-word-reading-miyazaki-1',{word:'宮崎県',reading:'みやざきけん'},'日南の 海岸を 見に、','へ 行った。'],
  ['elementary-word-reading-miyazaki-2',{word:'宮崎県',reading:'みやざきけん'},'高千ほの 谷は、','の 北西に ある。'],
  ['elementary-word-reading-shiga-1',{word:'滋賀県',reading:'しがけん'},'日本で 一番 大きな 湖の びわ湖は、','に ある。'],
  ['elementary-word-reading-shiga-2',{word:'滋賀県',reading:'しがけん'},'ひこね城を 見に、','の ひこね市へ 向かった。'],
  ['elementary-word-reading-kagoshima-2',{word:'鹿児島県',reading:'かごしまけん'},'屋久島は、','の 南の 海に うかぶ 島だ。'],
  ['elementary-word-reading-nara-2',{word:'奈良県',reading:'ならけん'},'吉野から 桜の 写真が とどいた。吉野町は','に ある。'],
  ['elementary-word-reading-osaka-1',{word:'大阪府',reading:'おおさかふ'},'道とんぼりを 歩くため、','へ 出かけた。'],
  ['elementary-word-reading-osaka-2',{word:'大阪府',reading:'おおさかふ'},'さかい市は','の 南部に ある。'],
  ['elementary-word-reading-saga-1',{word:'佐賀県',reading:'さがけん'},'有田焼の 皿は、','の 有田町で 作られた。'],
  ['elementary-word-reading-saga-2',{word:'佐賀県',reading:'さがけん'},'お茶で 知られる うれしの市は、','の 西の 方に ある。'],
  ['elementary-word-reading-child-1',{word:'子供',reading:'こども'},'公園の 砂場で、','が 小さな 山を 作った。'],
  ['elementary-word-reading-child-2',{word:'子供',reading:'こども'},'図書館で、','向けの 科学の 本を 借りた。'],
  ['elementary-word-reading-empress-1',{word:'皇后',reading:'こうごう'},'新聞に、天皇と','が 文化の 行事に 出席した と 書いて あった。'],
  ['elementary-word-reading-empress-2',{word:'皇后',reading:'こうごう'},'歴史の 本で、光明','と 正倉院について 読んだ。'],
  ['elementary-word-reading-clock',{word:'時計',reading:'とけい'},'バスを 待ちながら、えきの','で 今の 時こくを たしかめた。'],
  ['elementary-word-reading-ibaraki',{word:'茨城県',reading:'いばらきけん'},'れんこんの 産地を しらべて、','の かすみがうらの そばに 多いと 知った。'],
  ['elementary-word-reading-ehime',{word:'愛媛県',reading:'えひめけん'},'みかんの 箱に','から 届いたと 書いて あった。'],
  ['elementary-word-reading-gifu',{word:'岐阜県',reading:'ぎふけん'},'山に かこまれた 白川ごうは、','に ある。'],
  ['elementary-word-reading-kumamoto',{word:'熊本県',reading:'くまもとけん'},'あその 草原を 見に、','へ 出かけた。'],
  ['elementary-word-reading-kagoshima',{word:'鹿児島県',reading:'かごしまけん'},'フェリーに のって、','の 桜島に わたった。'],
  ['elementary-word-reading-nara',{word:'奈良県',reading:'ならけん'},'大きな 大仏が ある 東大寺を 見に、','まで 旅行した。'],
  ['elementary-word-reading-tochigi',{word:'栃木県',reading:'とちぎけん'},'日光の たきの 写真を、','の 旅先から 送った。'],
  ['elementary-word-reading-niigata',{word:'新潟県',reading:'にいがたけん'},'家で たいた お米の ふくろに、','で とれた お米と 書いて あった。'],
].map(practiceQuestion);
const wordPractice = [...grade7WordReadingReview,...placeAndClockPractice];

export function elementaryWordReadingReview(grade) {
  const words = new Set(groups.filter(([term,slots])=>term.reading && slots.split(' ')
    .some(slot=>slot.startsWith('k'+grade+'-'))).map(([{word}])=>word));
  return wordPractice.filter(q=>words.has(q.target));
}
