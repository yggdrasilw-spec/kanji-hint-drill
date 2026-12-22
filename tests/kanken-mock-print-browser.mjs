import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const channel = process.env.BROWSER_CHANNEL || 'chrome';
const browser = await playwright.chromium.launch({headless:true,channel,args:['--disable-crash-reporter','--disable-crashpad-for-testing']});
const page = await browser.newPage({viewport:{width:390,height:844}});
const failures = [];
page.on('pageerror', error => failures.push(error.message));
page.on('console', async message => {
  if (message.type() !== 'error' || !message.location().url.includes('/mock-print.mjs')) return;
  for (const arg of message.args()) failures.push(await arg.evaluate(value => String(value)));
});
await page.route('**/*', route => new URL(route.request().url()).origin === root.origin ? route.continue() : route.abort());
const output = process.env.B4_PDF_DIR;
if (output) mkdirSync(output,{recursive:true});
const cases = [['10',81],['9',105],['8',100],['7',120],['6',120],['5',120],['4',120],['3',120],['pre2',120],['2',120],['pre1',130]];
function checkPdf(buffer, count, description) {
  const text = buffer.toString('latin1');
  assert.equal(text.match(/\/Type\s*\/Page\b/g)?.length,count,description+': pages');
  const boxes = [...text.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([.\d]+)\s+([.\d]+)/g)];
  assert.equal(boxes.length,count,description+': page dimensions');
  for (const box of boxes) {
    assert.ok(Math.abs(Number(box[1])*25.4/72-364)<1,description+': width '+box[1]);
    assert.ok(Math.abs(Number(box[2])*25.4/72-257)<1,description+': height '+box[2]);
  }
}
try {
  for (const [grade,count] of cases) {
    if (process.env.GRADE && !process.env.GRADE.split(',').includes(grade)) continue;
    const folder = 'kanken'+(grade.startsWith('pre')?'-':'')+grade;
    const mock = ['4','3','pre2','2','pre1'].includes(grade);
    const gradeUrl = new URL(folder+'/',root).href;
    const mockUrl = new URL(folder+(mock?'/mock/':'/'),root).href;
    await page.goto(new URL('kanken/',root).href);
    await page.locator('a').filter({has:page.locator('strong',{hasText:grade.startsWith('pre')?'準'+grade.slice(3)+'級':grade+'級'})})
      .and(page.locator('a[href="../'+folder+'/"]')).click();
    assert.equal(page.url(),gradeUrl);
    if (mock) await page.locator('a').filter({hasText:'模試'}).filter({hasNotText:'印刷'}).first().click();
    assert.equal(page.url(),mockUrl);
    await page.locator('#print-mock').waitFor();
    const format = page.locator('#mock-format');
    const available = (mock || grade==='9') ? await format.locator('option').evaluateAll(opts=>opts.map(o=>o.value)) : ['current'];
    for (const variant of available) {
      await page.goto(mockUrl);
      await page.locator('#print-mock').waitFor();
      if (mock || grade==='9') await format.selectOption(variant);
      const storedBefore = await page.evaluate(()=>JSON.stringify(localStorage));
      await page.locator('#print-mock').click();
      await page.waitForURL('**/kanken/mock-print.html?paper=*');
      await page.waitForFunction(()=>!document.querySelector('#print').disabled ||
        document.querySelector('#status').textContent.includes('表示できません'));
      assert.ok(await page.locator('#print').isEnabled(),grade+': '+await page.locator('#status').innerText()+' '+failures.at(-1));
      assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),storedBefore,grade+': must not affect learning records');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390,grade+': narrow width');
      const snapshot = await page.evaluate(()=>JSON.parse(sessionStorage.getItem('kanken-b4-mock-v1:'+new URL(location).searchParams.get('paper'))));
      assert.equal(snapshot.grade,grade);
      const questions = page.locator('[data-part]');
      const keys = snapshot.items.flatMap(q=>(q.items||q.pair||[q]).map((_,i)=>q.id+'/'+i));
      const seen = await questions.evaluateAll(ns=>ns.map(n=>n.dataset.part));
      assert.equal(keys.length,count,grade+': scored slots');
      assert.deepEqual(seen.toSorted(),keys.toSorted(),grade+': exact IDs and slots');
      assert.equal(await page.locator('.printed-answer').count(),0);
      for (const q of snapshot.items.filter(q=>q.sectionId==='relations')) {
        assert.equal(await page.locator('[data-part^="'+q.id+'/"] ruby, [data-part^="'+q.id+'/"] u').count(),0,grade+': do not reveal relation reading');
      }
      assert.ok(await page.locator('.paper').count()>1,grade+': full-length paper should be split');
      if (grade==='10') {
        const q = snapshot.items.find(q=>q.contextKind==='reading');
        assert.ok(q.items.length>1);
        for (let i=0;i<q.items.length;i++) assert.equal(await page.locator('[data-part="'+q.id+'/'+i+'"] .answer-box').count(),1);
        assert.ok(await page.locator('.prompt u').count()>=20);
      }
      if (grade==='9' && variant==='stroke-ending') {
        assert.equal(await page.locator('svg.exam-ink-guide').count(),4);
        for (const diagram of await page.locator('svg.exam-ink-guide').all()) assert.ok(await diagram.locator('path').count());
      }
      if (grade==='pre1') assert.ok(await page.locator('.article-col').count()>0);
      assert.ok(await page.locator('.sheet-body').evaluateAll(ns=>ns.every(n=>[...n.children].every(c=>c.getBoundingClientRect().left>=n.getBoundingClientRect().left-.5 && c.getBoundingClientRect().right<=n.getBoundingClientRect().right+.5))));
      const sides = [];
      for (const side of ['student','key']) {
        await page.locator('#side').selectOption(side);
        const desc = grade+'-'+variant+'-'+side;
        const pages = await page.locator('.paper').count();
        assert.ok(pages>0,desc);
        assert.equal(await page.locator('[data-part]').count(),count);
        assert.ok(await page.locator('.question-col,.section-label').evaluateAll(ns=>
          ns.every(n=>n.scrollWidth<=n.clientWidth+1 && n.scrollHeight<=n.clientHeight+1)),desc+': no clipped columns');
        const finish = await page.locator('.sheet-head strong').allTextContents();
        assert.ok(finish.every(text=>text.endsWith(side==='key'?'解答例・採点用':'問題')),desc);
        checkPdf(await page.pdf({preferCSSPageSize:true,displayHeaderFooter:false,...(output ? {path:output+'/'+desc+'.pdf'} : {})}),pages,desc);
        sides.push(pages);
        if (side==='key') {
          const expectedChoice = snapshot.items.flatMap(q=>(q.items||q.pair||[q]).flatMap((p,i)=>{
            const options = snapshot.choices[q.id][i];
            if (!options || !['choice-generic','kana-spelling-2choice'].some(type=>p.type===type||p.subtype===type)) return [];
            const idx=options.indexOf(p.answer);
            assert.ok(idx>=0);
            return [[q.id+'/'+i,p.choiceContext||p.subtype==='kana-spelling-2choice'?String(idx+1):'アイウエオカキクケコサシスセソ'[idx]]];
          }));
          for (const [id,marker] of expectedChoice) assert.ok((await page.locator('[data-part="'+id+'"] .printed-answer').textContent()).startsWith(marker+'（'));
        }
      }
      await page.locator('#side').selectOption('student');
      await page.evaluate(()=>{window.print=()=>{window.printCalled=true;};});
      await page.locator('#print').click();
      assert.ok(await page.evaluate(()=>window.printCalled));
      assert.equal(await page.locator('#back').getAttribute('href'),mockUrl);
      console.log(grade,variant,count+' slots',sides.join('/')+' B4 pages (problem/key)');
    }
  }
  assert.deepEqual(failures,[]);
} finally {
  await browser.close();
}