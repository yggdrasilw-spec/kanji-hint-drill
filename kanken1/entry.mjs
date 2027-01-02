import {startKanken} from '../kanken/shared/kanken-app.mjs?v=grade1-format-review';
import {confirmWriting} from '../kanken-pre1/writing-policy.mjs';
import {sections} from './build.mjs';
import {nextFormatQuestion} from './practice-review.mjs';

const $ = id => document.getElementById(id);
const mock = document.body.hasAttribute('data-kanken1-mock');
try {
  const [bank,markup] = await Promise.all([
    mock ? import('./mock-bank.mjs') : import('./practice-bank.mjs'),
    fetch(new URL('../kanken/grade-page.html',import.meta.url)).then(response=>{
      if (!response.ok) throw Error('問題画面を読み込めませんでした。');
      return response.text();
    }),
  ]);
  const shell = new DOMParser().parseFromString(markup,'text/html');
  const clone = id => shell.getElementById(id).content.cloneNode(true);
  document.querySelector('main').replaceChildren(clone('grade-main'));
  document.querySelector('footer').append(clone('grade-credits'));
  document.body.append(clone('grade-dialogs'));

  const paper = mock ? {
    id:'k1-preview-mock-1',label:'試作短縮模試・第1回',questions:bank.questions,
  } : undefined;
  const listed = mock
    ? [...new Set(bank.questions.map(question=>question.sectionId))]
        .map(id=>sections.find(section=>section.id===id))
    : sections;
  const counts = listed.map((section,index)=>({
    ...section,sectionNo:mock ? index+1 : section.sectionNo,
    mockCount:bank.questions.filter(question=>question.sectionId===section.id)
      .reduce((sum,question)=>sum+(question.items?.length || 1),0),
  }));
  const maxScore = counts.reduce((sum,section)=>sum+section.mockCount*section.pointsPerQuestion,0);
  const timeLimitMinutes = 25;
  const title = mock ? '漢検1級 試作短縮模試' : '漢検1級 試作練習';
  $('grade-title').textContent = title;
  $('grade-scope').textContent = mock
    ? '独自問題の短縮版です。得点はこのセット内の参考点です。本番の合否判定には使えません。'
    : '公開例の9区分を、独自問題で分野別に練習できます。';
  const notice = document.createElement('p');
  notice.textContent = '手書きは提出後に解答例で自己確認します。許容字体の全面照合と筆順例は準備中です。';
  $('grade-scope').after(notice);
  const outline = $('exam-outline').closest('details');
  outline.querySelector('summary').textContent = mock ? '短縮模試の構成' : 'この練習の範囲';
  const outlineNote = outline.querySelector('p');
  outlineNote.textContent = mock ? '練習とは別の問題です。2回目以降は同じ問題に再挑戦できます。' : '分野ごとに収録欄数と、2026年度第1回の公開例の欄数を表示します。';
  $('kana-mode').querySelectorAll('option:not([value="keyboard"])').forEach(option=>option.remove());
  $('leave-play').textContent = 'ホームへ';
  $('jump').textContent = '問題一覧';
  $('submit').textContent = '提出する';
  $('start-weak').textContent = '間違えた問題を解き直す';
  document.querySelector(mock ? '.practice-card' : '.mock-card').hidden = true;
  if (mock) {
    document.querySelector('.mock-card h2').textContent = '試作短縮模試';
    document.querySelector('.mock-card p:not([id])').textContent = '全1回。再挑戦では同じ問題が出ます。';
    $('mock-format').replaceChildren(new Option(paper.label,paper.id));
    $('start-mock').textContent = '短縮模試を始める';
  } else {
    document.querySelector('.practice-card h2').textContent = '分野別の練習';
    $('section').labels[0].firstChild.data = '分野';
    $('unit').labels[0].firstChild.data = 'セット';
    $('count').closest('label').hidden = true;
    $('start-practice').textContent = '練習を始める';
  }

  startKanken({
    kankenGrade:'1',title,questions:bank.questions,sections:counts,
    timeLimitMinutes,maxScore,defaultKanaMode:'keyboard',
  },{grades:[],glyphs:{}},{prototype:{
    grade:{id:'1',label:'1級',paper:{sections:counts.map(section=>({
      ...section,count:section.mockCount,points:section.pointsPerQuestion,
    }))}},
    newCharacters:[],newCharacterLabel:'試作で扱う漢字',priorCharacterGroups:[],paths:()=>[],
    keepLastMockResult:true,trackReviewedProgress:true,judgeWriting:confirmWriting,
    loadWritingRecognizer:false,acceptedForms:{},printFixedMock:false,countPracticeParts:true,
    practiceReview:mock ? undefined : question=>nextFormatQuestion(question,bank.questions),
    papers:paper ? new Map([[paper.id,paper]]) : undefined,
  }});
  if (mock) {
    $('mock-details').textContent = bank.questions.length+'採点欄・'+timeLimitMinutes+'分・'+maxScore+'点';
  } else {
    $('exam-outline').replaceChildren(...counts.map(section=>{
      const item = document.createElement('li');
      item.textContent = section.title+' '+section.mockCount+'欄（公開例 '+section.officialCount+'欄）';
      return item;
    }));
  }
} catch (error) {
  console.error(error);
  const message = document.createElement('p');
  message.role = 'alert';
  message.textContent = '問題を読み込めませんでした。ページを開き直してください。';
  document.querySelector('main').replaceChildren(message);
}
