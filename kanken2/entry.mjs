import {startKanken} from '../kanken/shared/kanken-app.mjs?v=remaining-review';
import {judgeGrade4Writing as judgeWriting} from '../kanken4/grade4-writing.mjs';
import {grade2,mockSections,practiceSections} from './format.mjs';
import {practiceItems as regularPractice} from './practice.mjs?v=direct-finish';
import {grade2Previous,papers} from './papers.mjs?v=fixed-spelling-2';

const $ = id => document.getElementById(id);
async function load(path,kind = 'json') {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw Error(path);
  return response[kind]();
}

function layoutKanaBank(root) {
  const clue = root.querySelector('.shared-exam-clue');
  if (!clue) return;
  clue.replaceChildren(...clue.textContent.split('　・　').map(reading => {
    const option = document.createElement('span');
    option.textContent = reading;
    return option;
  }));
}

try {
  const mock = document.body.hasAttribute('data-grade2-mock');
  const linkedPractice = mock ? [] : (await import('../kanken/shared/linked-literacy-practice.mjs')).grade2LinkedPractice;
  const repeat = mock ? [] : await import('../kanken/shared/fixed-review-practice.mjs?v=remaining-review').then(module=>module.fixedReviewWithPhrases('2'));
  const practiceItems = mock ? [] : [...regularPractice,...linkedPractice,...repeat];
  const [markup,curriculum,upper,grade3,pre2,allocation,references,pre2Paths,reviewPaths] = await Promise.all([
    load('../kanken/grade-page.html','text'),load('../data/curriculum.json'),
    load('../kanken/data/upper-allocation.json'),load('../kanken3/data/allocation.json'),
    load('../kanken-pre2/data/allocation.json'),load('./data/allocation.json'),load('./data/paths.json'),
    load('../kanken-pre2/data/paths.json'),
    mock ? {} : load('../kanken-pre2/data/coverage-round-paths.json?v=coverage-round-5'),
  ]);
  const added = [...allocation];
  const shell = new DOMParser().parseFromString(markup,'text/html');
  const content = id => shell.getElementById(id).content.cloneNode(true);
  document.querySelector('main').replaceChildren(content('grade-main'));
  document.querySelector('footer').prepend(content('grade-credits'));
  document.body.append(content('grade-dialogs'));

  $('grade-title').textContent = mock ? '漢検2級 模擬テスト' : '漢検2級 練習';
  $('grade-scope').textContent = mock ? '公式の過去問題を参考に構成したオリジナル模試です。' :
    `高校卒業・大学・一般程度。2級の新出漢字と既習漢字を練習するオリジナル問題 ${practiceItems.reduce((n,q)=>n+(q.items?.length || 1),0)}問。`;
  $('kana-mode').querySelectorAll('[value="auto"],[value="choice"]').forEach(option=>option.remove());
  $('kana-mode').querySelector('[value="handwriting"]').textContent = '手書き';
  $('leave-play').textContent = 'ホームへ';
  $('jump').textContent = '問題一覧';
  $('submit').textContent = '提出する';
  $('discard-mock').textContent = '中断した模試を削除';
  document.querySelector('.weak-card h2').textContent = '間違えた問題';
  $('start-weak').textContent = '解き直す';
  document.querySelector('.records h2').textContent = '学習記録';

  const outline = $('exam-outline').closest('details');
  outline.querySelector('summary').textContent = mock ? '模試の構成' : '2級の出題範囲';
  outline.querySelector('p').textContent = mock ?
    '2026年度第1回Aの構成。得点の目安は160点です。' :
    '対象漢字は2,136字、うち2級の新出漢字は185字です。部首が出題される回もあります。';

  if (mock) {
    document.querySelector('.practice-card').hidden = true;
    document.querySelector('.mock-card h2').textContent = '模試を選ぶ';
    const format = $('mock-format');
    format.labels[0].firstChild.data = '受ける回';
    format.replaceChildren(...papers.map(paper=>new Option(paper.label,paper.id)));
    document.querySelector('.mock-card p:nth-of-type(2)').textContent =
      '「ホームへ」で中断すると解答と残り時間を保存します。画面を閉じるだけの場合は時計が進みます。';
    const scoring = document.createElement('p');
    scoring.textContent = '手書きで判定を確認する欄は仮得点です。結果画面で見直せます。';
    $('mock-details').after(scoring);
    $('start-mock').textContent = '模試を始める';
  } else {
    document.querySelector('.mock-card').hidden = true;
    $('count').closest('label').hidden = true;
    $('unit').labels[0].firstChild.data = '練習セット';
    $('section').labels[0].firstChild.data = '分野';
    document.querySelector('.practice-card h2').textContent = '分野別の練習';
    $('start-practice').textContent = '練習を始める';
    const guide = document.createElement('p');
    guide.textContent = '既習字の一字練習は、読みのセット46〜69と書き取りのセット46〜68です。音訓読み・同音同訓・誤字訂正・送り仮名にも、本番と同じ小問数のセットを用意しています。';
    $('start-practice').before(guide);
  }

  const {timeLimitMinutes,maxScore,passPercent} = grade2.paper;
  startKanken({
    kankenGrade:grade2.id,title:$('grade-title').textContent,
    questions:mock ? [...papers.flatMap(paper=>paper.questions),...grade2Previous] : practiceItems,
    sections:mock ? mockSections : practiceSections,
    defaultKanaMode:'keyboard',timeLimitMinutes,maxScore,passScore:maxScore*passPercent/100,
  },curriculum,{prototype:{
    grade:grade2,paths:char=>curriculum.glyphs[char]?.paths || references[char] || pre2Paths[char] || reviewPaths[char] || [],
    newCharacters:added,newCharacterLabel:'2級の新出漢字（準2級との差）',
    priorCharacterLabel:'準2級までに習った漢字',priorCharacterGroups:[
      {grade:'pre2',label:'準2級の新出漢字',characters:[...pre2]},
      {grade:'kanken3',label:'3級の新出漢字',characters:[...grade3]},
      {grade:'kanken4',label:'4級の新出漢字',characters:[...upper['4']]},
    ],
    keepLastMockResult:true,judgeWriting,acceptedForms:{},
    papers:mock ? new Map(papers.map(paper=>[paper.id,paper])) : undefined,formatPrompt:layoutKanaBank,
  }});
  if (mock) $('mock-details').textContent = '120問・60分・200点';
  else $('exam-outline').append(Object.assign(document.createElement('li'),{textContent:'部首（練習あり）'}));
} catch (error) {
  const message = document.createElement('p');
  message.role = 'alert';
  message.textContent = '問題を読み込めませんでした。ページを開き直してください。';
  document.querySelector('main').replaceChildren(message);
  console.error(error);
}
