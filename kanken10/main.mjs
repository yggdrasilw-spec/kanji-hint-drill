import {startKanken} from '../kanken/shared/kanken-app.mjs?v=elementary-wave3-meaning';

async function readJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('データを よみこめません。');
  return response.json();
}
try {
  const [bank,curriculum,practice,unitPractice] = await Promise.all([
    readJSON(new URL('./data/kanken10-questions.json?v=20261219-3',import.meta.url)),
    readJSON(new URL('../data/curriculum.json',import.meta.url)),
    readJSON(new URL('./data/whole-practice.json?v=20261220-11',import.meta.url)),
    readJSON(new URL('./data/unit-practice.json?v=elementary-wave3-meaning',import.meta.url))
  ]);
  startKanken({...bank,questions:[...bank.questions,...practice,...unitPractice]},curriculum,{unitDedicated:true});
} catch (error) {
  document.getElementById('boot').textContent = 'もんだいを よみこめませんでした。ページを ひらきなおしてください。';
  console.error(error);
}

