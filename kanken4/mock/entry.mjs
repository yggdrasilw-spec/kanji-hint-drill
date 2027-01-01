import {startKanken} from '../../kanken/shared/kanken-app.mjs?v=compound-writing-review';
import {upperGradeFormats,upperGradeScope} from '../../kanken/upper-grade-formats.mjs';
import {grade4Questions} from '../grade4-questions.mjs';
import {grade4MockQuestions,firstGrade4Previous} from '../grade4-mock-questions.mjs?v=paper-revision-1';
import {secondGrade4Paper,secondGrade4Previous} from '../grade4-mock-paper2.mjs?v=paper-revision-1';
import {thirdGrade4Paper,thirdGrade4Previous} from '../grade4-mock-paper3.mjs?v=paper-revision-1';
import {validateGrade4Mock,mockSections} from '../grade4-mock-format.mjs';
import {judgeGrade4Writing} from '../grade4-writing.mjs';

const $ = id => document.getElementById(id);
const download = async (path,format = 'json') => {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw Error('データを読み込めませんでした。');
  return response[format]();
};

try {
  const [markup,curriculum,allocation,references,mockReferences] = await Promise.all([
    download('../../kanken/grade-page.html?v=20261218-2','text'),
    download('../../data/curriculum.json'),
    download('../../kanken/data/upper-allocation.json'),
    download('../data/kanjivg-paths.json'),
    download('../data/kanjivg-mock-paths.json'),
  ]);
  const grade = upperGradeFormats['4'];
  const {added,characters} = upperGradeScope(grade.id,allocation,new Set(Object.keys(curriculum.glyphs)));
  const paths = char => curriculum.glyphs[char]?.paths || references[char] || mockReferences[char] || [];
  const sections = mockSections(grade);
  const papers = [{id:'k4-paper-1',label:'第1回',questions:grade4MockQuestions},secondGrade4Paper,thirdGrade4Paper];
  for (const paper of papers) validateGrade4Mock(paper.questions,sections,characters,paths);

  const shell = new DOMParser().parseFromString(markup,'text/html');
  document.querySelector('main').replaceChildren(shell.getElementById('grade-main').content.cloneNode(true));
  document.querySelector('footer').prepend(shell.getElementById('grade-credits').content.cloneNode(true));
  document.body.append(shell.getElementById('grade-dialogs').content.cloneNode(true));
  $('grade-title').textContent = '漢検4級 模擬テスト';
  $('grade-scope').textContent = '全3回・各60分／200点。公式過去問の転載ではなく、このアプリの独自問題です。';
  document.querySelector('.practice-card').hidden = true;
  document.querySelector('.mock-card h2').textContent = '模試を選ぶ';
  const format = $('mock-format');
  format.labels[0].firstChild.data = '受ける回';
  format.replaceChildren(...papers.map(paper=>new Option(paper.label,paper.id)));
  document.querySelector('.mock-card p:nth-of-type(2)').textContent = '途中でホームに戻っても、入力した解答から再開できます。';
  $('start-mock').textContent = '模試を始める';
  $('kana-mode').querySelector('option[value="auto"]').remove();
  $('kana-mode').querySelector('option[value="choice"]').remove();
  const outline = $('exam-outline').closest('details');
  outline.querySelector('summary').textContent = '模試の構成';
  outline.querySelector('p').textContent = '2026年度第1回A・第2回Vの構成を参照した独自問題です。';
  const bank = {
    kankenGrade:grade.id,title:$('grade-title').textContent,
    // Keep replaced questions addressable by ID for saved answers and past results.
    questions:[...grade4Questions,...papers.flatMap(paper=>paper.questions),
      ...firstGrade4Previous,...secondGrade4Previous,...thirdGrade4Previous],sections,
    defaultKanaMode:'handwriting', timeLimitMinutes:grade.paper.timeLimitMinutes,
    maxScore:grade.paper.maxScore,passScore:Math.round(grade.paper.maxScore*grade.paper.passPercent/100),
  };
  startKanken(bank,curriculum,{prototype:{
    grade,paths,newCharacters:added,judgeWriting:judgeGrade4Writing,acceptedForms:{},
    papers:new Map(papers.map(paper=>[paper.id,paper])),
  }});
} catch (error) {
  $('boot').textContent = '問題を読み込めませんでした。ページを開き直してください。';
  console.error(error);
}
