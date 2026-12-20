import assert from 'node:assert/strict';
import {grade4SelectionPractice} from '../kanken4/grade4-practice-selection.mjs';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {grade4Questions} from '../kanken4/grade4-questions.mjs';

import {finishingPracticeSets} from '../kanken4/grade4-practice-finish.mjs';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const questions = new Map(grade4Questions.map(q => [q.id,q]));
const paths = JSON.parse(readFileSync(new URL('../kanken4/data/kanjivg-paths.json',import.meta.url),'utf8'));
const curriculum = JSON.parse(readFileSync(new URL('../data/curriculum.json',import.meta.url),'utf8'));
const browser = await playwright.chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL || 'msedge'});
const errs = [];
const page = await browser.newPage({viewport:{width:1024,height:600}});
page.on('pageerror',error=>errs.push(error.message));
await page.route('**/*',route => new URL(route.request().url()).origin === root.origin ? route.continue() : route.abort());

const overflow = async () => {
  const layout = await page.evaluate(() => {
    const question = document.querySelector('#question');
    const box = question.getBoundingClientRect();
    const contents = [...question.querySelectorAll('input, canvas, .options button, .prompt')]
      .filter(el=>el.getClientRects().length)
      .map(el=>[el.className || el.tagName,el.getBoundingClientRect().left,el.getBoundingClientRect().right]);
    return {wide:document.documentElement.scrollWidth,viewport:innerWidth,left:box.left,right:box.right,contents};
  });
  assert.ok(layout.wide<=layout.viewport,JSON.stringify(layout));
  for (const [name,left,right] of layout.contents) {
    assert.ok(left>=layout.left-1 && right<=layout.right+1,JSON.stringify({name,left,right,layout}));
  }
};
async function screen(name) {
  if (process.env.KANKEN_EVIDENCE) {
    await page.screenshot({path:process.env.KANKEN_EVIDENCE+'/'+name+'.png',fullPage:true});
  }
}
async function trace(char,index = 0,variant = 'standard',rootSelector = '#question') {
  const samples = await page.evaluate(async ({url,source}) => {
    const {referenceStrokes} = await import(url);
    return referenceStrokes(source);
  },{url:new URL('shared/kanjivg-view.mjs',root).href,source:paths[char] || curriculum.glyphs[char].paths});
  if (char === '漢' && ['joined','separated'].includes(variant)) {
    // Keep the other strokes constant. Move only the beginning of the last
    // stroke to touch the two crossing strokes, or to leave a visible gap.
    const last = samples.at(-1);
    const end = samples.at(-2);
    const crossing = end.find(point => point.y > 70);
    const start = variant === 'joined' ? {x:crossing.x,y:71.6} : {x:67.3,y:78};
    const shift = {x:start.x-last[0].x,y:start.y-last[0].y};
    for (const [i,point] of last.entries()) {
      const weight = Math.max(0,1-i/12);
      point.x += weight*shift.x;
      point.y += weight*shift.y;
    }
  }
  const canvas = page.locator(rootSelector+' canvas').nth(index);
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  for (const stroke of variant === 'partial' ? samples.slice(0,1) : samples) {
    const move = p => page.mouse.move(box.x+p.x*box.width/109,box.y+p.y*box.height/109);
    await move(stroke[0]);
    await page.mouse.down();
    for (const p of stroke.slice(1)) await move(p);
    await page.mouse.up();
  }
}
const question = async () => questions.get(await page.locator('#question').getAttribute('data-question'));
const record = () => page.evaluate(() => JSON.parse(localStorage.getItem('kanken-drill-v1-grade4')));
async function practice(section,set) {
  await page.selectOption('#section',section);
  if (set) await page.selectOption('#unit',String(set));
  await page.click('#start-practice');
  await page.locator('#question[data-question]').waitFor();
}
async function next() { await page.click('#next'); }
async function score() { await page.locator('#feedback p').first().waitFor(); }
async function earlyHome() {
  await page.click('#leave-play');
  await page.click('#confirm-ok');
  await page.locator('#home h1').waitFor();
}

