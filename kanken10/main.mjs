import {startKanken} from '../kanken/shared/kanken-app.mjs?v=elementary-repeat-review';
import {assignedElementaryPractice} from '../kanken/shared/elementary-shared-review.mjs?v=elementary-writing-contexts-2';

async function readJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('データを よみこめません。');
  return response.json();
}
try {
  const [bank,curriculum,practice,unitPractice] = await Promise.all([
    readJSON(new URL('./data/kanken10-questions.json?v=20261219-3',import.meta.url)),
    readJSON(new URL('../data/curriculum.json',import.meta.url)),
    readJSON(new URL('./data/whole-practice.json?v=elementary-early-repeat',import.meta.url)),
    readJSON(new URL('./data/unit-practice.json?v=elementary-early-units',import.meta.url))
  ]);
  startKanken({...bank,questions:[...bank.questions,...practice,...unitPractice,...assignedElementaryPractice(10)]},curriculum,{unitDedicated:true});
} catch (error) {
  document.getElementById('boot').textContent = 'もんだいを よみこめませんでした。ページを ひらきなおしてください。';
  console.error(error);
}

