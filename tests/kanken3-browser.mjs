import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';
import {secondGrade3Paper} from '../kanken3/paper2.mjs';
import {thirdGrade3Paper} from '../kanken3/paper3.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:3000/');
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,
  channel:process.env.CHROMIUM_PATH ? undefined : process.env.BROWSER_CHANNEL,args:['--no-sandbox']});
const page = await browser.newPage({viewport:{width:1030,height:740}});
const errors = [];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{ if (message.type()==='error') errors.push(message.text()); });
page.setDefaultTimeout(7000);

const key = 'kanken-drill-v1-grade3';
const lowerKey = 'kanken-drill-v1-grade4';
const sentinel = JSON.stringify({version:1,weak:{'grade4-sentinel':2},attempts:{reading:{attempted:2,correct:1}}});
const state = () => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const question = page.locator('#question');
const current = async pool => {
  const id = await question.getAttribute('data-question');
  return pool.find(q=>q.id===id);
};
const ready = () => page.locator('#home h1').waitFor();
const papers = [firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper];
const selectedPaper = papers[Number(process.env.GRADE3_PAPER || 1)-1];
const paper = selectedPaper.questions;
const paths = {...require('../kanken3/data/kanjivg-paper3-paths.json'),...require('../kanken3/data/kanjivg-paper2-paths.json'),
  ...require('../kanken3/data/kanjivg-paths.json')};
const curriculum = require('../data/curriculum.json');
const kanaPaths = require('../data/kana.json');

async function fits() {
  const width = await page.evaluate(()=>({available:document.documentElement.clientWidth,actual:document.documentElement.scrollWidth}));
  assert.ok(width.actual<=width.available,`${width.actual}px > ${width.available}px`);
}

async function jump(section,index=0) {
  await page.click('#jump');
  await page.locator('#jump-list section').nth(section-1).getByRole('button').nth(index).click();
  assert.match(await page.locator('#play-title').textContent(),new RegExp(`^だいもん ${section}　`));
  await fits();
  return current(paper);
}

async function trace(char,index=0,oneStroke=false) {
  const path = paths[char] || curriculum.glyphs[char]?.paths || kanaPaths.glyphs?.[char]?.paths;
  assert.ok(path?.length,char);
  const strokes = await page.evaluate(async ({path,url})=>{
    const {referenceStrokes} = await import(url);
    return referenceStrokes(path);
  },{path,url:new URL('shared/kanjivg-view.mjs',root).href});
  const canvas = question.locator('canvas').nth(index);
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  const canvasRatio = await canvas.evaluate(element=>element.height / element.width);
  for (const stroke of oneStroke ? strokes.slice(0,1) : strokes) {
    const move = ({x,y}) => page.mouse.move(box.x+x*box.width/109,box.y+y*box.height/(109*canvasRatio));
    await move(stroke[0]);
    await page.mouse.down();
    for (const point of stroke.slice(1)) await move(point);
    await page.mouse.up();
  }
}

const choose = (part,control=question) =>
  control.getByRole('button',{name:new RegExp('^[アイウエオカキクケコ]\\s+'+part.answer+'$','u')}).click();

