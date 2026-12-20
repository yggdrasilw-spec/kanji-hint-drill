const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');

const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const root = path.resolve(__dirname, '..');
const assets = process.env.KANKEN_ASSETS || path.join(root, 'assets');
const mime = {
  '.html':'text/html', '.mjs':'text/javascript', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.svg':'image/svg+xml', '.wasm':'application/wasm',
};
const server = http.createServer(async (request, response) => {
  try {
    let name = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (name.endsWith('/')) name += 'index.html';
    const asset = name.startsWith('/assets/');
    const directory = asset ? assets : root;
    const file = path.resolve(directory, asset ? name.slice(8) : '.' + name);
    if (!file.startsWith(directory + path.sep)) throw Error('Outside test root');
    response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    response.end(await fs.readFile(file));
  } catch {
    response.writeHead(404).end();
  }
});

function observeAudio() {
  const NativeAudioContext = window.AudioContext;
  window.cueStarts = [];
  window.AudioContext = class extends NativeAudioContext {
    createOscillator() {
      const oscillator = super.createOscillator();
      const start = oscillator.start.bind(oscillator);
      oscillator.start = time => {
        window.cueStarts.push({frequency:oscillator.frequency.value, time, state:this.state});
        start(time);
      };
      return oscillator;
    }
  };
  window.testSpeech = {speaking:false, pending:false};
  Object.defineProperty(window, 'speechSynthesis', {value:window.testSpeech});
}

async function samples(browser, base) {
  const page = await browser.newPage();
  await page.goto(base + 'practice-sound.mjs?v=20261220-15');
  const analyzed = await page.evaluate(async () => {
    const {createPracticeSound} = await import(location.href);
    const rate = 24000;
    const buffer = new OfflineAudioContext(1, rate, rate);
    let offset = .01;
    window.AudioContext = class {
      get state() { return 'running'; }
      get currentTime() { return offset; }
      get destination() { return buffer.destination; }
      createGain() { return buffer.createGain(); }
      createOscillator() { return buffer.createOscillator(); }
    };
    const correct = createPracticeSound(true, {kanken:true});
    await correct.play('correct');
    offset = .48;
    await createPracticeSound(true, {kanken:true}).play('finish');
    const track = (await buffer.startRendering()).getChannelData(0);
    const stats = (from, to) => {
      const portion = track.slice(Math.floor(from * rate), Math.floor(to * rate));
      const peak = portion.reduce((result, sample) => Math.max(result, Math.abs(sample)), 0);
      const nonzero = portion.findLastIndex(sample => sample !== 0);
      return {peak, durationMs:Math.round(nonzero / rate * 1000)};
    };
    const wav = new ArrayBuffer(44 + track.length * 2);
    const header = new DataView(wav);
    const word = (start, label) => [...label].forEach((char, i) => header.setUint8(start + i, char.charCodeAt(0)));
    word(0, 'RIFF');
    header.setUint32(4, wav.byteLength - 8, true);
    word(8, 'WAVE');
    word(12, 'fmt ');
    header.setUint32(16, 16, true);
    header.setUint16(20, 1, true);
    header.setUint16(22, 1, true);
    header.setUint32(24, rate, true);
    header.setUint32(28, rate * 2, true);
    header.setUint16(32, 2, true);
    header.setUint16(34, 16, true);
    word(36, 'data');
    header.setUint32(40, track.length * 2, true);
    track.forEach((value,i) => header.setInt16(44 + 2 * i, Math.round(value * 32767), true));
    const bytes = new Uint8Array(wav);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    const decoded = await new OfflineAudioContext(1, rate, rate).decodeAudioData(wav);
    return {correct:stats(.01, .46), finish:stats(.48, .99), decodedFrames:decoded.length, wav:btoa(binary)};
  });
  for (const [cue, duration, peakMax] of [['correct',223,.07],['finish',235,.12]]) {
    assert.ok(Math.abs(analyzed[cue].durationMs - duration) <= 2);
    assert.ok(analyzed[cue].peak > .025 && analyzed[cue].peak < peakMax);
  }
  assert.equal(analyzed.decodedFrames, 24000);
  if (process.env.KANKEN_PREVIEW_WAV) await fs.writeFile(process.env.KANKEN_PREVIEW_WAV, Buffer.from(analyzed.wav, 'base64'));
  console.log('Rendered and decoded PCM', {correct:analyzed.correct,finish:analyzed.finish,decodedFrames:analyzed.decodedFrames});
  await page.close();
}