try {
  await page.goto(new URL('kanken5/',root).href);
  await page.getByRole('link',{name:'4級・練習版'}).click();
  await page.locator('#home h1').waitFor();
  assert.match(await page.locator('#grade-scope').textContent(),new RegExp((862+finishingPracticeSets.length+grade4SelectionPractice.length)+'問.*独自問題'));
  assert.equal(await page.locator('.mock-card').isVisible(),false);
  assert.equal(await page.getByRole('link',{name:'4級 模試3回'}).count(),1);
  await page.evaluate(() => { Math.random = () => .999999; });
  const readIds = new Set();
  for (const set of [1,2,3]) {
    await practice('reading',set);
    for (let i=0;i<10;i++) {
      const q = await question();
      assert.ok(q && q.set===set && !readIds.has(q.id));
      readIds.add(q.id);
      if (q.id==='k4-r3-08') {
        assert.equal(await page.locator('#question .prompt-digits').textContent(),'12');
        assert.equal(await page.locator('#question .prompt-digits').evaluate(node=>getComputedStyle(node).textCombineUpright),'all');
        await page.setViewportSize({width:320,height:700});
        await overflow();
        await screen('reading-vertical-320');
        await page.setViewportSize({width:1024,height:600});
      }
      const input = page.locator('#question .reading-input');
      await input.fill(q.id==='k4-r1-01' ? 'ひなた' : q.acceptedReadings ? 'バイウ' : q.answer);
      await input.press('Enter');
      await score();
      assert.match(await page.locator('#feedback p').first().textContent(),q.id==='k4-r1-01' ? /×/ : /○/);
      await next();
    }
    await page.locator('#result h1').waitFor();
    assert.equal(await page.locator('.kanji-review h3').first().textContent(),'4級の新出漢字（5級との差）');
    assert.match(await page.locator('.kanji-review-count').nth(1).textContent(),/配当 313字/);
    await page.click('#result-home');
  }
  assert.equal(readIds.size,30);
  const {attempts,weak,history} = await record();
  assert.deepEqual(attempts.reading,{attempted:30,correct:29});
  assert.equal(weak['k4-r1-01'],1);
  assert.deepEqual(history,[]);
  await page.reload();
  await page.click('#start-weak');
  assert.equal((await question()).id,'k4-r1-01');
  await page.locator('#question .reading-input').fill('ひかげ');
  await page.click('#check');
  await score();
  await next();
  await page.click('#result-home');
  assert.equal((await record()).weak['k4-r1-01'],0);

  await page.evaluate(() => { Math.random = () => .999999; });
  await page.setViewportSize({width:320,height:700});
  await practice('sentence-writing',1);
  const writeIds = new Set();
  const observed = new Map();
  for (const set of [1,2,3]) {
    if (set>1) await practice('sentence-writing',set);
    for (let i=0;i<10;i++) {
      const q = await question();
      assert.ok(q && q.set===set && !writeIds.has(q.id));
      writeIds.add(q.id);
      await overflow();
      if (q.id==='k4-w1-01') {
        await screen('writing-320');
        for (const [index,char] of [...q.answer].entries()) await trace(char,index);
        await page.click('#check');
      } else if (q.id==='k4-w1-03') {
        await trace('漢',0,'joined');
        await page.click('#check');
      } else if (q.id==='k4-w2-10') {
        await trace(q.answer);
        await page.getByRole('textbox',{name:'送り仮名'}).fill('なう');
        await page.click('#check');
      } else if (q.id==='k4-w3-01') {
        await trace(q.answer,0,'partial');
        await page.getByRole('textbox',{name:'送り仮名'}).fill(q.kanaTail);
        await page.click('#check');
      } else if (q.id==='k4-w3-05') {
        await trace('末');
        await trace('定',1);
        await page.click('#check');
      } else {
        await page.click('#reveal');
      }
      await score();
      observed.set(q.id,await page.locator('#feedback p').first().textContent());
      if (q.id==='k4-w3-05') {
        await page.getByRole('button',{name:'かきなおす'}).click();
        const retry = page.locator('#retry-area');
        await trace('未',0,'standard','#retry-area');
        await trace('定',1,'standard','#retry-area');
        await retry.getByRole('button',{name:'こたえあわせ'}).click();
        await retry.getByRole('status').filter({hasText:'○'}).waitFor();
        await page.keyboard.press('Escape');
      }
      await next();
    }
    await page.locator('#result h1').waitFor();
    const saved = await record();
    assert.equal(saved.lastResult.rows.length,10);
    if (set===1) assert.equal(saved.lastResult.rows.find(row=>row.id==='k4-w1-03').marks[0].status,'correct','漢: 接触');
    if (set===3) {
      assert.equal(saved.lastResult.rows.find(row=>row.id==='k4-w3-01').marks[0].status,'review','不明瞭な筆跡');
      assert.equal(saved.weak['k4-w3-01'],undefined,'要確認は弱点に加算しない');
      const scored = saved.lastResult.rows.filter(row => row.marks[0].status === 'correct').length;
      assert.equal(saved.lastResult.score,2*scored,'review earns no points');
      assert.equal(saved.lastResult.rows.find(row=>row.id==='k4-w3-05').marks[0].status,'wrong','未に対して末');
      assert.equal(saved.weak['k4-w3-05'],1,'別字は弱点に加算');
      assert.match(await page.locator('#result-score').textContent(),/要確認 1問/);
    }
    await page.click('#result-home');
  }
  assert.equal(writeIds.size,30);
  console.log('writing model results',Object.fromEntries([...observed].filter(([id])=>['k4-w1-01','k4-w2-10','k4-w3-01'].includes(id))));
  assert.match(observed.get('k4-w2-10'),/○/);

  await page.setViewportSize({width:390,height:844});
  await practice('sentence-writing',1);
  while ((await question()).id!=='k4-w1-03') {
    await page.click('#reveal');
    await score();
    await next();
  }
  await trace('漢',0,'separated');
  await page.click('#check');
  await score();
  assert.match(await page.locator('#feedback p').first().textContent(),/○/,'漢: 離れ');
  await earlyHome();
  console.log('漢の接触と離れ=正解、未に対して末=誤答、部分筆跡=要確認・弱点加算なし');

  await practice('four-kanji');
  for (let i=0;i<8;i++) {
    const q = await question();
    await overflow();
    if (q.type==='choice-generic') {
      await page.getByRole('button',{name:q.answer,exact:true}).click();
      await page.click('#check');
      await score();
      assert.match(await page.locator('#feedback p').first().textContent(),/○/);
      await screen('idiom-meaning-390');
    } else {
      assert.equal(await page.locator('#question .prompt u').textContent(),q.target);
      if (i===0) {
        await trace(q.answer);
        await page.click('#check');
      } else await page.click('#reveal');
      await score();
      assert.ok((await page.locator('#feedback').textContent()).includes(q.idiomWord));
      if (i===0) assert.match(await page.locator('#feedback p').first().textContent(),/○/);
    }
    await next();
  }
  await page.locator('#result h1').waitFor();
  assert.equal((await record()).lastResult.rows.length,8);
  assert.deepEqual(errs,[]);
  await page.click('#result-home');
  await practice('reading',2);
  await earlyHome();
  console.log('4級入口、30+30+8問、別解、筆跡、弱点、保存、字別復習、320/390/1024 CSS px');
} finally {
  await browser.close();
}
