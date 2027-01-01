import {startKanken} from '../kanken/shared/kanken-app.mjs?v=compound-writing-review';
import {judgeGrade4Writing as judgeWriting} from '../kanken4/grade4-writing.mjs';
import {grade3,grade3Scope,mockSections,practiceSections} from './format.mjs?v=practice-idiom-radical';
import {firstGrade3Paper,grade3Practice,grade3PracticeBatches} from './questions.mjs';
import {grade3PracticeExpansion} from './practice-expansion.mjs';
import {secondGrade3Paper} from './paper2.mjs';

const $ = id => document.getElementById(id);
const fetchFromHere = async (path,format = 'json') => {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw Error('教材データを読み込めませんでした。');
  return response[format]();
};

function layoutKanaBank(root) {
  const clue = root.querySelector('.shared-exam-clue');
  if (!clue) return;
  const readingChoices = clue.textContent.split('　・　');
  clue.replaceChildren(...readingChoices.map(reading => {
    const option = document.createElement('span');
    option.textContent = reading;
    return option;
  }));
}

try {
  const mockPage = document.body.hasAttribute('data-grade3-mock');
  const [markup,curriculum,prior,allocation,references,secondReferences,practiceReferences,thirdReferences,thirdPaper] = await Promise.all([
    fetchFromHere('../kanken/grade-page.html?v=20261218-2','text'),
    fetchFromHere('../data/curriculum.json'),
    fetchFromHere('../kanken/data/upper-allocation.json'),
    fetchFromHere('./data/allocation.json'),
    fetchFromHere('./data/kanjivg-paths.json'),
    mockPage ? fetchFromHere('./data/kanjivg-paper2-paths.json') : {},
    mockPage ? {} : fetchFromHere('./data/kanjivg-practice-expansion-paths.json?v=practice-word-relations'),
    mockPage ? fetchFromHere('./data/kanjivg-paper3-paths.json') : {},
    mockPage ? import('./paper3.mjs') : null,
  ]);
  const {added} = grade3Scope(Object.keys(curriculum.glyphs),prior['4'],allocation);
  const paths = char => curriculum.glyphs[char]?.paths || references[char] || secondReferences[char] || practiceReferences[char] || thirdReferences[char] || [];
  const practiceBank = [...grade3Practice,...grade3PracticeExpansion];
  const availablePapers = mockPage ? [firstGrade3Paper,secondGrade3Paper,thirdPaper.thirdGrade3Paper] : [];
  const shell = new DOMParser().parseFromString(markup,'text/html');
  document.querySelector('main').replaceChildren(shell.getElementById('grade-main').content.cloneNode(true));
  document.querySelector('footer').prepend(shell.getElementById('grade-credits').content.cloneNode(true));
  document.body.append(shell.getElementById('grade-dialogs').content.cloneNode(true));
  const [coverageReferences,coverageItems,formatItems,extraItems,examDepthItems,idiomRadicalItems,wordRelationItems,reviewRadicals,singleLiteracy,directReading] = mockPage ? [{},[],[],[],[],[],[],[],[],[]] : await Promise.all([
    fetchFromHere('./data/kanjivg-practice-coverage-paths.json'),
    import('./practice-coverage.mjs?v=linked-review').then(({grade3PracticeCoverage,grade3ReviewReading})=>[...grade3PracticeCoverage,...grade3ReviewReading]),
    import('./practice-formats.mjs').then(module=>module.grade3PracticeFormats),
    import('./practice-extra.mjs').then(module=>module.grade3PracticeExtra),
    import('./practice-exam-depth.mjs').then(module=>module.grade3PracticeExamDepth),
    import('./practice-idiom-radical.mjs').then(module=>module.grade3PracticeIdiomRadical),
    import('./practice-word-relations.mjs').then(module=>module.grade3PracticeWordRelations),
    import('../kanken/shared/linked-radical-practice.mjs').then(module=>module.radicalReviewPractice('3')),
    import('./practice-single-writing.mjs').then(({grade3SingleWriting,grade3SingleReading})=>[...grade3SingleWriting,...grade3SingleReading]),
    import('./practice-direct-reading.mjs').then(module=>module.grade3DirectReading),
  ]);
  const repeat = mockPage ? [] : await import('../kanken/shared/fixed-review-practice.mjs?v=compound-writing-review').then(module=>module.fixedReviewWithPhrases('3'));
  const practiceItems = [...practiceBank,...coverageItems,...formatItems,...extraItems,...examDepthItems,...idiomRadicalItems,...wordRelationItems,...reviewRadicals,...singleLiteracy,...directReading,...repeat];
  $('grade-title').textContent = mockPage ? '漢検3級 模擬テスト' : '漢検3級 練習';
  $('grade-scope').textContent = mockPage ? '2026年度の出題形式で解く、このアプリの独自問題です。' :
    `中学校卒業程度。3級の新出漢字を中心にした独自問題 ${practiceItems.reduce((n,q)=>n+(q.items?.length || 1),0)}小問。`;
  $('kana-mode').querySelectorAll('[value="auto"],[value="choice"]').forEach(option => option.remove());
  $('kana-mode').querySelector('[value="handwriting"]').textContent = '手書き';
  $('leave-play').textContent = 'ホームへ';
  $('jump').textContent = '問題一覧';
  $('submit').textContent = '提出する';
  $('discard-mock').textContent = '中断した模試を削除';
  document.querySelector('.weak-card h2').textContent = '間違えた問題';
  $('start-weak').textContent = '解き直す';
  document.querySelector('.records h2').textContent = '学習記録';
  const outline = $('exam-outline').closest('details');
  outline.querySelector('summary').textContent = mockPage ? '模試の構成' : '3級の出題範囲';
  outline.querySelector('p').textContent = mockPage ?
    '日本漢字能力検定協会の2026年度第1回Aに合わせた構成です。得点の目安は140点です。' :
    '対象漢字は1,623字です。分野とセットを選んで練習できます。';

  if (mockPage) {
    document.querySelector('.practice-card').hidden = true;
    document.querySelector('.mock-card h2').textContent = '模試を選ぶ';
    const format = $('mock-format');
    format.labels[0].firstChild.data = '受ける回';
    format.replaceChildren(...availablePapers.map(paper => new Option(paper.label,paper.id)));
    document.querySelector('.mock-card p:nth-of-type(2)').textContent =
      '「ホームへ」で中断すると、解答と残り時間を保存します。画面を閉じるだけの場合は時計が進みます。';
    $('start-mock').textContent = '模試を始める';
  } else {
    document.querySelector('.mock-card').hidden = true;
    $('count').closest('label').hidden = true;
    $('unit').labels[0].firstChild.data = '練習セット';
    $('section').labels[0].firstChild.data = '分野';
    document.querySelector('.practice-card h2').textContent = '分野別の練習';
    $('start-practice').textContent = '練習を始める';
  }
  const {paper} = grade3;
  const bank = {
    kankenGrade:3,title:$('grade-title').textContent,questions:mockPage ? availablePapers.flatMap(paper => paper.questions) : practiceItems,
    sections:mockPage ? mockSections : practiceSections,
    defaultKanaMode:'keyboard',timeLimitMinutes:paper.timeLimitMinutes,maxScore:paper.maxScore,
    passScore:paper.maxScore*paper.passPercent/100,
  };
  const papers = mockPage ? new Map(availablePapers.map(paper => [paper.id,paper])) : undefined;
  startKanken(bank,curriculum,{prototype:{
    grade:grade3,paths:char=>coverageReferences[char] || paths(char),newCharacters:added,
    newCharacterLabel:'3級の新出漢字（4級との差）',priorCharacterLabel:'4級までに習った漢字',
    priorCharacterGroups:[{grade:'4',label:'4級',characters:[...prior['4']]}],
    judgeWriting,acceptedForms:{},papers,formatPrompt:layoutKanaBank,countPracticeParts:!mockPage,
    practiceBatches:grade3PracticeBatches,
  }});
  if (mockPage) $('mock-details').textContent = '120問・60分・200点';
} catch (error) {
  const message = document.createElement('p');
  message.role = 'alert';
  message.textContent = '問題を読み込めませんでした。ページを開き直してください。';
  document.querySelector('main').replaceChildren(message);
  console.error(error);
}
