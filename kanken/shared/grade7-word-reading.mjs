const fruit = {word:'果物',reading:'くだもの'};
const yesterday = {word:'昨日',reading:'きのう'};

// Review metadata for published mock slots. Scoring continues to use the original answers.
const groups = [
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
