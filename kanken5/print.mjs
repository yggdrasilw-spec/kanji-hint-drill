import {worksheet} from './print-questions.mjs';

const pickSet = document.getElementById('set');
const pickSide = document.getElementById('side');
const button = document.getElementById('print');
const status = document.getElementById('status');
const sheet = document.getElementById('sheet');

function element(tag, className, content) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content !== undefined) el.textContent = content;
  return el;
}

function render(bank) {
  const {reading, writing} = worksheet(bank, pickSet.value);
  const key = pickSide.value === 'key';
  const side = key ? '解答' : '問題';
  const title = '漢検5級対策　読み・書きプリント';
  document.title = '漢検5級対策 B4 第' + pickSet.value + '回 ' + side;
  const header = element('header', 'paper-header');
  header.append(
    element('h1', 'paper-title', title),
    element('p', 'paper-meta', '第' + pickSet.value + '回｜' + side + '　　読み8問・書き8問'),
  );
  if (!key) {
    const name = element('p', 'name', '名前 ');
    const blank = element('span', 'name-line');
    blank.setAttribute('aria-hidden', 'true');
    name.append(blank);
    header.append(name);
  }
  const columns = element('div', 'columns');
  for (const [mode, questions] of [['reading', reading], ['writing', writing]]) {
    const isReading = mode === 'reading';
    const column = element('section', 'column');
    column.append(
      element('h2', '', isReading ? '一　読み' : '二　書き'),
      element('p', 'instruction', isReading ? '線のついた漢字の読みを、ひらがなで書きましょう。' : '線のついたことばを、漢字で書きましょう。'),
    );
    const list = element('ol', 'question-list');
    for (const [index, question] of questions.entries()) {
      const row = element('li', 'question');
      const number = element('span', 'number', String(index + 1) + '.');
      number.setAttribute('aria-hidden', 'true');
      const prompt = element('p', 'prompt');
      prompt.append(question.before ?? '', element('span', 'marked', isReading ? question.target : question.reading), question.after ?? '');
      const response = element('div', 'response');
      if (isReading) {
        response.append(key ? element('span', 'answer', question.answer) : element('span', 'read-line'));
      } else {
        for (let i = 0; i < question.boxes; i++) {
          response.append(element('span', key ? 'square answer' : 'square', key ? [...question.answer][i] : undefined));
        }
      }
      row.append(number, prompt, response);
      list.append(row);
    }
    column.append(list);
    columns.append(column);
  }
  // Rebuild rather than hide the other version; neither PDF nor the pupil DOM includes the answer key.
  sheet.replaceChildren(header, columns, element('p', 'paper-credit', '問題：ひとふでヒント「漢検5級対策」のオリジナル問題'));
  sheet.hidden = false;
  button.textContent = side + 'を印刷・PDF保存';
}

try {
  const response = await fetch('./data/questions.json');
  if (!response.ok) throw Error('Question bank could not be loaded');
  const bank = await response.json();
  const update = () => render(bank);
  update();
  pickSet.addEventListener('change', update);
  pickSide.addEventListener('change', update);
  status.hidden = true;
  // Wait for the textbook-style font to be ready so print has the same glyphs and line breaks.
  await document.fonts.ready;
  button.disabled = false;
  button.addEventListener('click', () => window.print());
} catch (error) {
  status.textContent = 'プリントを読み込めませんでした。ページを開き直してください。';
  console.error(error);
}
