import {startKanken} from '../kanken/shared/kanken-app.mjs?v=grade4-release-1';
import {upperGradeFormats,upperGradeScope} from '../kanken/upper-grade-formats.mjs';
import {grade4Questions} from './grade4-questions.mjs';
import {judgeGrade4Writing} from './grade4-writing.mjs';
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
  const [markup,curriculum,allocation,references] = await Promise.all([
    download('../kanken/grade-page.html?v=20261218-2','text'),
    download('../data/curriculum.json'),
    download('../kanken/data/upper-allocation.json'),
    download('./data/kanjivg-paths.json'),
  ]);
  const grade = upperGradeFormats[document.body.dataset.kankenGrade];
  const {added,characters} = upperGradeScope(grade.id,allocation,new Set(Object.keys(curriculum.glyphs)));
  const paths = char => curriculum.glyphs[char]?.paths || references[char] || [];
  validateGrade4Questions(grade4Questions,characters,paths);

  const shell = new DOMParser().parseFromString(markup,'text/html');
  document.querySelector('main').replaceChildren(shell.getElementById('grade-main').content.cloneNode(true));
  document.querySelector('footer').prepend(shell.getElementById('grade-credits').content.cloneNode(true));
  document.body.append(shell.getElementById('grade-dialogs').content.cloneNode(true));
  $('grade-title').textContent = '漢検'+grade.label+'・練習版';
  $('grade-scope').textContent = grade4Questions.length+'問（読み30・書き取り30・四字熟語8）。このアプリの独自問題です。';
  document.querySelector('.mock-card').hidden = true;
  $('count').closest('label').hidden = true;
  $('unit').labels[0].firstChild.data = '練習セット';
  document.querySelector('.practice-card h2').textContent = '分野別の練習';
  $('section').labels[0].firstChild.data = '分野';
  $('start-practice').textContent = '練習を始める';
  $('kana-mode').querySelector('option[value="auto"]').remove();
  $('kana-mode').querySelector('option[value="choice"]').remove();
  const outline = $('exam-outline').closest('details');
  outline.querySelector('summary').textContent = '公式の出題範囲';
  outline.querySelector('p').textContent = grade.paper.source+'を参照。4級・練習版では読み・書き取り・四字熟語を練習できます。';
  const bank = {
    kankenGrade:grade.id, title:$('grade-title').textContent, questions:grade4Questions,
    sections:grade.practiceSections.map((section,index) => ({...section,sectionNo:index+1})),
    defaultKanaMode:'keyboard', timeLimitMinutes:grade.paper.timeLimitMinutes, maxScore:grade.paper.maxScore,
  };
  startKanken(bank,curriculum,{prototype:{
    grade, paths, newCharacters:added, judgeWriting:judgeGrade4Writing, acceptedForms:{}, formatPrompt,
  }});
} catch (error) {
  $('boot').textContent = '問題を読み込めませんでした。ページを開き直してください。';
  console.error(error);
}
