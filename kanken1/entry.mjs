import {startKanken} from '../kanken/shared/kanken-app.mjs?v=grade1-lazy-sets-1';
import {confirmWriting} from '../kanken-pre1/writing-policy.mjs';
import {sections} from './build.mjs';
import {counterpartTarget} from './practice-review.mjs';

const $ = id => document.getElementById(id);
const articleSetLabels = ['基本セット','岬の観測と山村の聞き書き','楽器の修理と冬の輸送','蔵書と寺の庭'];
const formatSetLabels = {
  relations: ['基本セット','態度と記憶','状態と心の動き','気質と社会'],
  'article-write': articleSetLabels,
  'article-read': articleSetLabels,
  'idiom-meaning': ['基本セット','人への態度','知識と見聞','危機と状況','行動と心構え'],
  'word-choice': ['基本セット','言葉と文書','人と心の動き','動きと状況','補いと改め'],
  ateji: ['基本セット','水辺の生き物と海の語','野山・庭の植物','陸の生き物と暮らしの語'],
  proverbs: ['基本セット','人と交わり','判断と行動','学びと心構え'],
};
const mock = document.body.hasAttribute('data-kanken1-mock');
const full = document.body.hasAttribute('data-kanken1-full');
const number = Number(document.body.dataset.kanken1Full) || 1;
let loader;
const loadPractice = () => loader ??= import('./practice-loader.mjs?v=essay-relations-1')
  .then(({createPracticeLoader})=>createPracticeLoader()).catch(error=>{
    loader = undefined;
    throw error;
  });
try {
  const [content,markup] = await Promise.all([
    number === 3 ? import('./full3-bank.mjs') : number === 2 ? import('./full2-bank.mjs') : full ? import('./full-bank.mjs') : mock ? import('./mock-bank.mjs') : loadPractice(),
    fetch(new URL('../kanken/grade-page.html',import.meta.url)).then(response=>{
      if (!response.ok) throw Error('問題画面を読み込めませんでした。');
      return response.text();
    }),
  ]);
  const practice = mock ? undefined : content;
  const bank = mock ? content : {questions:[]};
  const shell = new DOMParser().parseFromString(markup,'text/html');
  const clone = id => shell.getElementById(id).content.cloneNode(true);
  document.querySelector('main').replaceChildren(clone('grade-main'));
  document.querySelector('footer').append(clone('grade-credits'));
  document.body.append(clone('grade-dialogs'));

  const paper = mock ? {
    id:full ? 'k1-full-mock-'+number : 'k1-preview-mock-1',
    label:full ? '完全形式模試・第'+number+'回' : '試作短縮模試・第1回',questions:bank.questions,
  } : undefined;
  const listed = mock && !full
    ? [...new Set(bank.questions.map(question=>question.sectionId))]
        .map(id=>sections.find(section=>section.id===id))
    : sections;
  const counts = listed.map((section,index)=>({
    ...section,sectionNo:mock && !full ? index+1 : section.sectionNo,
    mockCount:practice ? practice.total(section.id) : bank.questions.filter(question=>question.sectionId===section.id)
      .reduce((sum,question)=>sum+(question.items?.length || 1),0),
  }));
  const maxScore = counts.reduce((sum,section)=>sum+section.mockCount*section.pointsPerQuestion,0);
  const timeLimitMinutes = full ? 60 : 25;
  const title = full ? '漢検1級 完全形式模試 第'+number+'回' : mock ? '漢検1級 試作短縮模試' : '漢検1級 試作練習';
  $('grade-title').textContent = title;
  $('grade-scope').textContent = full ? '公開例の配点に合わせた独自模試です。得点は目安で、公式の合否は判定しません。' : mock
    ? '独自問題の短縮版です。得点はこのセット内の参考点です。本番の合否判定には使えません。'
    : '公開例の9区分を、独自問題で分野別に練習できます。読み・書きの「一字の読み書き」「1級固有語彙」は、同じ番号のセットで同じ字や語を両方の技能で練習できます。';
  const notice = document.createElement('p');
  notice.textContent = '手書きは提出後に解答例で自己確認します。手書き認識では細かな字形と許容字体を判別できません。未照合の字体は自動採点せず、迷った欄は保留できます。';
  $('grade-scope').after(notice);
  const outline = $('exam-outline').closest('details');
  outline.querySelector('summary').textContent = full ? '完全形式模試の構成' : mock ? '短縮模試の構成' : 'この練習の範囲';
  const outlineNote = outline.querySelector('p');
  outlineNote.textContent = mock ? '練習とは別の問題です。2回目以降は同じ問題に再挑戦できます。' : '分野ごとに収録欄数と、2026年度第1回の公開例の欄数を表示します。';
  $('kana-mode').querySelectorAll('option:not([value="keyboard"])').forEach(option=>option.remove());
  $('leave-play').textContent = 'ホームへ';
  $('jump').textContent = '問題一覧';
  $('submit').textContent = '提出する';
  $('start-weak').textContent = '間違えた問題を解き直す';
  document.querySelector(mock ? '.practice-card' : '.mock-card').hidden = true;
  if (mock) {
    document.querySelector('.mock-card h2').textContent = full ? '完全形式模試' : '試作短縮模試';
    document.querySelector('.mock-card p:not([id])').textContent = full ? '第'+number+'回の問題です。中断・成績は回ごとに保存されます。' : '再挑戦では同じ問題が出ます。';
    $('mock-format').replaceChildren(new Option(paper.label,paper.id));
    $('start-mock').textContent = full ? '完全形式模試を始める' : '短縮模試を始める';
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
    loadWritingRecognizer:false,acceptedForms:{},printFixedMock:full,countPracticeParts:true,
    storageGrade:number > 1 ? '1-full-'+number : full ? '1-full' : undefined,
    lazyPractice:practice,
    mockReview:full ? async (question,recent)=>(await loadPractice()).followup(question,recent) : undefined,
    characterReview:full || !mock ? question=>{
      const target=counterpartTarget(question);
      return target && {...target,load:async ()=>(await loadPractice()).counterpart(target)};
    } : undefined,
    practiceSetLabel:(set,section)=>formatSetLabels[section]?.[set-1] ?? (section==='four-kanji' ? (set===2 ? '読みの候補から二字補充' : '意味を手がかりに二字補充') : set>=13 ? '1級固有語彙 '+(set-12) : set>1 ? '一字の読み書き '+(set-1) : '基本セット'),
    practiceReview:practice && ((question,recent)=>practice.followup(question,recent)),
    papers:paper ? new Map([[paper.id,paper]]) : undefined,
  }});
  if (mock) {
    $('mock-details').textContent = counts.reduce((sum,section)=>sum+section.mockCount,0)+'採点欄・'+timeLimitMinutes+'分・'+maxScore+'点';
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
