const fruit = {word:'果物',reading:'くだもの'};
const yesterday = {word:'昨日',reading:'きのう'};

// These displayed blanks belong to a word, even where the legacy mock scores
// only a segment. IDs and slot numbers are from the existing grade-seven bank.
const wordSlots = new Map([
  ['k7-reading-631/0',fruit],['k7-reading-632/0',fruit],['k7-reading-633/0',fruit],
  ['k7-reading-715/0',yesterday],['k7-reading-716/0',yesterday],['k7-reading-717/0',yesterday],
  ['k7-reading-pair-51/1',yesterday],
]);

export function wordReadingFor(question,index) {
  return wordSlots.get(question.id+'/'+index);
}

export const grade7WordReadingReview = [
  ['k7-word-reading-fruit-1',fruit,'お昼を食べた後で、','を食べた。'],
  ['k7-word-reading-fruit-2',fruit,'店の入り口には、今が食べごろの','がならんでいた。'],
  ['k7-word-reading-yesterday-1',yesterday,'友だちから借りた本を、','返しに行った。'],
].map(([id,{word,reading},before,after])=>({
  id,sectionId:'reading',type:'reading-choice',target:word,answer:reading,before,after,practiceOnly:true,
}));
