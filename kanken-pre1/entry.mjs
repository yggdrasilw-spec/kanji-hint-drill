import {startKanken} from '../kanken/shared/kanken-app.mjs?v=remaining-review';
import {studiedCharacters} from './studied-characters.mjs';
import {confirmWriting} from './writing-policy.mjs';
const $ = id => document.getElementById(id);
const mock = document.body.hasAttribute('data-pre1-mock');
async function load(path,type='json',options) {
  const response=await fetch(new URL(path,import.meta.url),options);
  if (!response.ok) throw Error(path);
  return response[type]();
}
function formatPrompt(root) {
  for (const clue of root.querySelectorAll('.shared-exam-clue')) {
    if (clue.childElementCount || !clue.textContent.includes('　・　')) continue;
    clue.replaceChildren(...clue.textContent.split('　・　').map(text=>{
      const span=document.createElement('span');
      span.textContent=text;
      return span;
    }));
  }
}
try {
  const [bank,guideLoader,markup,curriculum,extra,pre2,grade2,reviewBank]=await Promise.all([
    mock ? import('./mock-questions.mjs?v=fixed-spelling-2') : import('./questions.mjs?v=radical-name-review'),
    mock ? null : import('./practice-guide-loader.mjs'),
    load('../kanken/grade-page.html','text'),load('../data/curriculum.json'),load('./data/paths.json'),
    load('../kanken-pre2/data/paths.json'),load('../kanken2/data/paths.json'),
    mock ? null : import('./practice-linked-review.mjs?v=linked-literacy'),
  ]);
  const {mockPapers,mockSections,practiceSections}=bank;
  const repeat = mock ? [] : await import('../kanken/shared/fixed-review-practice.mjs?v=remaining-review').then(module=>module.fixedReviewWithPhrases('pre1'));
  const practiceItems = mock ? [] : [...bank.practiceItems,...reviewBank.linkedReviewPractice,...repeat];
  const mockItems=mockPapers.flatMap(paper=>paper.questions);
  const outlineSections = [...mockSections.slice(0,9).map(section=>({...section,count:section.mockCount,points:section.pointsPerQuestion})),
    {id:'article-write',title:'文章題（書き取り5・読み10）',count:15,totalPoints:20}];
  const loadPracticePaths=guideLoader?.createPracticeGuideLoader([
    './data/rare-paths.json',
    './data/nonstandard-paths.json',
    './data/format-paths.json',
    './data/balanced-paths.json',
    './data/cross-paths.json',
    './data/meaning-paths.json',
    './data/contextual-paths.json',
    './data/register-paths.json',
    './data/reinforcement-paths.json',
    './data/applied-paths.json',
    './data/readwrite-paths.json',
    './data/literate-paths.json',
    './data/balanced-coverage-paths.json',
    './data/usage-paths.json',
    './data/practical-paths.json',
    './data/varied-paths.json',
    './data/breadth2-paths.json',
    './data/range-paths.json',
    './data/diverse-paths.json',
    './data/depth2-paths.json',
    './data/fluency-paths.json',
    './data/applied2-paths.json',
    './data/literacy-paths.json',
    './data/field-paths.json',
    './data/context2-paths.json',
    './data/transfer-paths.json',
    './data/horizon-paths.json',
    './data/reach-paths.json',
    './data/depth3-paths.json',
    './data/nuance-paths.json',
    './data/application-paths.json',
    './data/paired2-paths.json',
    './data/depth4-paths.json',
    './data/formats2-paths.json',
    './data/context3-paths.json',
    './data/forms3-paths.json',
    './data/usage2-paths.json',
    './data/lexical3-paths.json',
    './data/practice4-paths.json',
    './data/mastery-paths.json',
    './data/breadth3-paths.json',
    './data/precision-paths.json',
    './data/literacy2-paths.json',
    './data/breadth4-paths.json',
    './data/depth5-paths.json',
    './data/extension-paths.json',
    './data/lexical4-paths.json',
    './data/context4-paths.json',
    './data/precision2-paths.json',
    './data/consolidation-paths.json',
    './data/variety2-paths.json','./data/field2-paths.json',
    './data/craft-paths.json',
    './data/botany-paths.json',
    './data/varied3-paths.json',
    './data/repair-paths.json',
    './data/balance3-paths.json',
    './data/paired3-paths.json',
    './data/coverage4-paths.json',
    './data/coverage5-paths.json',
    './data/coverage6-paths.json',
    './data/coverage7-paths.json',
    './data/coverage8-paths.json',
    './data/coverage9-paths.json',
    './data/coverage10-paths.json',
    './data/coverage11-paths.json',
    './data/coverage12-paths.json',
    './data/coverage13-paths.json',
    './data/coverage14-paths.json',
    './data/coverage15-paths.json',
    './data/scope-review-paths.json',
  ],path=>load(path,'json',{signal:AbortSignal.timeout(3500)}),
  path=>load(path,'json',{cache:'reload',signal:AbortSignal.timeout(3500)}));
  const shell=new DOMParser().parseFromString(markup,'text/html');
  const clone=id=>shell.getElementById(id).content.cloneNode(true);
  document.querySelector('main').replaceChildren(clone('grade-main'));
  document.querySelector('footer').prepend(clone('grade-credits'));
  document.body.append(clone('grade-dialogs'));
  $('grade-title').textContent=mock?'漢検準1級　模試':'漢検準1級　練習';
  $('grade-scope').textContent=mock?'2026年度の公式例を参考にした独自模試'+mockPapers.length+'回。':
    '読み、書き取り、四字熟語、故事・ことわざなどの練習'+practiceItems.length+'問。';
  const notice=document.createElement('p');
  notice.className='pre1-notice';
  notice.textContent='手書きは結果画面の解答例で自己確認します。保留中の欄は正解率に含まれません。';
  $('grade-scope').after(notice);
  const outline=$('exam-outline').closest('details');
  outline.querySelector('summary').textContent=mock?'模試の構成':'この練習の範囲';
  outline.querySelector('p').textContent=mock?'大問10・130採点欄。文章題は書き取りと読みから成ります。':
    'この試作の題材に限ります。公式の標準字体・許容字体の全件は未照合です。';
  $('kana-mode').querySelectorAll('option:not([value="keyboard"])').forEach(option=>option.remove());
  $('leave-play').textContent='ホームへ';
  $('jump').textContent='問題一覧';
  $('submit').textContent='提出する';
  $('start-weak').textContent='間違えた問題を解き直す';
  if(mock) {
    document.querySelector('.practice-card').hidden=true;
    document.querySelector('.mock-card h2').textContent='模試を始める';
    $('mock-format').replaceChildren(...mockPapers.map(paper=>new Option(paper.label,paper.id)));
    $('start-mock').textContent='模試を始める';
  } else {
    document.querySelector('.mock-card').hidden=true;
    document.querySelector('.practice-card h2').textContent='分野別の練習';
    $('section').labels[0].firstChild.data='分野';
    $('unit').labels[0].firstChild.data='セット';
    $('count').closest('label').hidden=true;
    $('start-practice').textContent='練習を始める';
  }
  startKanken({
    kankenGrade:'pre1',title:$('grade-title').textContent,
    questions:mock?[...mockItems,...bank.pre1Previous]:practiceItems,sections:mock?mockSections:practiceSections,
    timeLimitMinutes:60,maxScore:200,passScore:160,defaultKanaMode:'keyboard',
  },curriculum,{prototype:{
    grade:{id:'pre1',label:'準1級',paper:{timeLimitMinutes:60,maxScore:200,sections:outlineSections}},
    newCharacters:[...studiedCharacters],newCharacterLabel:'この試作で扱う漢字',priorCharacterLabel:'その他の漢字',
    paths:char=>curriculum.glyphs[char]?.paths||extra[char]||grade2[char]||pre2[char]||[],
    loadPaths:loadPracticePaths,
    keepLastMockResult:true,trackReviewedProgress:true,judgeWriting:confirmWriting,loadWritingRecognizer:false,acceptedForms:{},
    papers:mock?new Map(mockPapers.map(paper=>[paper.id,paper])):undefined,formatPrompt,
  }});
  if (mock) {
    $('mock-details').textContent='130採点欄・60分・200点';
  } else {
    const summaries = practiceSections.map(section => {
      const item = document.createElement('li');
      const count = practiceItems.filter(question => question.sectionId === section.id).length;
      item.textContent = section.title+' '+count+'問';
      return item;
    });
    $('exam-outline').replaceChildren(...summaries);
  }
} catch (error) {
  console.error(error);
  const message=document.createElement('p');
  message.role='alert';
  message.textContent='問題を読み込めませんでした。ページを開き直してください。';
  document.querySelector('main').replaceChildren(message);
}
