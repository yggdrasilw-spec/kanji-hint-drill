import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {grade4Questions} from '../kanken4/grade4-questions.mjs';
import {grade4MockQuestions,firstGrade4Previous} from '../kanken4/grade4-mock-questions.mjs';
import {secondGrade4Paper,secondGrade4Previous} from '../kanken4/grade4-mock-paper2.mjs';
import {thirdGrade4Paper,thirdGrade4Previous} from '../kanken4/grade4-mock-paper3.mjs';

const paperNumber = Number(process.env.GRADE4_MOCK_PAPER || 1);
const questions = [grade4MockQuestions,secondGrade4Paper.questions,thirdGrade4Paper.questions][paperNumber-1];
const paperId = 'k4-paper-'+paperNumber;

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const curriculum = require('../data/curriculum.json');
const paths = {...require('../kanken4/data/kanjivg-paths.json'),...require('../kanken4/data/kanjivg-mock-paths.json')};
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const browser = await playwright.chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL || 'msedge'});
const page = await browser.newPage({viewport:{width:1024,height:600}});
page.setDefaultTimeout(12000);
const errors = [];
page.on('pageerror',error => errors.push(error.message));
await page.route('**/*',route => new URL(route.request().url()).origin===root.origin ? route.continue() : route.abort());

const key = 'kanken-drill-v1-grade4';
const state = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)),key);
const question = page.locator('#question');
async function jump(section,index=0) {
  await page.click('#jump');
  await page.locator('#jump-list section').nth(section-1).getByRole('button').nth(index).click();
  assert.equal(Number((await page.locator('#play-title').textContent()).match(/\d+/)[0]),section);
  const id = await question.getAttribute('data-question');
  return questions.find(q=>q.id===id);
}
async function trace(char,index=0,partial=false) {
  const points = await page.evaluate(async ({url,paths}) => {
    const {referenceStrokes} = await import(url);
    return referenceStrokes(paths);
  },{url:new URL('shared/kanjivg-view.mjs',root).href,paths:paths[char] || curriculum.glyphs[char].paths});
  const canvas = question.locator('canvas').nth(index);
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  for (const stroke of partial ? points.slice(0,1) : points) {
    const move = point => page.mouse.move(box.x+point.x*box.width/109,box.y+point.y*box.height/109);
    await move(stroke[0]);
    await page.mouse.down();
    for (const point of stroke.slice(1)) await move(point);
    await page.mouse.up();
  }
}

const katakana = value => value.replace(/[ぁ-ゖ]/gu,c=>String.fromCharCode(c.charCodeAt(0)+96));

