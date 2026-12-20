const section = (id,title,count,points,fields = {}) => ({id,title,count,points,...fields});
const reading = section('reading','漢字の読み',30,1);
const structure = section('structure','熟語の構成',10,2);
const okuri = section('okurigana','漢字と送り仮名',5,2);
const correction = section('correction','誤字訂正',5,2);
const writing = count => section('sentence-writing','書き取り',count,2);
const lowerPaper = slots => [
  reading,
  section('homophone','同音・同訓異字',15,2,{response:'choice'}),
  section('kanji-identification','漢字識別',5,2,{response:'choice'}),
  structure,
  section('radical-pair','部首',10,1),
  section('relations','対義語・類義語',10,2,{slots:1}),
  okuri,
  section('four-kanji','四字熟語',10,2,{slots,clue:'sentence-kana'}),
  correction,
  writing(20),
];
const grade = (id,label,scope,targetCount,previousId,passPercent,paperSections,practiceSections = []) => ({
  id,label,scope,targetCount,previousId,
  paper:{source:'2026年度第1回 A',maxScore:200,passPercent,timeLimitMinutes:60,sections:paperSections},
  practiceSections,
});
const practice = (id,title,instruction,pointsPerQuestion) => ({id,title,instruction,pointsPerQuestion,parts:1,mockCount:0});

export const upperGradeFormats = {
  '4':grade('4','4級','中学校在学程度',1339,'5',70,lowerPaper(1),[
    practice('reading','漢字の読み','下線の読みをひらがなで答えましょう。',1),
    practice('sentence-writing','書き取り','示された読みに合う漢字を書きましょう。',2),
    practice('four-kanji','四字熟語','四字熟語を完成させたり、意味を確かめたりしましょう。',2),
  ]),
};

export function upperGradeScope(id,allocation,elementary) {
  const definition = upperGradeFormats[id];
  if (!definition) throw Error('級が設定されていません。');
  const added = [...allocation[id]];
  const previous = elementary;
  const characters = new Set([...previous,...added]);
  if (characters.size !== definition.targetCount || characters.size !== previous.size + added.length) {
    throw Error('級別漢字の配当を確認してください。');
  }
  return {added,characters};
}