try {
  await page.goto(new URL('kanken3/',root).href);
  await ready();
  await page.evaluate(({key,sentinel})=>localStorage.setItem(key,sentinel),{key:lowerKey,sentinel});
  assert.match(await page.locator('#grade-title').innerText(),/3級/u);
  assert.equal(await page.locator('.mock-card').isVisible(),false);
  await page.selectOption('#unit','3');
  await page.click('#start-practice');
  let wrongId,firstPractice;
  for (let i=0;i<16;i++) {
    const q = await current(grade3Practice);
    assert.equal(q.set,3);
    if (i===0) {
      wrongId = q.id;
      firstPractice = q;
    }
    await question.locator('input').fill(i===0 ? 'あいうえお' : q.answer);
    if (i===0) {
      await question.locator('input').dispatchEvent('keydown',{key:'Enter',isComposing:true,bubbles:true});
      assert.equal(await page.locator('#feedback').isVisible(),false);
    }
    await page.click('#check');
    await page.click('#next');
  }
  await page.locator('#result h1').waitFor();
  assert.match(await page.locator('#result-score').innerText(),/15 \/ 16/u);
  assert.equal((await state()).weak[wrongId],1);
  const practiceId = (await state()).lastResult.id;
  await page.click('#result-home');
  await page.click('#start-weak');
  assert.equal((await current(grade3Practice)).id,wrongId);
  await question.locator('input').fill(firstPractice.answer);
  await page.click('#check');
  await page.click('#next');
  await page.locator('#result h1').waitFor();
  assert.equal((await state()).weak[wrongId],0);
  const stablePracticeResult = (await state()).lastResult.id;
  await page.click('#result-home');

  await page.selectOption('#section','sentence-writing');
  await page.click('#start-practice');
  assert.ok(await question.locator('canvas').count());
  await trace((await current(grade3Practice)).answer[0],0,true);
  assert.equal(await question.locator('.ink-tools span').first().textContent(),'1かく');
  await question.getByRole('button',{name:'ひとつ もどす'}).first().click();
  assert.equal(await question.locator('.ink-tools span').first().textContent(),'0かく');
  await page.click('#leave-play');
  await page.locator('#confirm-ok').click();
  await page.selectOption('#section','four-kanji');
  await page.click('#start-practice');
  assert.equal(await question.locator('canvas').count(),2);
  await page.click('#reveal');
  assert.ok(await page.locator('#feedback').isVisible());

  await page.setViewportSize({width:360,height:740});
  await page.getByRole('link',{name:'3級 模試',exact:true}).click();
  await ready();
  assert.equal(await page.locator('#exam-outline li').count(),10);
  assert.match(await page.locator('#mock-details').textContent(),/120.*60.*200/u);
  await fits();
  for (const width of [320,390,768,1024]) {
    await page.setViewportSize({width,height:width===768 ? 1024 : 740});
    await fits();
  }
  await page.setViewportSize({width:320,height:740});
  await fits();
  await page.setViewportSize({width:360,height:740});
  assert.deepEqual(await page.locator('#mock-format option').evaluateAll(options=>options.map(option=>option.value)),
    papers.map(paper=>paper.id));
  const previousResults = [];
  for (const previousPaper of papers.slice(0,papers.indexOf(selectedPaper))) {
    await page.selectOption('#mock-format',previousPaper.id);
    await page.click('#start-mock');
    const previousReading = previousPaper.questions[0];
    await question.locator('input').fill(previousReading.answer);
    await page.click('#leave-play');
    await page.reload();
    await ready();
    assert.match(await page.locator('#resume-mock').textContent(),new RegExp(previousPaper.label,'u'));
    assert.equal(await page.locator('#mock-format').isVisible(),false);
    await page.click('#resume-mock');
    assert.equal(await question.getAttribute('data-question'),previousReading.id);
    assert.equal(await question.locator('input').inputValue(),previousReading.answer);
    await page.click('#submit');
    await page.click('#confirm-ok');
    await page.locator('#result h1').waitFor();
    const previousResult = (await state()).lastMockResult;
    assert.equal(previousResult.format,previousPaper.id);
    previousResults.push(previousResult.id);
    await page.click('#result-home');
  }
  await page.selectOption('#mock-format',selectedPaper.id);
  await page.click('#start-mock');
  assert.equal((await state()).saved.format,selectedPaper.id);
  assert.deepEqual((await state()).saved.ids,paper.map(q=>q.id));
  assert.match(await page.locator('#timer').innerText(),/^(60:00|59:59)$/u);
  assert.equal(await page.locator('#reveal').isVisible(),false);

  const read = await jump(1);
  await question.locator('input').fill(read.answer);
  await page.click('#next');
  const katakana = await current(paper);
  await question.locator('input').fill(katakana.answer.replace(/[ぁ-ゖ]/gu,char=>String.fromCharCode(char.charCodeAt(0)+96)));
  await page.click('#previous');
  assert.equal(await question.locator('input').inputValue(),read.answer);
  const homophones = await jump(2);
  for (const [index,part] of homophones.items.entries()) await choose(part,question.locator('.problem-pair').nth(index));
  for (const section of [3,4,5]) await choose(await jump(section));

  const relation = await jump(6);
  assert.match(await page.locator('#instruction').textContent(),/対義語/u);
  assert.equal((await question.locator('.shared-exam-clue span').count()),10);

  const okuri = await jump(7);
  await question.locator('input').fill(okuri.kanaTail);
  assert.equal(await question.locator('canvas').count(),1);

  const okuriComplete = await jump(7,3);
  await trace(okuriComplete.answer);
  await question.locator('input').fill(okuriComplete.kanaTail);
  const okuriKatakana = await jump(7,4);
  await trace(okuriKatakana.answer);
  await question.locator('input').fill('エ');

  const idiomPartial = await jump(8);
  assert.equal(await question.locator('canvas').count(),2);
  await trace(idiomPartial.answer[0],0);
  const idiomComplete = await jump(8,1);
  for (const [index,char] of [...idiomComplete.answer].entries()) await trace(char,index);

  const correction = await jump(9);
  assert.deepEqual(await question.locator('.ink-label').allTextContents(),['誤字','正字']);
  await trace(correction.answer[0],0);
  const correctionComplete = await jump(9,2);
  for (const [index,char] of [...correctionComplete.answer].entries()) await trace(char,index);

  const writing = await jump(10);
  assert.equal(await question.locator('canvas').count(),2);
  await trace(writing.answer[0],0,true);
  const beforeResume = (await state()).saved;
  await page.click('#leave-play');
  assert.equal((await state()).saved.deadline,null);
  await page.reload();
  await ready();
  assert.ok((await page.locator('#resume-mock').textContent()).includes(selectedPaper.label));
  await page.click('#resume-mock');
  assert.equal((await current(paper)).id,writing.id);
  assert.equal(await question.locator('.ink-tools span').first().textContent(),'1かく');
  assert.deepEqual((await state()).saved.answers,beforeResume.answers);
  assert.ok((await state()).saved.deadline>Date.now());

  await page.click('#open-settings');
  await page.selectOption('#kana-mode','handwriting');
  await page.locator('#settings button.primary').click();
  const kanaOnly = await jump(7,1);
  await trace('き',1);
  await question.locator('.okurigana-pane').getByRole('button',{name:'まとめて よみとる'}).click();
  await page.waitForFunction(()=>document.querySelector('.okurigana-pane input').value==='き');
  assert.equal((await state()).saved.answers[kanaOnly.id][1],'き');
  await jump(1,2);
  assert.equal(await question.locator('canvas').count(),2);
  await fits();
  await trace('あ',0,true);
  assert.equal((await state()).saved.kanaInk[(await current(paper)).id][0].length,1);
  await question.getByRole('button',{name:'けす',exact:true}).first().click();

  const now = Date.now();
  await page.clock.install({time:new Date(now)});
  await page.clock.fastForward(61*60*1000);
  await page.locator('#result h1').waitFor();
  const result = (await state()).lastMockResult;
  assert.equal(result.format,selectedPaper.id);
  assert.equal(result.kanjiReviewTimedOut,true);
  assert.equal((await state()).saved,null);
  assert.equal(result.sections.reduce((sum,row)=>sum+row.possible,0),200);
  const marks = id => result.rows.find(row=>row.id===id).marks.map(mark=>mark.status);
  assert.deepEqual(marks(read.id),['correct']);
  assert.deepEqual(marks(katakana.id),['wrong']);
  assert.deepEqual(marks(homophones.id),['correct','correct','correct']);
  for (const id of [idiomPartial.id,correction.id,writing.id,okuri.id,okuriKatakana.id]) {
    assert.deepEqual(marks(id),['wrong'],id);
  }
  for (const complete of [idiomComplete,okuriComplete,correctionComplete]) {
    assert.ok(['correct','review'].includes(marks(complete.id)[0]),
      JSON.stringify(result.rows.find(row=>row.id===complete.id).marks));
  }
  for (const section of ['okurigana','four-kanji','correction']) {
    const complete = [okuriComplete,idiomComplete,correctionComplete].find(q=>q.sectionId===section);
    const score = result.sections.find(row=>row.id===section);
    assert.equal(score.points,marks(complete.id)[0]==='correct' ? 2 : 0,section);
  }
  assert.notEqual(stablePracticeResult,practiceId);
  assert.equal((await state()).lastResult.id,stablePracticeResult);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),lowerKey),sentinel);
  await fits();
  const okuriReview = page.locator('#review details').filter({has:page.locator('summary').filter({hasText:/^だいもん 7 ・ 1\s/u})});
  await okuriReview.locator('summary').click();
  await okuriReview.getByRole('button',{name:'もういちど かく'}).click();
  assert.equal(await page.locator('#retry-area canvas').count(),1);
  await page.locator('#retry-area input').fill(okuri.kanaTail);
  await page.keyboard.press('Escape');
  if (selectedPaper!==firstGrade3Paper) {
    await page.click('#result-home');
    await page.click('#open-settings');
    await page.selectOption('#kana-mode','keyboard');
    await page.locator('#settings button.primary').click();
    await page.selectOption('#mock-format',selectedPaper.id);
    await page.click('#start-mock');
    for (const [index,q] of paper.entries()) {
      assert.equal(await question.getAttribute('data-question'),q.id);
      await fits();
      if (q.type==='reading-choice') await question.locator('input').fill(q.answer);
      else if (q.items) {
        for (const [i,part] of q.items.entries()) await choose(part,question.locator('.problem-pair').nth(i));
      } else if (q.choices) await choose(q);
      else assert.equal(await question.locator('canvas').count(),q.boxes);
      if (index<paper.length-1) await page.click('#next');
    }
    await page.click('#submit');
    await page.click('#confirm-ok');
    await page.locator('#result h1').waitFor();
    const submitted = (await state()).lastMockResult;
    assert.equal(submitted.format,selectedPaper.id);
    assert.equal(submitted.kanjiReviewTimedOut,false);
    assert.equal(submitted.rows.reduce((n,row)=>n+row.marks.length,0),120);
    assert.equal(submitted.sections.reduce((n,row)=>n+row.possible,0),200);
    assert.equal(submitted.rows.flatMap(row=>row.marks).filter(mark=>mark.status==='correct').length,70);
    assert.equal(submitted.score,100);
    const history = (await state()).history;
    assert.equal(history.length,previousResults.length+2);
    for (const id of previousResults) assert.ok(history.some(row=>row.id===id && row.score===1));
  }
  assert.deepEqual(errors,[]);
  console.log(selectedPaper.label+'、練習・復習、模試10形式、手書き認識、複数欄の採点、中断から再開、時間切れ、級別保存、320/390/768/1024px表示を確認');
} finally {
  await browser.close();
}
