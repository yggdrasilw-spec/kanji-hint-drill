import {han,normalized} from './grade4-validation.mjs';

const instructions = {
  reading:'下線の読みをひらがなで答えましょう。',
  homophone:'カタカナに当てはまる漢字を、組ごとの候補から一つ選びましょう。',
  'kanji-identification':'三つの語の空欄に共通して入る漢字を一字選びましょう。',
  structure:'二字の意味の関係を一つ選びましょう。',
  'radical-pair':'表示された漢字の部首の形を選びましょう。',
  relations:'候補の読みを一度ずつ使い、指定された関係の語を一字で完成させましょう。',
  okurigana:'カタカナの部分を漢字一字と送り仮名に直しましょう。',
  'four-kanji':'四字熟語のカタカナ部分を漢字一字に直しましょう。',
  correction:'文中で同じ読みの別字に誤っている漢字があります。誤った字と正しい字を順に書きましょう。',
  'sentence-writing':'カタカナの部分を漢字に直しましょう。',
};
export function mockSections(grade) {
  return grade.paper.sections.map((s,index)=>({
    id:s.id,title:s.title,sectionNo:index+1,mockCount:s.count,parts:1,
    pointsPerQuestion:s.points,instruction:instructions[s.id],
  }));
}

const partList = q => q.items || q.pair || [q];
const answerForms = {reading:'reading-choice',homophone:'choice-generic','kanji-identification':'choice-generic',
  structure:'choice-generic','radical-pair':'choice-generic'};
export function validateGrade4Mock(questions,sections,scope,paths) {
  const ids = new Set(), contexts = new Set();
  const require = (value,message) => { if (!value) throw Error(message); };
  const points = sections.reduce((sum,s)=>sum+s.mockCount*s.pointsPerQuestion,0);
  require(points===200 && sections.length===10,'模試の配点・大問数');
  let cursor=0;
  for (const section of sections) {
    let slots=0;
    while (questions[cursor]?.sectionId===section.id) {
      const q=questions[cursor++];
      require(q.gradeId==='4' && q.examOnly && !ids.has(q.id),q.id+' IDまたは出題範囲');
      ids.add(q.id);
      for (const part of partList(q)) {
        slots++;
        const stem=normalized([part.before,part.target,part.after,part.word].filter(Boolean).join(''));
        require(stem && !contexts.has(stem),q.id+' 同文・空欄');
        contexts.add(stem);
        const radical=section.id==='radical-pair';
        const text=[stem,part.idiomWord,radical ? '' : part.answer,...(radical ? [] : part.choices || [])].join('');
        require(han(text).every(ch=>scope.has(ch)),q.id+' 配当外 '+han(text).filter(ch=>!scope.has(ch)));
        require(part.type===(answerForms[section.id] || 'handwriting'),q.id+' 解答方式');
        if (part.choices) {
          require(new Set(part.choices.map(normalized)).size===part.choices.length,q.id+' 選択肢の重複');
          require(part.choices.filter(choice=>choice===part.answer).length===1,q.id+' 選択の正答');
          require(part.choices.length===(radical ? 4 : section.id==='kanji-identification' ? 10 : 5),q.id+' 候補数');
          require(radical || !stem.includes(part.answer) || section.id==='structure',q.id+' 正答の露出');
        }
        if (part.type==='handwriting') {
          require(part.boxes===[...part.answer].length && [...part.answer].every(char=>paths(char).length),q.id+' 手書き欄');
        }
      }
    }
    require(slots===section.mockCount,section.id+' 問題数');
  }
  require(cursor===questions.length,'大問の順序');
}
