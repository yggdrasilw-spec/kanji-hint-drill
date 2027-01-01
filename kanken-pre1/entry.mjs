import {startKanken} from '../kanken/shared/kanken-app.mjs?v=b4-full-2';
import {practiceItems,mockPapers,practiceSections,mockSections} from './questions.mjs?v=breadth3-practice-1';
import {confirmWriting} from './writing-policy.mjs';
const $ = id => document.getElementById(id);
const mock = document.body.hasAttribute('data-pre1-mock');
const mockItems=mockPapers.flatMap(paper=>paper.questions);
const outlineSections = [...mockSections.slice(0,9).map(section=>({...section,count:section.mockCount,points:section.pointsPerQuestion})),
  {id:'article-write',title:'文章題（書き取り5・読み10）',count:15,totalPoints:20}];
async function load(path,type='json') {
  const response=await fetch(new URL(path,import.meta.url));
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
  const [markup,curriculum,extra,pre2,grade2,rare,nonstandard,formatGuides,balancedGuides,crossGuides,meaningGuides,contextualGuides,registerGuides,reinforcementGuides,appliedGuides,readwriteGuides,literateGuides,coverageGuides,usageGuides,practicalGuides,variedGuides,extendedGuides,rangeGuides,diverseGuides,depthTwoGuides,fluencyGuides,appliedTwoGuides,literacyGuides,fieldGuides,contextualTwoGuides,transferGuides,horizonGuides,reachGuides,depthThreeGuides,nuanceGuides,applicationGuides,pairedTwoGuides,depthFourGuides,formatsTwoGuides,contextThreeGuides,formsThreeGuides,usageTwoGuides,lexicalThreeGuides,practiceFourGuides,masteryGuides,breadthThreeGuides]=await Promise.all([
    load('../kanken/grade-page.html','text'),load('../data/curriculum.json'),load('./data/paths.json'),
    load('../kanken-pre2/data/paths.json'),load('../kanken2/data/paths.json'),
    mock ? Promise.resolve({}) : load('./data/rare-paths.json'),
    mock ? Promise.resolve({}) : load('./data/nonstandard-paths.json'),
    mock ? Promise.resolve({}) : load('./data/format-paths.json'),
    mock ? Promise.resolve({}) : load('./data/balanced-paths.json'),
    mock ? Promise.resolve({}) : load('./data/cross-paths.json'),
    mock ? Promise.resolve({}) : load('./data/meaning-paths.json'),
    mock ? Promise.resolve({}) : load('./data/contextual-paths.json'),
    mock ? Promise.resolve({}) : load('./data/register-paths.json'),
    mock ? Promise.resolve({}) : load('./data/reinforcement-paths.json'),
    mock ? Promise.resolve({}) : load('./data/applied-paths.json'),
    mock ? Promise.resolve({}) : load('./data/readwrite-paths.json'),
    mock ? Promise.resolve({}) : load('./data/literate-paths.json'),
    mock ? Promise.resolve({}) : load('./data/balanced-coverage-paths.json'),
    mock ? Promise.resolve({}) : load('./data/usage-paths.json'),
    mock ? Promise.resolve({}) : load('./data/practical-paths.json'),
    mock ? Promise.resolve({}) : load('./data/varied-paths.json'),
    mock ? Promise.resolve({}) : load('./data/breadth2-paths.json'),
    mock ? Promise.resolve({}) : load('./data/range-paths.json'),
    mock ? Promise.resolve({}) : load('./data/diverse-paths.json'),
    mock ? Promise.resolve({}) : load('./data/depth2-paths.json'),
    mock ? Promise.resolve({}) : load('./data/fluency-paths.json'),
    mock ? Promise.resolve({}) : load('./data/applied2-paths.json'),
    mock ? Promise.resolve({}) : load('./data/literacy-paths.json'),
    mock ? Promise.resolve({}) : load('./data/field-paths.json'),
    mock ? Promise.resolve({}) : load('./data/context2-paths.json'),
    mock ? Promise.resolve({}) : load('./data/transfer-paths.json'),
    mock ? Promise.resolve({}) : load('./data/horizon-paths.json'),
    mock ? Promise.resolve({}) : load('./data/reach-paths.json'),
    mock ? Promise.resolve({}) : load('./data/depth3-paths.json'),
    mock ? Promise.resolve({}) : load('./data/nuance-paths.json'),
    mock ? Promise.resolve({}) : load('./data/application-paths.json'),
    mock ? Promise.resolve({}) : load('./data/paired2-paths.json'),
    mock ? Promise.resolve({}) : load('./data/depth4-paths.json'),
    mock ? Promise.resolve({}) : load('./data/formats2-paths.json'),
    mock ? Promise.resolve({}) : load('./data/context3-paths.json'),
    mock ? Promise.resolve({}) : load('./data/forms3-paths.json'),
    mock ? Promise.resolve({}) : load('./data/usage2-paths.json'),
    mock ? Promise.resolve({}) : load('./data/lexical3-paths.json'),
    mock ? Promise.resolve({}) : load('./data/practice4-paths.json'),
    mock ? Promise.resolve({}) : load('./data/mastery-paths.json'),
    mock ? Promise.resolve({}) : load('./data/breadth3-paths.json'),
  ]);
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
  const letters=text=>text?.match(/\p{Unified_Ideograph}/gu) || [];
  const studied=new Set([...mockItems,...practiceItems].flatMap(q=>(q.items||[q]).flatMap(part=>[
    ...letters(part.target),...letters(part.idiomWord||part.practiceWord),...(part.type==='handwriting' ? letters(part.answer) : []),
  ])));
  startKanken({
    kankenGrade:'pre1',title:$('grade-title').textContent,
    questions:mock?mockItems:practiceItems,sections:mock?mockSections:practiceSections,
    timeLimitMinutes:60,maxScore:200,passScore:160,defaultKanaMode:'keyboard',
  },curriculum,{prototype:{
    grade:{id:'pre1',label:'準1級',paper:{timeLimitMinutes:60,maxScore:200,sections:outlineSections}},
    newCharacters:[...studied],newCharacterLabel:'この試作で扱う漢字',priorCharacterLabel:'その他の漢字',
    paths:char=>curriculum.glyphs[char]?.paths||extra[char]||grade2[char]||pre2[char]||rare[char]||nonstandard[char]||formatGuides[char]||balancedGuides[char]||crossGuides[char]||meaningGuides[char]||contextualGuides[char]||registerGuides[char]||reinforcementGuides[char]||appliedGuides[char]||readwriteGuides[char]||literateGuides[char]||coverageGuides[char]||usageGuides[char]||practicalGuides[char]||variedGuides[char]||extendedGuides[char]||rangeGuides[char]||diverseGuides[char]||depthTwoGuides[char]||fluencyGuides[char]||appliedTwoGuides[char]||literacyGuides[char]||fieldGuides[char]||contextualTwoGuides[char]||transferGuides[char]||horizonGuides[char]||reachGuides[char]||depthThreeGuides[char]||nuanceGuides[char]||applicationGuides[char]||pairedTwoGuides[char]||depthFourGuides[char]||formatsTwoGuides[char]||contextThreeGuides[char]||formsThreeGuides[char]||usageTwoGuides[char]||lexicalThreeGuides[char]||practiceFourGuides[char]||masteryGuides[char]||breadthThreeGuides[char]||[],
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
