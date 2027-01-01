import {startKanken} from '../kanken/shared/kanken-app.mjs?v=compound-writing-review';
import {radicalReviewPractice} from '../kanken/shared/linked-radical-practice.mjs';
import {upperGradeFormats,upperGradeScope} from '../kanken/upper-grade-formats.mjs';
import {grade4Questions} from './grade4-questions.mjs';
import {practiceSets4To6} from './grade4-practice-sets-4-6.mjs';
import {practiceSets7To10} from './grade4-practice-sets-7-10.mjs';
import {practiceSets11To17} from './grade4-practice-sets-11-17.mjs';
import {practiceSets18To24} from './grade4-practice-sets-18-24.mjs';
import {practiceSets25To30} from './grade4-practice-sets-25-30.mjs';
import {practiceSets31To35} from './grade4-practice-sets-31-35.mjs';
import {practiceSets36To43} from './grade4-practice-sets-36-43.mjs';
import {finishingPracticeSets,lastPracticeSet} from './grade4-practice-finish.mjs';
import {grade4SelectionPractice} from './grade4-practice-selection.mjs';
import {judgeGrade4Writing} from './grade4-writing.mjs';
import {grade4PracticeFormats} from './grade4-practice-formats.mjs';
import {grade4PracticeExtra} from './grade4-practice-extra.mjs';
import {grade4PracticeFull} from './grade4-practice-full.mjs';
import {grade4PracticeExamDepth,grade4PracticeBatches} from './grade4-practice-exam-depth.mjs';
import {validateGrade4Questions} from './grade4-validation.mjs';

const $ = id => document.getElementById(id);

function formatPrompt(root) {
  for (const prompt of root.querySelectorAll('.prompt')) {
    const walker = document.createTreeWalker(prompt,NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const parts = node.data.split(/(?<![0-9])([0-9]{1,2})(?![0-9])/gu);
      if (parts.length === 1) continue;
      node.replaceWith(...parts.map((part,index) => {
        if (index % 2 === 0) return part;
        const digits = document.createElement('span');
        digits.className = 'prompt-digits';
        digits.textContent = part;
        return digits;
      }));
    }
  }
}
const download = async (path,format = 'json') => {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw Error('データを読み込めませんでした。');
  return response[format]();
};

try {
  const [markup,curriculum,allocation,references,expansionPaths,batch2Paths,batch3Paths,coveragePaths] = await Promise.all([
    download('../kanken/grade-page.html?v=20261218-2','text'),
    download('../data/curriculum.json'),
    download('../kanken/data/upper-allocation.json'),
    download('./data/kanjivg-paths.json'),
    download('./data/kanjivg-practice-expansion.json'),
    download('./data/kanjivg-practice-batch2.json'),
    download('./data/kanjivg-practice-batch3.json'),
    download('./data/kanjivg-practice-coverage.json'),
  ]);
  const grade = upperGradeFormats[document.body.dataset.kankenGrade];
  const {added,characters} = upperGradeScope(grade.id,allocation,new Set(Object.keys(curriculum.glyphs)));
  const paths = char => curriculum.glyphs[char]?.paths || references[char] || expansionPaths[char] || batch2Paths[char] || batch3Paths[char] || coveragePaths[char] || [];
  const repeat = await import('../kanken/shared/fixed-review-practice.mjs?v=compound-writing-review').then(module=>module.fixedReviewWithPhrases('4'));
  const questions = [...grade4Questions,...practiceSets4To6,...practiceSets7To10,...practiceSets11To17,...practiceSets18To24,...practiceSets25To30,...practiceSets31To35,...practiceSets36To43,...finishingPracticeSets,...grade4SelectionPractice,...grade4PracticeFormats,...grade4PracticeExtra,...grade4PracticeFull,...grade4PracticeExamDepth,...radicalReviewPractice('4'),...repeat];
  validateGrade4Questions(questions,characters,paths);

  const shell = new DOMParser().parseFromString(markup,'text/html');
  document.querySelector('main').replaceChildren(shell.getElementById('grade-main').content.cloneNode(true));
  document.querySelector('footer').prepend(shell.getElementById('grade-credits').content.cloneNode(true));
  document.body.append(shell.getElementById('grade-dialogs').content.cloneNode(true));
  $('grade-title').textContent = '漢検'+grade.label+'・練習版';
  const count = section => questions.filter(q=>q.sectionId===section).length;
  $('grade-scope').textContent = questions.length+'問（読み'+count('reading')+'・書き取り'+
    count('sentence-writing')+'・その他の分野'+(questions.length-count('reading')-count('sentence-writing'))+'）。このアプリの独自問題です。';
  document.querySelector('.mock-card').hidden = true;
  $('count').closest('label').hidden = true;
  $('unit').labels[0].firstChild.data = '練習セット';
  const guidance = document.createElement('p');
  guidance.textContent = '読み・書き取りのセット4〜'+lastPracticeSet+'は、新出漢字の追加練習です。';
  $('start-practice').before(guidance);
  document.querySelector('.practice-card h2').textContent = '分野別の練習';
  $('section').labels[0].firstChild.data = '分野';
  $('start-practice').textContent = '練習を始める';
  $('kana-mode').querySelector('option[value="auto"]').remove();
  $('kana-mode').querySelector('option[value="choice"]').remove();
  const outline = $('exam-outline').closest('details');
  outline.querySelector('summary').textContent = '公式の出題範囲';
  outline.querySelector('p').textContent = grade.paper.source+'の出題範囲。';
  const bank = {
    kankenGrade:grade.id, title:$('grade-title').textContent, questions,
    sections:[
      ...grade.practiceSections,
      {id:'relations',title:'対義語・類義語',instruction:'読みの候補を手がかりに、空欄の漢字を一字書きましょう。',pointsPerQuestion:1,parts:1,mockCount:0},
      {id:'correction',title:'誤字訂正',instruction:'誤った字と正しい字を順に書きましょう。',pointsPerQuestion:1,parts:1,mockCount:0},
      {id:'structure',title:'熟語の構成',instruction:'二字の意味の関係を一つ選びましょう。',pointsPerQuestion:1,parts:1,mockCount:0},
      {id:'radical-pair',title:'部首',instruction:'表示された漢字の部首を選びましょう。選択肢は部首の形、または部首名です。',pointsPerQuestion:1,parts:1,mockCount:0},
      {id:'okurigana',title:'漢字と送り仮名',instruction:'カタカナを漢字一字と送り仮名に直しましょう。',pointsPerQuestion:1,parts:1,mockCount:0},
      {id:'homophone',title:'同音・同訓異字',instruction:'下線の読みと文の意味に合う漢字を選びましょう。',pointsPerQuestion:1,parts:1,mockCount:0},
      {id:'kanji-identification',title:'漢字識別',instruction:'三つの空欄すべてに入る漢字を一字選びましょう。',pointsPerQuestion:1,parts:1,mockCount:0},
    ].map((section,index) => ({...section,sectionNo:index+1})),
    defaultKanaMode:'keyboard', timeLimitMinutes:grade.paper.timeLimitMinutes, maxScore:grade.paper.maxScore,
  };
  startKanken(bank,curriculum,{prototype:{
    grade, paths, newCharacters:added, judgeWriting:judgeGrade4Writing, acceptedForms:{}, formatPrompt,countPracticeParts:true,practiceBatches:grade4PracticeBatches,
  }});
} catch (error) {
  $('boot').textContent = '問題を読み込めませんでした。ページを開き直してください。';
  console.error(error);
}
