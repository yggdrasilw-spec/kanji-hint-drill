import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
// Run under a repository prefix too: '/' alone can mask incorrectly resolved mock links.
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:3000/');
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_PATH,
  channel: process.env.CHROMIUM_PATH ? undefined : process.env.BROWSER_CHANNEL, args: ['--no-sandbox']});
const page = await browser.newPage({viewport: {width: 1280, height: 720}});
await page.route('https://yggdrasilw-spec.github.io/sonohoka/edu-feedback/**', route => route.abort());
const entry = () => page.getByRole('link', {name: 'きゅうを えらぶ', exact: true});
const ready = () => page.locator('#home h1').waitFor();
const hub = new URL('kanken/', root).href;
const grades = ['10', '9', '8', '7', '6', '5', '4', '3', '-pre2', '2', '-pre1'];
const upper = ['4', '3', '-pre2', '2', '-pre1'];
const label = grade => ({'-pre2': '準2', '-pre1': '準1'}[grade] || grade) + '級';

async function open(path) {
  const response = await page.goto(new URL(path, root).href);
  assert.equal(response.status(), 200, path);
}

async function fits() {
  const fitsWidth = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  assert.ok(fitsWidth, page.url());
}

async function openDirectory() {
  await entry().click();
  assert.equal(page.url(), hub);
}

try {
  await open('');
  await page.getByRole('link', {name: '漢検の きゅうを えらぶ', exact: true}).click();
  assert.equal(page.url(), hub);
  await open('kanken5/');
  await ready();
  await entry().focus();
  await Promise.all([page.waitForURL(hub), page.keyboard.press('Enter')]);
  assert.equal(page.url(), hub);

  await page.setViewportSize({width: 320, height: 700});
  await fits();
  assert.equal(await page.locator('.kanken-directory li a').count(), grades.length);
  for (let i = 0; i < grades.length; i++) {
    const grade = grades[i];
    const tile = page.locator('.kanken-directory li a').nth(i);
    assert.ok((await tile.innerText()).startsWith(label(grade)));
    assert.ok((await tile.boundingBox()).height >= 44);
    await tile.click();
    assert.equal(page.url(), new URL('kanken' + grade + '/', root).href);
    await ready();
    assert.ok((await entry().boundingBox()).height >= 44);
    if (upper.includes(grade)) {
      await page.getByRole('link', {name: label(grade) + ' 模試', exact: true}).click();
      assert.equal(page.url(), new URL('kanken' + grade + '/mock/', root).href);
      await ready();
      const practiceLink = page.getByRole('link', {name: label(grade) + ' 練習', exact: true});
      assert.equal(await practiceLink.evaluate(link => link.href), new URL('kanken' + grade + '/', root).href);
      assert.ok((await entry().boundingBox()).height >= 44);
      if (grade === '-pre1') {
        await fits();
        await page.locator('#start-mock').click();
        await page.locator('#play').waitFor();
        await entry().waitFor({state: 'hidden'});
        assert.equal(await page.getByRole('link', {name: label(grade) + ' 練習', exact: true}).count(), 0);
        await open('kanken-pre1/mock/');
        await ready();
        await page.getByRole('link', {name: label(grade) + ' 練習', exact: true}).click();
        await ready();
        assert.equal(page.url(), new URL('kanken-pre1/', root).href);
      }
    }
    await openDirectory();
  }
  console.log('Kanken directory: homepage, 11 practice routes, 5 mock routes, keyboard and 320px, hidden while solving.');
} finally {
  await browser.close();
}