async function checkGrade(browser, base, grade, width) {
  const context = await browser.newContext({viewport:{width,height:width < 400 ? 844 : 600}});
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error));
  await page.addInitScript(observeAudio);
  await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  await page.goto(base + 'kanken' + grade + '/');
  await page.locator('#start-practice').waitFor();
  const settings = page.locator('#settings');
  const sound = page.locator('[data-setting="sound"]');
  const openSettings = () => page.click('#open-settings');
  await openSettings();
  assert.equal(await sound.isChecked(), false);
  await sound.check();
  await page.locator('#kana-mode').selectOption('keyboard');
  await page.keyboard.press('Escape');
  await settings.waitFor({state:'hidden'});
  await page.reload();
  await openSettings();
  assert.equal(await sound.isChecked(), true);
  await page.keyboard.press('Escape');
  await settings.waitFor({state:'hidden'});

  const bankPath = grade === 10 ? 'kanken10/data/kanken10-questions.json' : 'kanken' + grade + '/data/questions.json';
  const bank = JSON.parse(await fs.readFile(path.join(root, bankPath), 'utf8'));
  const supplements = ['unit-practice', ...([7,8,9,10].includes(grade) ? ['whole-practice'] : [])];
  const questions = [...bank.questions];
  for (const supplement of supplements) {
    const file = path.join(root, 'kanken' + grade, 'data', supplement + '.json');
    questions.push(...JSON.parse(await fs.readFile(file, 'utf8')));
  }
  const curriculum = require('../data/curriculum.json');
  let expanded = {...bank,questions};
  for (const [file, method] of [
    ['kanken-practice-content','addPracticeContent'], ['kanken-mock-content','expandMockBank'],
    ['kanken-grade-pools','expandGradePools'], ['kanken-writing-pools','expandWritingPools'],
    ['kanken-final-questions','expandFinalQuestions'], ['kanken-dedicated-sections','expandDedicatedSections'],
  ]) {
    const module = await import('../kanken/shared/' + file + '.mjs');
    expanded = module[method](expanded, curriculum);
  }
  const byId = new Map(expanded.questions.map(question => [question.id, question]));
  const answer = async (correct, mock = false) => {
    const input = page.locator('#question .reading-input');
    const id = await page.locator('#question').getAttribute('data-question');
    const row = byId.get(id);
    assert.ok(row, 'fixture question ' + id);
    const parts = row.items || row.pair || [row];
    for (const [index, part] of parts.entries()) {
      await input.nth(index).fill(correct ? part.answer : 'あああ');
    }
    if (!mock) {
      await page.click('#check', {clickCount:2});
      await page.locator('#next').waitFor();
    }
  };
  const starts = () => page.evaluate(() => window.cueStarts);
  const count = async expected => {
    const actual = await starts();
    assert.equal(actual.length, expected);
    assert.ok(actual.every(note => note.state === 'running'));
  };
  await page.locator('#section').selectOption(grade === 10 ? 'sec1-reading' : 'reading');
  await page.locator('#count').selectOption('5');
  await page.click('#start-practice');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (grade === 10) await context.setOffline(true);
  await answer(true);
  await page.waitForFunction(() => window.cueStarts.length === 6);
  const correct = await starts();
  assert.deepEqual([correct[0].frequency, Math.round(correct[3].frequency)], [392,523]);
  assert.ok(Math.abs(correct[3].time - correct[0].time - .078) < .001);
  await page.click('#next');
  await answer(false);
  assert.match(await page.locator('#feedback').innerText(), /×/);
  await count(6);
  await page.click('#next');
  await page.click('#reveal');
  await page.locator('#next').waitFor();
  await count(6);
  await page.click('#next');
  await page.evaluate(() => { window.testSpeech.speaking = true; });
  await answer(true);
  await count(6);
  await page.evaluate(() => { window.testSpeech.speaking = false; });
  await page.click('#next');
  await answer(true);
  await page.waitForFunction(() => window.cueStarts.length === 12);
  await page.click('#next');
  await page.locator('#result-title').waitFor();
  await page.waitForFunction(() => window.cueStarts.length === 21);
  const chord = (await starts()).slice(-9);
  assert.ok(chord.every(note => note.time === chord[0].time));
  await context.setOffline(false);

  await page.click('#result-home');
  await page.click('#last-result');
  await page.locator('#result-title').waitFor();
  await count(21);
  await page.click('#result-home');
  await openSettings();
  await sound.uncheck();
  await page.keyboard.press('Escape');
  await settings.waitFor({state:'hidden'});
  await page.reload();
  await openSettings();
  assert.equal(await sound.isChecked(), false);
  await page.keyboard.press('Escape');
  await settings.waitFor({state:'hidden'});
  await page.click('#start-practice');
  await answer(true);
  await count(0);
  await page.click('#leave-play');
  await page.click('#confirm-ok');
  await page.locator('#start-practice').waitFor();
  await openSettings();
  await sound.check();
  await page.keyboard.press('Escape');
  await settings.waitFor({state:'hidden'});
  await page.click('#start-mock');
  await answer(true, true);
  await count(0);
  assert.equal(await page.locator('#check').isVisible(), false);
  await page.click('#next');
  await answer(false, true);
  await count(0);
  await page.click('#leave-play');
  await page.click('#resume-mock');
  await count(0);
  await page.click('#submit');
  await page.click('#confirm-ok');
  await page.locator('#result-title').waitFor();
  await count(0);
  if (grade === 10) {
    await page.click('#result-home');
    await page.selectOption('#section','sec6-word-write');
    await page.click('#start-practice');
    const row = byId.get(await page.locator('#question').getAttribute('data-question'));
    const chars = (row.items || row.pair || [row]).flatMap(part => [...part.answer]);
    const paths = chars.map(char => curriculum.glyphs[char].paths);
    const glyphs = await page.evaluate(async ({paths,moduleUrl}) => {
      const {referenceStrokes} = await import(moduleUrl);
      return paths.map(referenceStrokes);
    }, {paths,moduleUrl:base+'shared/kanjivg-view.mjs'});
    const canvases = page.locator('#question canvas');
    assert.equal(await canvases.count(), glyphs.length);
    for (const [index, strokes] of glyphs.entries()) {
      const canvas = canvases.nth(index);
      await canvas.scrollIntoViewIfNeeded();
      const box = await canvas.boundingBox();
      const move = point => page.mouse.move(box.x + point.x / 109 * box.width, box.y + point.y / 109 * box.height);
      for (const stroke of strokes) {
        await move(stroke[0]);
        await page.mouse.down();
        for (const point of stroke.slice(1)) await move(point);
        await page.mouse.up();
      }
    }
    await page.click('#check');
    await page.locator('#next').waitFor({timeout:30000});
    assert.match(await page.locator('#feedback').innerText(), /○/);
    await page.waitForFunction(() => window.cueStarts.length === 6);
  }
  assert.deepEqual(errors, []);
  console.log(grade + '級 ' + width + 'px', 'practice, mute persistence, speech guard, resumed mock');
  await context.close();
}

(async () => {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const base = process.env.APP_URL || 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await playwright.chromium.launch({headless:true,channel:process.env.KANKEN_BROWSER || 'chrome'});
  try {
    await samples(browser, base);
    await checkGrade(browser, base, 10, 390);
    await checkGrade(browser, base, 5, 1024);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
