const section = (id,title,count,points,instruction) => ({id,title,count,points,instruction});

export const grade2 = {
  id:'grade2',label:'2級',targetCount:2136,
  paper:{
    timeLimitMinutes:60,maxScore:200,passPercent:80,
    sections:[
      section('reading','漢字の読み',30,1,'下線の漢字の読みをひらがなで答えましょう。'),
      section('onkun','音訓読み',10,1,'同じ漢字を使った音読みと訓読みです。下線の読みをひらがなで答えましょう。'),
      section('structure','熟語の構成',10,2,'二字の関係を一つ選びましょう。'),
      section('four-kanji','四字熟語（二字補充10問・意味選択5問）',15,2,'四字熟語について答えましょう。'),
      section('relations','対義語・類義語',10,2,'候補から選び、対応する熟語を漢字二字で書きましょう。'),
      section('homophone','同音・同訓異字',10,2,'下線のカタカナを常用漢字に直しましょう。'),
      section('correction','誤字訂正',5,2,'同じ読みの別字が一字あります。誤字と正字を順に書きましょう。'),
      section('okurigana','漢字と送り仮名',5,2,'カタカナを漢字一字と送り仮名に直しましょう。'),
      section('sentence-writing','書き取り',25,2,'下線のカタカナを常用漢字に直しましょう。'),
    ],
  },
};
const appSection = (s,index,mock) => ({
  id:s.id,title:s.title,sectionNo:index+1,mockCount:mock ? s.count : 0,parts:1,
  pointsPerQuestion:s.points,instruction:s.instruction,
});
export const mockSections = grade2.paper.sections.map((s,i)=>appSection(s,i,true));
const byId = new Map(grade2.paper.sections.map(s=>[s.id,s]));
byId.set('four-kanji',{...byId.get('four-kanji'),title:'四字熟語'});
byId.set('radical-pair',section('radical-pair','部首',10,1,'漢字の部首を一つ選びましょう。'));
export const practiceSections = [
  'reading','sentence-writing','onkun','radical-pair','structure','four-kanji','relations','homophone','correction','okurigana',
].map((id,i)=>appSection(byId.get(id),i,false));
