import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {grade3PracticeExpansion as bank} from '../kanken3/practice-expansion.mjs';
import {grade3Practice} from '../kanken3/questions.mjs';
import {grade3PracticeCoverage} from '../kanken3/practice-coverage.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const page = await browser.newPage({viewport:{width:360,height:740}});
const key = 'kanken-drill-v1-grade3';
const paths = {...require('../kanken3/data/kanjivg-practice-expansion-paths.json'),...require('../kanken3/data/kanjivg-paths.json')};
const curriculum = require('../data/curriculum.json');
const modelRequests = new Set();
const errors = [];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if (message.type()==='error') errors.push(message.text());});
page.on('response',response=>{
  if (response.url().endsWith('/assets/recognizer.onnx') && response.ok()) modelRequests.add(response.url());
});
page.setDefaultTimeout(10000);
await page.addInitScript(()=>{ Math.random = () => .99999; });

const question = page.locator('#question');
const storage = () => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const ready = () => page.locator('#home h1').waitFor();
const resultReady = () => page.locator('#result h1').waitFor();
const current = async () => {
  const id = await question.getAttribute('data-question');
  const q = bank.find(item=>item.id===id);
  assert.ok(q,id);
  return q;
};

async function fits() {
  const {scrollWidth,clientWidth} = await page.evaluate(()=>({
    scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,
  }));
  assert.ok(scrollWidth<=clientWidth,`${scrollWidth}px > ${clientWidth}px`);
}

async function trace(char,index) {
  const strokes = await page.evaluate(async ({data,url})=>{
    const {referenceStrokes} = await import(url);
    return referenceStrokes(data);
  },{data:paths[char] || curriculum.glyphs[char]?.paths,url:new URL('shared/kanjivg-view.mjs',root).href});
  const canvas = question.locator('canvas').nth(index);
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  for (const stroke of strokes) {
    const move = ({x,y})=>page.mouse.move(box.x+x*box.width/109,box.y+y*box.height/109);
    await move(stroke[0]);
    await page.mouse.down();
    for (const point of stroke.slice(1)) await move(point);
    await page.mouse.up();
  }
}

try {
  await page.goto(new URL('kanken3/',root).href);
  await ready();
  assert.match(await page.locator('#grade-scope').innerText(),new RegExp((grade3Practice.length+bank.length+grade3PracticeCoverage.length)+'問'));
  assert.deepEqual(await page.locator('#unit option').evaluateAll(options=>options.map(o=>o.value)),
    Array.from({length:21},(_,i)=>String(i+1)));
  for (const form of ['reading','sentence-writing']) {
    await page.selectOption('#section',form);
    for (const set of [6,7,8,9]) {
      await page.selectOption('#unit',String(set));
      const count = bank.filter(q=>q.sectionId===form && q.set===set).length;
      assert.equal(await page.locator('#available').textContent(),count+'問');
    }
  }
  await page.selectOption('#section','reading');
  await page.selectOption('#unit','6');
  await page.click('#start-practice');
  const reading = bank.filter(q=>q.set===6 && q.type==='reading-choice');
  for (const [index,q] of reading.entries()) {
    assert.equal((await current()).id,q.id);
    await fits();
    await question.locator('input').fill(index===0 ? 'まちがい' : q.answer);
    await page.click('#check');
    await page.click('#next');
  }
  await resultReady();
  const readId = reading[0].id;
  const first = (await storage()).lastResult;
  assert.equal(first.score,reading.length-1);
  assert.deepEqual(first.rows[0].marks.map(mark=>mark.status),['wrong']);
  assert.equal((await storage()).weak[readId],1);
  await page.reload();
  await ready();
  await page.click('#last-result');
  await resultReady();
  assert.equal((await storage()).lastResult.id,first.id);
  await page.click('#result-home');
  await page.click('#start-weak');
  assert.equal((await current()).id,readId);
  await question.locator('input').fill(reading[0].answer);
  await page.click('#check');
  await page.click('#next');
  await resultReady();
  assert.equal((await storage()).weak[readId],0);
  await page.click('#result-home');

  await page.selectOption('#section','sentence-writing');
  await page.selectOption('#unit','9');
  await page.click('#start-practice');
  const writing = bank.filter(q=>q.set===9 && q.type==='handwriting');
  for (const [index,q] of writing.entries()) {
    assert.equal((await current()).id,q.id);
    assert.equal(await question.locator('canvas').count(),q.boxes);
    await fits();
    if (index<=1) {
      await trace(q.answer[0],0);
      await page.click('#check');
    } else {
      await page.click('#reveal');
    }
    await page.click('#next');
  }
  await resultReady();
  const write = (await storage()).lastResult;
  assert.deepEqual(write.rows[0].marks.map(mark=>mark.status),['correct']);
  assert.deepEqual(write.rows[1].marks.map(mark=>mark.status),['wrong']);
  const ink = writing[1];
  assert.equal((await storage()).weak[ink.id],1);
  await page.click('#result-home');
  await page.click('#start-weak');
  assert.equal((await current()).id,ink.id);
  for (const [index,char] of [...ink.answer].entries()) await trace(char,index);
  await page.click('#check');
  await page.click('#next');
  await resultReady();
  const retry = (await storage()).lastResult;
  assert.deepEqual(retry.rows[0].marks.map(mark=>mark.status),['correct']);
  assert.equal((await storage()).weak[ink.id],0);
  assert.equal(modelRequests.size,1);
  await page.click('#result-home');
  await page.getByRole('link',{name:'3級 模試',exact:true}).click();
  await ready();
  const rounds = ['k3-paper-1','k3-paper-2','k3-paper-3'];
  assert.deepEqual(await page.locator('#mock-format option').evaluateAll(options=>options.map(option=>option.value)),rounds);
  for (const round of rounds) {
    await page.selectOption('#mock-format',round);
    assert.equal(await page.locator('#mock-format').inputValue(),round);
  }
  await page.selectOption('#mock-format',rounds[1]);
  await page.click('#start-mock');
  assert.equal((await storage()).saved.format,rounds[1]);
  assert.equal(await question.getAttribute('data-question'),'k3-m2-reading-01');
  await fits();
  assert.deepEqual(errors,[]);
  console.log('増補の読み・書き取りで誤答を保存し、再読込後の振り返りと、読み・実モデル手書きでの解き直しを確認。');
} finally {
  await browser.close();
}
