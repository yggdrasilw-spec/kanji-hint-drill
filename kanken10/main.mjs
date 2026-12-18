import {startKanken} from '../kanken/shared/kanken-app.mjs?v=20261218-1';

async function readJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('データを よみこめません。');
  return response.json();
}
try {
  const [bank,curriculum] = await Promise.all([
    readJSON(new URL('./data/kanken10-questions.json?v=20261218-1',import.meta.url)),
    readJSON(new URL('../data/curriculum.json',import.meta.url))
  ]);
  startKanken(bank,curriculum);
} catch (error) {
  document.getElementById('boot').textContent = 'もんだいを よみこめませんでした。ページを ひらきなおしてください。';
  console.error(error);
}

