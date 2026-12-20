import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
const page=await browser.newPage({viewport:{width:320,height:780}});
const key='kanken-drill-v1-gradegrade2';
const root=new URL(process.env.APP_URL);
try {
 await page.goto(new URL('kanken2/mock/',root).href);
 await page.locator('#home h1').waitFor();
 for (const readings of [[[3,'がくこつ'],[9,'あおあらし'],[24,'ほほ']],[[3,'がっこつ'],[9,'せいらん'],[24,'ほお']],[[3,'あごぼね'],[9,'あおあらし'],[24,'ほほ']]]) {
 await page.selectOption('#mock-format','k2-paper-1');
 await page.click('#start-mock');
 for(const [index,answer] of readings){
   await page.click('#jump');
   await page.locator('#jump-list section').first().getByRole('button').nth(index).click();
   await page.locator('#question input').fill(answer);
 }
 await page.click('#submit');
 await page.click('#confirm-ok');
 await page.locator('#result h1').waitFor();
 const result=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).lastMockResult,key);
 for(const [suffix,expected] of [['04','correct'],['10','correct'],['25','correct']]){
   const id='k2-reading-m1-'+suffix;
   const row=result.rows.find(q=>q.id===id);
   assert(row?.marks?.length,id);
   assert.equal(row.marks[0].status,expected,id);
   console.log(id,expected);
 }
 await page.click('#result-home');
 }
} finally {await browser.close();}
