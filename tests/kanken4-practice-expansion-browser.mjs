import assert from 'node:assert/strict';
import {grade4SelectionPractice} from '../kanken4/grade4-practice-selection.mjs';
import {createRequire} from 'node:module';
import {practiceSets4To6} from '../kanken4/grade4-practice-sets-4-6.mjs';
import {practiceSets7To10} from '../kanken4/grade4-practice-sets-7-10.mjs';
import {practiceSets11To17} from '../kanken4/grade4-practice-sets-11-17.mjs';

import {practiceSets18To24} from '../kanken4/grade4-practice-sets-18-24.mjs';

import {practiceSets25To30} from '../kanken4/grade4-practice-sets-25-30.mjs';
import {practiceSets31To35} from '../kanken4/grade4-practice-sets-31-35.mjs';

import {practiceSets36To43} from '../kanken4/grade4-practice-sets-36-43.mjs';

import {finishingPracticeSets,lastPracticeSet} from '../kanken4/grade4-practice-finish.mjs';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const paths = {...require('../kanken4/data/kanjivg-paths.json'),
  ...require('../kanken4/data/kanjivg-practice-expansion.json'),
  ...require('../kanken4/data/kanjivg-practice-batch2.json'),
  ...require('../kanken4/data/kanjivg-practice-batch3.json'),
  ...require('../kanken4/data/kanjivg-practice-coverage.json')};
const questions = [...practiceSets4To6,...practiceSets7To10,...practiceSets11To17,...practiceSets18To24,...practiceSets25To30,...practiceSets31To35,...practiceSets36To43,...finishingPracticeSets];
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const browser = await playwright.chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL || 'msedge'});
const page = await browser.newPage({viewport:{width:320,height:700}});
const errors = [];
page.on('pageerror',error=>errors.push(error.message));
const question = page.locator('#question');
const current = () => question.getAttribute('data-question');
const key = 'kanken-drill-v1-grade4';
const state = () => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const score = () => page.locator('#feedback p').first().waitFor();

async function start(section,set) {
  await page.selectOption('#section',section);
  await page.selectOption('#unit',String(set));
  const count = questions.filter(q=>q.sectionId===section && q.set===set).length || 10;
  assert.equal(await page.locator('#available').textContent(),count+'問');
  await page.click('#start-practice');
}
async function home() {
  await page.click('#leave-play');
  await page.click('#confirm-ok');
  await page.locator('#home h1').waitFor();
}
async function trace(char) {
  assert.ok(paths[char]?.length,char+' の筆順見本');
  const points = await page.evaluate(async ({url,source})=>{
    const {referenceStrokes} = await import(url);
    return referenceStrokes(source);
  },{url:new URL('shared/kanjivg-view.mjs',root).href,source:paths[char]});
  const canvas = question.locator('canvas').first();
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  for (const stroke of points) {
    const move = point => page.mouse.move(box.x+point.x*box.width/109,box.y+point.y*box.height/109);
    await move(stroke[0]);
    await page.mouse.down();
    for (const point of stroke.slice(1)) await move(point);
    await page.mouse.up();
  }
}

