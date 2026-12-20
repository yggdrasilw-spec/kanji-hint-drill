import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {papers} from '../kanken2/papers.mjs';
import {practiceItems} from '../kanken2/practice.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:3000/');
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,
  channel:process.env.CHROMIUM_PATH ? undefined : process.env.BROWSER_CHANNEL,args:['--no-sandbox']});
const page = await browser.newPage({viewport:{width:360,height:780}});
const key = 'kanken-drill-v1-gradegrade2';
const previousGrade = 'kanken-drill-v1-gradepre2';
const sentinel = JSON.stringify({version:1,history:[{score:123}],saved:{id:'pre2'},weak:{example:1}});
const state = () => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const question = page.locator('#question');
const ready = () => page.locator('#home h1').waitFor();
const mock = papers[Number(process.env.GRADE2_PAPER || 1)-1];
assert.ok(mock,'GRADE2_PAPER');
const paths = {...require('../kanken-pre2/data/paths.json'),...require('../kanken2/data/paths.json')};
const curriculum = require('../data/curriculum.json');
const errors = [];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if (message.type()==='error') errors.push(message.text());});
page.setDefaultTimeout(20000);

async function fits() {
  const {available,actual} = await page.evaluate(()=>({
    available:document.documentElement.clientWidth,actual:document.documentElement.scrollWidth,
  }));
  assert.ok(actual<=available,`${actual}px > ${available}px`);
}
const current = async bank => {
  const id = await question.getAttribute('data-question');
  return bank.find(q=>q.id===id);
};
async function jump(section,index=0) {
  await page.click('#jump');
  await page.locator('#jump-list section').nth(section-1).getByRole('button').nth(index).click();
  await fits();
  return current(mock.questions);
}
async function trace(char,index=0) {
  const path = paths[char] || curriculum.glyphs[char]?.paths;
  assert.ok(path?.length,char);
  const strokes = await page.evaluate(async ({path,url})=>(await import(url)).referenceStrokes(path),{
    path,url:new URL('shared/kanjivg-view.mjs',root).href,
  });
  const canvas = question.locator('canvas').nth(index);
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  const ratio = await canvas.evaluate(c=>c.height/c.width);
  for (const stroke of strokes) {
    const move = ({x,y})=>page.mouse.move(box.x+x*box.width/109,box.y+y*box.height/(109*ratio));
    await move(stroke[0]);
    await page.mouse.down();
    for (const point of stroke.slice(1)) await move(point);
    await page.mouse.up();
  }
}
const choose = part=>question.getByRole('button',{name:new RegExp('^[アイウエオカキクケコ]\\s+'+
  part.answer.replace(/[.*+?^${}()|[\]\\]/gu,'\\$&')+'$','u')}).click();

