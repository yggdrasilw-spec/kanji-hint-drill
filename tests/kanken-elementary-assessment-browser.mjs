import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let playwright;
try { playwright=require('playwright'); }
catch { playwright=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const root=new URL(process.env.APP_URL || 'http://127.0.0.1:8898/');
const browser=await playwright.chromium.launch({channel:'chrome',headless:true,args:['--disable-crashpad-for-testing']});
const failures=[];
async function pageAt(g,settings,init){
  const context=await browser.newContext({viewport:settings});
  const page=await context.newPage();
  await page.route('**/*',route=>new URL(route.request().url()).origin===root.origin?route.continue():route.abort());
  page.on('pageerror',error=>failures.push(error.message));
  if(init) await page.addInitScript(init);
  await page.goto(new URL('kanken'+g+'/',root).href);
  await page.locator('#home').waitFor();
  return page;
}
try{
  for(const size of [{width:1024,height:600},{width:390,height:844}]){
    const page=await pageAt(10,size);
    await page.locator('#start-unseen-mock').click();
    await page.locator('#play').waitFor();
    assert.match(await page.locator('#play-title').innerText(),/未見本番模試/);
    const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('kanken-drill-v1-grade10')).saved);
    assert.equal(stored.assessmentMode,'unseen');
    assert.ok(stored.ids.length>10);
    await page.reload();
    await page.locator('#resume-mock').click();
    assert.match(await page.locator('#play-title').innerText(),/未見本番模試/);
    await page.locator('#submit').click();
    await page.locator('#confirm-ok').click();
    await page.locator('#result').waitFor();
    assert.match(await page.locator('#result-score').innerText(),/未見本番模試 0 \/ 150点/);
    await page.locator('#result-home').click();
    await page.locator('#start-supplement').click();
    await page.locator('#play').waitFor();
    assert.match(await page.locator('#play-title').innerText(),/補足分野テスト.*総画数/);
    const chart=await page.evaluate(async()=>{
      const data=await fetch('data/kanken10-questions.json').then(r=>r.json());
      return Object.fromEntries(data.questions.map(q=>['assessment-total-'+q.id,q.answer]));
    });
    for(let i=0;i<5;i++){
      const id=await page.locator('#question').getAttribute('data-question');
      assert.ok(chart[id]);
      await page.locator('.stroke-number').fill(String(chart[id]));
      if(i<4) await page.locator('#next').click();
    }
    await page.locator('#submit').click();
    await page.locator('#confirm-ok').click();
    await page.locator('#result').waitFor();
    assert.match(await page.locator('#result-score').innerText(),/補足分野テスト 5 \/ 5点/);
    assert.doesNotMatch(await page.locator('#result-score').innerText(),/合格/);
    await page.locator('#result-home').click();
    await page.locator('#accuracy summary').filter({hasText:'補足分野テスト'}).click();
    await page.locator('#accuracy').getByText('総画数 100%（5/5）').waitFor();
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('kanken-drill-v1-grade10')));
    assert.equal(saved.history.length,1);
    assert.equal(saved.history[0].assessmentMode,'unseen');
    assert.equal(saved.lastSupplementResult.score,5);
    if (size.width === 390) {
      await page.locator('#start-supplement').click();
      const question = page.locator('#question');
      const id = await question.getAttribute('data-question');
      await page.locator('.stroke-number').fill(String(chart[id] === 1 ? 2 : 1));
      await page.locator('#submit').click();
      await page.locator('#confirm-ok').click();
      await page.locator('#result-home').click();
      await page.locator('#start-weak').click();
      assert.equal(await question.getAttribute('data-question'),id);
      await question.getByRole('button',{name:String(chart[id]),exact:true}).click();
      await page.locator('#check').click();
      await page.locator('#next').click();
      await page.locator('#result').waitFor();
      assert.match(await page.locator('#result-score').innerText(),/1 \/ 1/);
      const reviewed = await page.evaluate(()=>JSON.parse(localStorage.getItem('kanken-drill-v1-grade10')));
      assert.equal(reviewed.weak[id],0);
      assert.equal(reviewed.assessmentsV1.practice['assessment-total'].correct,1);
      assert.equal(reviewed.history.length,1);
    }
    console.log(size.width,'unseen, resume, threshold, supplement, saved channels');
    await page.context().close();
  }

  for(const [grade,title] of [[5,'誤字訂正'],[7,'三字熟語'],[8,'総画数'],[9,'総画数']]){
    const page=await pageAt(grade,{width:390,height:844});
    await page.locator('#start-supplement').click();
    assert.ok((await page.locator('#play-title').innerText()).includes(title));
    assert.equal(await page.locator('#reveal').isVisible(),false);
    await page.context().close();
  }

  const exhausted=await pageAt(8,{width:390,height:844},()=>{
    const storage=Storage.prototype;
    const original=storage.setItem;
    storage.setItem=function(key,value){
      if(key==='kanken-elementary-exposure-v1')throw Error('quota');
      return original.call(this,key,value);
    };
  });
  await exhausted.locator('#start-unseen-mock').click();
  await exhausted.getByText('出題履歴を確認・保存できません。未見本番模試は開始できません。').waitFor();
  assert.equal(await exhausted.locator('#home').isVisible(),true);
  await exhausted.locator('#start-mock').click();
  assert.match(await exhausted.locator('#play-title').innerText(),/模試・再挑戦/);
  await exhausted.context().close();
  const shortage=await pageAt(10,{width:390,height:844});
  await shortage.evaluate(async()=>{
    const raw=await fetch('data/kanken10-questions.json').then(r=>r.json());
    const seen=raw.questions.map(q=>[q.id,[]]);
    localStorage.setItem('kanken-elementary-exposure-v1',JSON.stringify(seen));
  });
  await shortage.locator('#start-unseen-mock').click();
  await shortage.getByText('未見の問題だけでは所定の大問をそろえられませんでした。', {exact:false}).waitFor();
  assert.equal(await shortage.locator('#home').isVisible(),true);
  assert.equal(await shortage.locator('#start-mock').isVisible(),true);
  assert.deepEqual(failures,[]);
} finally {
  await browser.close();
}
