const section = (id,title,count,points,instruction) => ({id,title,count,points,instruction});

export const grade3 = {
  id:'3',label:'3級',targetCount:1623,
  paper:{
    timeLimitMinutes:60,maxScore:200,passPercent:70,
    sections:[
      section('reading','漢字の読み',30,1,'下線の読みをひらがなで答えましょう。'),
      section('homophone','同音・同訓異字',15,2,'カタカナに当てはまる漢字を、組ごとの候補から一つ選びましょう。'),
      section('kanji-identification','漢字識別',5,2,'三つの熟語の空欄に共通する漢字を一字選びましょう。'),
      section('structure','熟語の構成',10,2,'二字の意味の関係を一つ選びましょう。'),
      section('radical-pair','部首',10,1,'示された漢字の部首を一つ選びましょう。'),
      section('relations','対義語・類義語',10,2,'候補の読みを一度ずつ使い、空欄に入る漢字を一字書きましょう。'),
      section('okurigana','漢字と送り仮名',5,2,'下線を漢字一字と送り仮名（ひらがな）に直しましょう。'),
      section('four-kanji','四字熟語',10,2,'四字熟語の下線を漢字二字に直しましょう。'),
      section('correction','誤字訂正',5,2,'同じ読みの別字が一字あります。誤字と正字を順に書きましょう。'),
      section('sentence-writing','書き取り',20,2,'下線を漢字に直しましょう。'),
    ],
  },
};

function appSection(section, index, mock) {
  return {
    id:section.id,title:section.title,sectionNo:index+1,mockCount:mock ? section.count : 0,parts:1,
    pointsPerQuestion:section.points,instruction:!mock && section.id==='radical-pair' ? '表示された漢字の部首を選びましょう。選択肢は部首の形、または部首名です。' : section.instruction,
  };
}

export const mockSections = grade3.paper.sections.map((section,index) => appSection(section,index,true));
export const practiceSections = ['reading','sentence-writing','four-kanji','structure','homophone','okurigana','correction','radical-pair','relations','kanji-identification'].map((id,index) =>
  appSection(grade3.paper.sections.find(section=>section.id===id),index,false));

export function grade3Scope(elementary, grade4, allocation) {
  const added = [...allocation];
  const characters = new Set([...elementary,...grade4,...added]);
  if (elementary.length !== 1026 || grade4.length !== 313 || added.length !== 284 || characters.size !== grade3.targetCount) {
    throw Error('3級の配当漢字を確認してください。');
  }
  return {added,characters};
}