try {
  await page.goto(new URL('kanken-pre2/',root).href);
  await ready();
  await page.evaluate(({previousGrade,sentinel})=>localStorage.setItem(previousGrade,sentinel),{previousGrade,sentinel});
  await page.getByRole('link',{name:'2級 練習',exact:true}).click();
  await ready();
  await fits();
  const practiceCount = practiceItems.reduce((total,q)=>total+(q.items?.length || 1),0);
  assert.match(await page.locator('#grade-scope').textContent(),new RegExp(practiceCount+'問','u'));
  await page.selectOption('#unit','1');
  await page.click('#start-practice');
  const missed = await current(practiceItems);
  for (let i=0;i<12;i++) {
    const q = await current(practiceItems);
    assert.equal(q.set,1);
    await question.locator('input').fill(i===0 ? 'あいうえお' : q.answer);
    await page.click('#check');
    await page.click('#next');
  }
  await page.locator('#result h1').waitFor();
  assert.match(await page.locator('#result-score').innerText(),/11 \/ 12/u);
  assert.equal((await state()).weak[missed.id],1);
  await page.click('#result-home');
  await page.click('#start-weak');
  assert.equal((await current(practiceItems)).id,missed.id);
  await question.locator('input').fill(missed.answer);
  await page.click('#check');
  await page.click('#next');
  await page.locator('#result h1').waitFor();
  assert.equal((await state()).weak[missed.id],0);
  await page.click('#result-home');

  await page.selectOption('#section','sentence-writing');
  await page.selectOption('#unit','1');
  await page.click('#start-practice');
  const written = await current(practiceItems);
  for (const [index,char] of [...written.answer].entries()) await trace(char,index);
  await page.click('#check');
  await page.locator('#feedback').waitFor();
  assert.match(await page.locator('#feedback').innerText(),/○ ばっちり/u);
  await page.click('#leave-play');
  await page.click('#confirm-ok');

  await page.selectOption('#section','reading');
  await page.selectOption('#unit','26');
  await page.click('#start-practice');
  const extra = await current(practiceItems);
  assert.equal(extra.set,26);
  assert.ok(practiceItems.some(q=>q.targetChar===extra.targetChar && q.sectionId==='reading' && q.set<20));
  await question.locator('input').fill(extra.answer);
  await page.click('#check');
  assert.match(await page.locator('#feedback').innerText(),/○ ばっちり/u);
  await page.click('#leave-play');
  await page.click('#confirm-ok');
  await page.getByRole('link',{name:'2級 模試',exact:true}).click();
  await ready();
  for (const width of [320,360,390,768,1024]) {
    await page.setViewportSize({width,height:780});
    await fits();
  }
  await page.setViewportSize({width:320,height:780});
  assert.equal(await page.locator('#exam-outline li').count(),9);
  assert.match(await page.locator('#mock-details').textContent(),/120問・60分・200点/u);
  assert.deepEqual(await page.locator('#mock-format option').evaluateAll(options=>options.map(o=>o.value)),papers.map(p=>p.id));
  await page.selectOption('#mock-format',mock.id);
  await page.click('#start-mock');
  const read = await current(mock.questions);
  await question.locator('input').fill(read.answer);
  const paired = await jump(2);
  await question.locator('input').first().fill(paired.items[0].answer);
  const remaining = (await state()).saved.remaining;
  await page.click('#leave-play');
  await page.reload();
  await ready();
  await page.click('#resume-mock');
  assert.equal((await current(mock.questions)).id,paired.id);
  assert.equal(await question.locator('input').first().inputValue(),paired.items[0].answer);
  assert.ok((await state()).saved.remaining<=remaining);
  await question.locator('input').last().fill('誤答');

  const structure = await jump(3,mock.id==='k2-paper-2' ? 9 : 0);
  if (mock.id==='k2-paper-2') assert.equal(structure.word,'不遜');
  await choose(structure);
  const completion = await jump(4,mock.id==='k2-paper-3' ? 1 : 0);
  if (mock.id==='k2-paper-3') assert.equal(completion.idiomWord,'衣錦還郷');
  assert.equal(await question.locator('.shared-exam-clue span').count(),10);
  assert.equal(await question.locator('canvas').count(),2);
  assert.ok((await question.locator('.prompt').innerText()).includes('□□'));
  for (const [index,char] of [...completion.answer].entries()) await trace(char,index);
  const meaningIndex = mock.questions.filter(q=>q.sectionId==='four-kanji' && q.subtype==='meaning')
    .findIndex(q=>q.idiomWord!==completion.idiomWord);
  const meaning = await jump(4,10+meaningIndex);
  assert.equal(await question.locator('canvas').count(),0);
  assert.equal(await question.locator('.options button').count(),10);
  assert.ok((await question.locator('.options button').allTextContents()).every(text=>text.includes('□')));
  await choose(meaning);
  const relation = await jump(5);
  assert.equal(await question.locator('.shared-exam-clue span').count(),10);
  assert.equal(await question.locator('canvas').count(),2);
  await trace(relation.answer[0]); // partial answer earns zero
  assert.equal(await jump(6).then(q=>q.items.length),2);
  assert.equal(await question.locator('canvas').count(),4);
  const correction = await jump(7);
  await trace(correction.answer[0]); // wrong glyph identified, but no correction
  const okurigana = await jump(8);
  await question.locator('input').fill(okurigana.kanaTail); // correct tail alone
  const final = await jump(9);
  for (const [index,char] of [...final.answer].entries()) await trace(char,index);
  await page.click('#submit');
  await page.click('#confirm-ok');
  await page.locator('#result h1').waitFor();
  const finished = (await state()).lastMockResult;
  assert.equal(finished.kanjiReviewTimedOut,false);
  assert.equal(finished.format,mock.id);
  assert.deepEqual(finished.sections.map(s=>s.points),[1,1,2,4,0,0,0,0,2]);
  assert.equal(finished.score,10);
  assert.deepEqual(finished.rows.find(row=>row.id===paired.id).marks.map(mark=>mark.status),['correct','wrong']);
  const skipped = mock.questions.find(q=>q.subtype==='completion' && q.idiomWord===meaning.idiomWord);
  assert.equal(finished.rows.find(row=>row.id===skipped.id).marks[0].status,'blank');
  assert.equal(finished.rows.find(row=>row.id===meaning.id).marks[0].status,'correct');
  assert.equal((await state()).saved,null);
  const row = page.locator('#review details').nth(mock.questions.indexOf(meaning));
  await row.locator('summary').click();
  assert.ok((await row.innerText()).includes(meaning.explanation));

  await page.click('#result-home');
  await page.click('#start-mock');
  await question.locator('input').fill((await current(mock.questions)).answer);
  await page.evaluate(key=>{
    const stored = JSON.parse(localStorage.getItem(key));
    stored.saved.deadline = Date.now()-1000;
    localStorage.setItem(key,JSON.stringify(stored));
  },key);
  await page.reload();
  await ready();
  await page.click('#resume-mock');
  await page.locator('#result h1').waitFor();
  assert.equal((await state()).lastMockResult.kanjiReviewTimedOut,true);
  assert.equal((await state()).lastMockResult.score,1);
  assert.equal((await state()).saved,null);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),previousGrade),sentinel);
  assert.deepEqual(errors,[]);
  console.log(mock.label+'、上位級への導線、追加文脈と読み、実描画と採点、弱点復習、採点単位、中断・再開、期限切れ、320–1024px、準2級の保存独立性を確認');
} finally {
  await browser.close();
}