try {
  await page.goto(new URL('kanken4/mock/',root).href);
  await page.locator('#home h1').waitFor({timeout:10000});
  assert.match(await page.locator('#mock-details').textContent(),/120.*60.*200/);
  assert.equal(await page.locator('#exam-outline li').count(),10);
  await page.goto(new URL('kanken5/',root).href);
  await page.getByRole('link',{name:'きゅうを えらぶ',exact:true}).click();
  await page.locator('.kanken-directory li a[href="../kanken4/"]').click();
  await page.locator('#home h1').waitFor();
  assert.equal(await page.locator('.mock-card').isVisible(),false);
  let practiceResult;
  if (paperNumber === 1) {
    await page.click('#start-practice');
    for (let i=0;i<10;i++) {
      const id = await question.getAttribute('data-question');
      const item = grade4Questions.find(item=>item.id===id);
      await question.locator('.reading-input').fill(item.answer);
      await page.click('#check');
      await page.click('#next');
    }
    await page.locator('#result h1').waitFor();
    practiceResult = (await state()).lastResult.id;
    await page.click('#result-home');
  }
  await page.getByRole('link',{name:'4級 模試',exact:true}).click();
  await page.locator('#home h1').waitFor();
  assert.match(await page.locator('#grade-scope').textContent(),/独自問題/);
  await page.click('#open-settings');
  await page.selectOption('#kana-mode','keyboard');
  await page.locator('#settings button.primary').click();
  assert.deepEqual(await page.locator('#mock-format option').allTextContents(),['第1回','第2回','第3回']);
  await page.selectOption('#mock-format',paperId);
  await page.click('#start-mock');
  assert.match(await page.locator('#timer').innerText(),/60:00|59:59/);
  assert.equal(await page.locator('#reveal').isVisible(),false);
  let saved = (await state()).saved;
  assert.equal(saved.format,paperId);
  assert.deepEqual(saved.ids,questions.map(q=>q.id));

  const read = await jump(1);
  await question.locator('input').fill(read.answer.normalize('NFD'));
  await page.click('#next');
  assert.equal(await question.getAttribute('data-question'),questions[1].id);
  const wrongScript = await jump(1,1);
  await question.locator('input').fill(katakana(wrongScript.answer));
  const alternate = questions.find(q=>q.sectionId==='reading' && q.acceptedReadings?.length);
  if (alternate) {
    await jump(1,questions.indexOf(alternate));
    await question.locator('input').fill(alternate.acceptedReadings[0]);
  }
  const homophone = await jump(2);
  assert.equal(await question.locator('.problem-pair').count(),3);
  for (const [i,part] of homophone.items.entries()) {
    await question.locator('.problem-pair').nth(i).getByRole('button',{name:new RegExp('(?: |　)'+part.answer+'$')}).click();
  }
  const identify = await jump(3);
  assert.equal(await question.getByRole('button').count(),10);
  assert.equal(await question.locator('.prompt').textContent(),identify.words.join('・'));
  await question.getByRole('button',{name:new RegExp('(?: |　)'+identify.answer+'$')}).click();
  const structure = await jump(4);
  await question.getByRole('button',{name:new RegExp('(?: |　)'+structure.answer+'$')}).click();
  const radical = await jump(5);
  await question.getByRole('button',{name:new RegExp('(?: |　)'+radical.answer+'$')}).click();
  const relation = await jump(6);
  assert.equal((await question.locator('.shared-exam-clue').textContent()).split('・').length,10);
  assert.ok((await question.locator('.prompt').textContent()).includes('□'));
  assert.ok(!(await question.locator('.prompt').textContent()).includes(relation.answer));
  const suffix = await jump(7,paperNumber===3 ? 3 : 0);
  assert.equal(await question.locator('canvas').count(),1);
  await trace(suffix.answer);
  await question.getByRole('textbox',{name:'送り仮名'}).fill(suffix.kanaTail);
  await page.click('#leave-play');
  await page.reload();
  assert.match(await page.locator('#resume-mock').textContent(),new RegExp('第'+paperNumber+'回'));
  await page.click('#resume-mock');
  assert.equal((await state()).saved.format,paperId);
  assert.equal(await question.getAttribute('data-question'),suffix.id);
  assert.equal(await question.getByRole('textbox',{name:'送り仮名'}).inputValue(),suffix.kanaTail);
  saved = (await state()).saved;
  assert.ok(saved.answers[suffix.id][0].length>1);
  assert.deepEqual(saved.answers[homophone.id],homophone.items.map(part=>part.answer));
  assert.equal(saved.answers[identify.id],identify.answer);
  assert.equal(saved.answers[read.id].normalize('NFC'),read.answer);
  const idiom = await jump(8);
  assert.equal(await question.locator('canvas').count(),1);
  assert.ok(!(await question.locator('.prompt').textContent()).includes(idiom.idiomWord));
  assert.match(await question.locator('.prompt u').textContent(),/^[ァ-ヴ]+$/u);
  const correction = await jump(9);
  assert.equal(await question.getByLabel('誤っている漢字').count(),1);
  assert.equal(await question.getByLabel('正しい漢字').count(),1);
  await trace(correction.answer[0],0);
  await trace(correction.answer[1],1);
  const writing = await jump(10);
  await trace(writing.answer[0],0,true);
  await trace(writing.answer[1],1);
  for (const size of [[320,700],[390,844],[1024,600]]) {
    await page.setViewportSize({width:size[0],height:size[1]});
    for (const section of [2,3,4,6,7,8,9,10]) {
      await jump(section);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),section+' '+size.join('x'));
      const over = await question.evaluate(el=>{
        const box=el.getBoundingClientRect();
        return [...el.querySelectorAll('.prompt,button,canvas,input')].flatMap(control=>{
          const rect=control.getBoundingClientRect();
          return rect.width>0 && (rect.left<box.left-1 || rect.right>box.right+1) ? [{tag:control.tagName,cls:control.className,rect:rect.toJSON(),box:box.toJSON()}] : [];
        });
      });
      assert.deepEqual(over,[],section+' '+size.join('x')+' prompt/controls fit');
    }
  }
  await page.click('#submit');
  await page.click('#confirm-ok');
  await page.locator('#result h1').waitFor();
  const result = (await state()).lastMockResult;
  assert.equal((await state()).saved,null);
  assert.equal(result.sections.reduce((sum,s)=>sum+s.possible,0),200);
  assert.equal(result.format,paperId);
  assert.equal(result.rows.length,110);
  assert.equal(result.score,16+(alternate ? 1 : 0));
  assert.equal(result.rows.find(row=>row.id===wrongScript.id).marks[0].status,'wrong');
  if (alternate) assert.equal(result.rows.find(row=>row.id===alternate.id).marks[0].status,'correct');
  for (const q of [read,identify,structure,radical]) {
    assert.equal(result.rows.find(row=>row.id===q.id).marks[0].status,'correct');
  }
  assert.ok(await page.locator('.kanji-review').count());
  if (practiceResult) assert.equal((await state()).lastResult.id,practiceResult);
  assert.ok(result.rows.find(row=>row.id===homophone.id).marks.every(mark=>mark.status==='correct'));
  assert.equal(result.rows.find(row=>row.id===suffix.id).marks[0].status,'correct');
  assert.equal(result.rows.find(row=>row.id===correction.id).marks[0].status,'correct');
  assert.equal(result.rows.find(row=>row.id===writing.id).marks[0].status,'review');
  assert.equal((await state()).weak[writing.id],undefined);
  await page.locator('#review details').nth(questions.indexOf(correction)).locator('summary').click();
  assert.ok((await page.locator('#review details').nth(questions.indexOf(correction)).innerText())
    .includes('誤っている漢字「'+correction.answer[0]+'」、正しい漢字「'+correction.answer[1]+'」'));
  await page.click('#result-home');
  await page.click('#start-weak');
  assert.equal(await question.getAttribute('data-question'),wrongScript.id);
  await page.click('#leave-play');
  await page.click('#confirm-ok');
  await page.click('#start-mock');
  await page.evaluate(key => {
    const data = JSON.parse(localStorage.getItem(key));
    data.saved.deadline = Date.now()-1000;
    localStorage.setItem(key,JSON.stringify(data));
  },key);
  await page.reload();
  await page.click('#resume-mock');
  await page.locator('#result h1').waitFor();
  const ended = await state();
  assert.equal(ended.lastMockResult.kanjiReviewTimedOut,true);
  assert.equal(ended.saved,null);
  assert.equal(ended.history.length,2);
  if (practiceResult) {
    await page.click('#result-home');
    await page.getByRole('link',{name:'4級 練習',exact:true}).click();
    await page.click('#last-result');
    await page.locator('#result h1').waitFor();
    assert.match(await page.locator('#result-score').textContent(),/10 \/ 10/);
  }
  await page.goto(new URL('kanken4/mock/',root).href);
  await page.locator('#home h1').waitFor();
  await page.selectOption('#mock-format',paperId);
  await page.click('#start-mock');
  const legacy = [firstGrade4Previous,secondGrade4Previous,thirdGrade4Previous][paperNumber-1];
  const originalIds = new Map(legacy.map(q=>[q.id+'-r2',q.id]));
  const oldReading = legacy.find(q=>q.sectionId==='reading');
  const oldHomophone = legacy.find(q=>q.sectionId==='homophone');
  const oldChoices = Object.fromEntries(legacy.map(q=>[q.id,(q.items||[q]).map(part=>part.choices||null)]));
  const oldAnswers = {[oldReading.id]:katakana(oldReading.answer),
    [oldHomophone.id]:oldHomophone.items.map(part=>part.answer)};
  await page.evaluate(({key,ids,oldChoices,oldAnswers}) => {
    const data = JSON.parse(localStorage.getItem(key));
    data.saved.ids = data.saved.ids.map(id=>ids[id] || id);
    data.saved.choices = {...data.saved.choices,...oldChoices};
    data.saved.answers = oldAnswers;
    localStorage.setItem(key,JSON.stringify(data));
  },{key,ids:Object.fromEntries(originalIds),oldChoices,oldAnswers});
  await page.reload();
  await page.click('#resume-mock');
  assert.equal(await question.getAttribute('data-question'),oldReading.id);
  assert.equal(await question.locator('input').inputValue(),katakana(oldReading.answer));
  await page.click('#submit');
  await page.click('#confirm-ok');
  await page.locator('#result h1').waitFor();
  const oldResult = (await state()).lastMockResult;
  assert.equal(oldResult.rows.find(row=>row.id===oldReading.id).marks[0].status,'correct');
  assert.ok(oldResult.rows.find(row=>row.id===oldHomophone.id).marks.every(mark=>mark.status==='correct'));
  assert.deepEqual(errors,[]);
  console.log('4級模試 第'+paperNumber+'回 10大問120問・200点・60分、初期出題順、全形式の欄、途中再開、時間切れ自動提出、要確認、320/390/1024px');
} finally { await browser.close(); }