try {
  await page.route('**/*',route=>new URL(route.request().url()).origin===root.origin ? route.continue() : route.abort());
  await page.goto(new URL('kanken4/',root).href);
  await page.locator('#home h1').waitFor();
  await page.evaluate(()=>{Math.random=()=>.999999;});
  await start('reading',44);
  assert.equal(await current(),'k4-x44-r-6247');
  await question.locator('input').fill('おうぎ');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/×/);
  await page.click('#next');
  for (let index=1;index<10;index++) {
    await page.click('#reveal');
    await score();
    await page.click('#next');
  }
  await page.locator('#result h1').waitFor();
  await page.click('#result-home');
  await page.reload();
  await page.click('#start-weak');
  assert.equal(await current(),'k4-x44-r-6247');
  await question.locator('input').fill('せん');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  await page.locator('#result h1').waitFor();
  assert.equal((await state()).weak['k4-x44-r-6247'],0);
  await page.click('#result-home');
  await page.evaluate(key=>{
    const old=JSON.parse(localStorage.getItem(key));
    old.weak['k4-r1-01']=2;
    localStorage.setItem(key,JSON.stringify(old));
  },key);
  await page.reload();
  await page.locator('#home h1').waitFor();
  assert.match(await page.locator('#grade-scope').textContent(),new RegExp((878+finishingPracticeSets.length+grade4SelectionPractice.length)+'問.*読み'+(429+finishingPracticeSets.length/2)+'.*書き取り'+(425+finishingPracticeSets.length/2)+'.*四字熟語24'));
  await page.evaluate(()=>{Math.random=()=>.999999;});
  for (const section of ['reading','sentence-writing']) {
    await page.selectOption('#section',section);
    assert.deepEqual(await page.locator('#unit option').evaluateAll(options=>options.map(o=>Number(o.value))),
      Array.from({length:lastPracticeSet},(_,i)=>i+1));
    for (let set=4;set<=lastPracticeSet;set++) {
      await start(section,set);
      assert.equal(await current(),questions.find(q=>q.sectionId===section && q.set===set).id);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await home();
    }
  }

  await start('reading',36);
  assert.equal(await current(),'k4-x36-r-4e08');
  await question.locator('input').fill('じょう');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  for (let index=1;index<10;index++) {
    await page.click('#reveal');
    await score();
    await page.click('#next');
  }
  await page.locator('#result h1').waitFor();
  await page.getByRole('button',{name:'丈を練習（読み）',exact:true}).first().click();
  assert.equal(await current(),'k4-x11-r-4e08');
  await question.locator('input').fill('たけ');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();

  await start('reading',25);
  assert.equal(await current(),'k4-x25-r-4e39');
  await question.locator('input').fill('たん');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  const coverageMiss = questions.find(q=>q.set===25 && q.sectionId==='reading' && q.targetChar==='僧');
  assert.equal(await current(),coverageMiss.id);
  await question.locator('input').fill('たん');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/×/);
  await page.click('#next');
  for (let index=2;index<10;index++) {
    await page.click('#reveal');
    await score();
    await page.click('#next');
  }
  await page.locator('#result h1').waitFor();
  assert.match(await page.locator('[data-kanji="丹"]').first().textContent(),/読み.*正答 1欄/);
  await page.click('#result-home');

  await start('reading',35);
  assert.equal(await current(),'k4-x35-r-7e70');
  await question.locator('input').fill('く');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();

  await start('reading',18);
  await question.locator('input').fill('しん');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  await question.locator('input').fill('かたむ');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  for (let index=2;index<10;index++) {
    await page.click('#reveal');
    await score();
    await page.click('#next');
  }
  await page.locator('#result h1').waitFor();
  await page.getByRole('button',{name:'傾を練習（読み）',exact:true}).first().click();
  assert.equal(await current(),questions.find(q=>q.set===24 && q.sectionId==='reading' && q.targetChar==='傾').id);
  await question.locator('input').fill('けい');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();

  await start('reading',11);
  await question.locator('input').fill('よ');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  for (let index=1;index<10;index++) {
    await page.click('#reveal');
    await score();
    await page.click('#next');
  }
  await page.locator('#result h1').waitFor();
  await page.getByRole('button',{name:'与を練習（読み）',exact:true}).first().click();
  assert.equal(await current(),questions.find(q=>q.set===17 && q.sectionId==='reading' && q.targetChar==='与').id);
  await question.locator('input').fill('あた');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();

  await start('reading',4);
  await question.locator('input').fill('にぎ');
  await question.locator('input').press('Enter');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  const missed = questions.find(q=>q.set===4 && q.sectionId==='reading' && q.targetChar==='扱');
  assert.equal(await current(),missed.id);
  await question.locator('input').fill('かん');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/×/);
  await page.click('#next');
  for (let index=2;index<10;index++) {
    await page.click('#reveal');
    await score();
    await page.click('#next');
  }
  await page.locator('#result h1').waitFor();
  await page.getByRole('button',{name:'握を練習（読み）',exact:true}).first().click();
  assert.equal(await current(),questions.find(q=>q.sectionId==='reading' && q.set===10 && q.targetChar==='握').id);
  await home();

  await page.setViewportSize({width:1024,height:600});
  await start('reading',8);
  const drawing = questions.find(q=>q.sectionId==='reading' && q.set===8 && q.targetChar==='描');
  while (await current()!==drawing.id) {
    await page.click('#reveal');
    await score();
    await page.click('#next');
  }
  await question.locator('input').fill('か');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();

  for (const set of [44,51,58].filter(n=>n<=lastPracticeSet)) {
    await start('sentence-writing',set);
    const q=questions.find(q=>q.set===set && q.sectionId==='sentence-writing');
    assert.equal(await current(),q.id);
    await trace(q.answer);
    await page.click('#check');
    await score();
    assert.match(await page.locator('#feedback').textContent(),/○/);
    await home();
  }

  await start('sentence-writing',36);
  await trace('丈');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();

  await start('sentence-writing',25);
  await trace('丹');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();

  await start('sentence-writing',35);
  assert.equal(await current(),'k4-x35-w-8e8d');
  await trace('躍');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  for (let index=1;index<5;index++) {
    await page.click('#reveal');
    await score();
    await page.click('#next');
  }
  await page.locator('#result h1').waitFor();
  assert.match(await page.locator('[data-kanji="躍"]').first().textContent(),/書き.*正答 1欄/);
  await page.click('#result-home');

  await start('sentence-writing',18);
  await trace('侵');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();

  await start('sentence-writing',11);
  await trace('与');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();

  await start('sentence-writing',4);
  await trace('握');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await home();
  assert.equal((await state()).weak['k4-r1-01'],2);
  assert.equal((await state()).weak[missed.id],1);
  assert.equal((await state()).weak[coverageMiss.id],1);
  await page.click('#start-weak');
  assert.equal(await current(),'k4-r1-01');
  await page.click('#reveal');
  await score();
  await page.click('#next');
  assert.equal(await current(),missed.id);
  await question.locator('input').fill(missed.answer);
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  assert.equal(await current(),coverageMiss.id);
  await question.locator('input').fill(coverageMiss.answer);
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback').textContent(),/○/);
  await page.click('#next');
  await page.locator('#result h1').waitFor();
  assert.equal((await state()).weak[coverageMiss.id],0);
  assert.equal((await state()).weak[missed.id],0);
  assert.equal((await state()).weak['k4-r1-01'],2);
  await page.click('#result-home');
  await page.selectOption('#section','four-kanji');
  await page.selectOption('#unit','1');
  assert.equal(await page.locator('#available').textContent(),'8問');
  assert.deepEqual(errors,[]);
  console.log('追加セット、扇の読み・弱点再出題・書字、新旧の丈、丹・繰・躍の採点、既存3セットと四字熟語8問、与と傾の別読み、侵の書字、書字採点、既存弱点、320/1024px');
} finally { await browser.close(); }
