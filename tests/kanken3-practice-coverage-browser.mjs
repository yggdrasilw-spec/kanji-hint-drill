import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {grade3PracticeCoverage as coverage} from '../kanken3/practice-coverage.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const page = await browser.newPage({viewport:{width:360,height:740}});
const paths = Object.assign({},...['kanjivg-paths','kanjivg-practice-expansion-paths','kanjivg-practice-coverage-paths']
  .map(name=>require('../kanken3/data/'+name+'.json')));
const curriculum = require('../data/curriculum.json').glyphs;
const errors = [];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if (message.type()==='error') errors.push(message.text());});
page.setDefaultTimeout(10000);
await page.addInitScript(()=>{ Math.random = () => .99999; });

const question = page.locator('#question');
const resultReady = () => page.locator('#result h1').waitFor();
const navReady = () => page.locator('#home h1').waitFor();
const storage = () => page.evaluate(()=>JSON.parse(localStorage.getItem('kanken-drill-v1-grade3')));
const fits = () => page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
const bySet = (set,sectionId) => coverage.filter(q=>q.set===set && q.sectionId===sectionId);
async function trace(char,index) {
  const strokes = await page.evaluate(async ({path,url})=>{
    const {referenceStrokes} = await import(url);
    return referenceStrokes(path);
  },{path:curriculum[char]?.paths || paths[char],url:new URL('shared/kanjivg-view.mjs',root).href});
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
  await navReady();
  assert.match(await page.locator('#grade-scope').innerText(),/694問/u);
  for (const form of ['reading','sentence-writing']) {
    await page.selectOption('#section',form);
    for (let set=10;set<=21;set++) {
      await page.selectOption('#unit',String(set));
      assert.equal(await page.locator('#available').textContent(),bySet(set,form).length+'問');
    }
  }
  await page.selectOption('#section','reading');
  await page.selectOption('#unit','10');
  await page.click('#start-practice');
  const reading = bySet(10,'reading');
  for (const [index,q] of reading.entries()) {
    assert.equal(await question.getAttribute('data-question'),q.id);
    assert.ok(await fits());
    await question.locator('input').fill(index===0 ? 'ごとう' : q.answer);
    await page.click('#check');
    await page.click('#next');
  }
  await resultReady();
  const wrong = reading[0].id;
  assert.equal((await storage()).lastResult.score,reading.length-1);
  assert.equal((await storage()).weak[wrong],1);
  await page.reload();
  await navReady();
  await page.click('#last-result');
  await resultReady();
  assert.equal((await storage()).lastResult.rows[0].id,wrong);
  await page.click('#result-home');
  await page.click('#start-weak');
  assert.equal(await question.getAttribute('data-question'),wrong);
  await question.locator('input').fill(reading[0].answer);
  await page.click('#check');
  await page.click('#next');
  await resultReady();
  assert.equal((await storage()).weak[wrong],0);
  await page.click('#result-home');

  const sample = coverage.find(q=>q.sectionId==='sentence-writing' && q.answer==='又');
  const write = bySet(sample.set,'sentence-writing');
  const partial = write.find(q=>q.boxes>=2);
  await page.selectOption('#section','sentence-writing');
  await page.selectOption('#unit',String(sample.set));
  await page.click('#start-practice');
  for (const q of write) {
    assert.equal(await question.getAttribute('data-question'),q.id);
    assert.equal(await question.locator('canvas').count(),q.boxes);
    assert.ok(await fits());
    if (q===sample || q===partial) {
      await trace(q.answer[0],0);
      await page.click('#check');
    } else {
      await page.click('#reveal');
    }
    await page.click('#next');
  }
  await resultReady();
  const result = (await storage()).lastResult;
  const mark = id=>result.rows.find(row=>row.id===id).marks[0].status;
  assert.equal(mark(sample.id),'correct');
  assert.equal(mark(partial.id),'wrong');
  assert.equal((await storage()).weak[partial.id],1);
  await page.click('#result-home');
  const alternate = coverage.find(q=>q.lessonWord==='甲板');
  await page.selectOption('#section','reading');
  await page.selectOption('#unit',String(alternate.set));
  await page.click('#start-practice');
  for (const q of bySet(alternate.set,'reading')) {
    await page.locator('#question[data-question="'+q.id+'"]').waitFor();
    if (q===alternate) {
      await question.locator('input').fill('こうはん');
      await page.click('#check');
      await page.locator('#feedback').waitFor();
      assert.match(await page.locator('#feedback').innerText(),/○/u);
      break;
    }
    await question.locator('input').fill(q.answer);
    await page.click('#check');
    await page.click('#next');
  }

  assert.deepEqual(errors,[]);
  console.log('増補12セットの件数・読み採点と解き直し・実モデルで手書き正答と複数字の部分入力・360px表示を確認');
} finally {
  await browser.close();
}
