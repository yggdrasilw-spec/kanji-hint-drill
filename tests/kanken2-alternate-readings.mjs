import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
const page = await browser.newPage({viewport:{width:320,height:780}});
const key = 'kanken-drill-v1-gradegrade2';
const root = new URL(process.env.APP_URL);
const attempts = [
  {paper:1,readings:[[4,'がくこつ'],[10,'あおあらし'],[25,'ほほ']]},
  {paper:1,readings:[[4,'がっこつ'],[10,'せいらん'],[25,'ほお']]},
  {paper:1,readings:[[4,'あごぼね']]},
  {paper:3,readings:[[2,'きんでい']]},
  {paper:3,readings:[[2,'こんでい']]},
  {paper:3,readings:[[2,'きんたい','wrong']]},
];

try {
  await page.goto(new URL('kanken2/mock/',root).href);
  await page.locator('#home h1').waitFor();
  for (const {paper,readings} of attempts) {
    await page.selectOption('#mock-format','k2-paper-'+paper);
    await page.click('#start-mock');
    for (const [number,answer] of readings) {
      await page.click('#jump');
      await page.locator('#jump-list section').first().getByRole('button').nth(number-1).click();
      if (paper===3) assert.match(await page.locator('#question').innerText(),/金泥/u);
      await page.locator('#question input').fill(answer);
    }
    await page.click('#submit');
    await page.click('#confirm-ok');
    await page.locator('#result h1').waitFor();
    const result = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).lastMockResult,key);
    assert.equal(result.format,'k2-paper-'+paper);
    for (const [number,answer,expected='correct'] of readings) {
      const id = 'k2-reading-m'+paper+'-'+String(number).padStart(2,'0');
      const row = result.rows.find(q=>q.id===id);
      assert.equal(row?.marks?.[0]?.status,expected,id+' '+answer);
      console.log(id,answer,expected);
    }
    await page.click('#result-home');
  }
} finally {
  await browser.close();
}
