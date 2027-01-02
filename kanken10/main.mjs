import {startKanken} from '../kanken/shared/kanken-app.mjs?v=elementary-context-reading';
import {elementaryLanguageContexts} from '../kanken/shared/elementary-language-contexts.mjs?v=elementary-writing-review';
import {assignedElementaryPractice} from '../kanken/shared/elementary-shared-review.mjs?v=elementary-repeat-contexts-6';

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
  startKanken({...bank,questions:[...bank.questions,...practice,...unitPractice,...assignedElementaryPractice(10)]},curriculum,
    {unitDedicated:true,languageContexts:elementaryLanguageContexts});
} catch (error) {
  document.getElementById('boot').textContent = 'もんだいを よみこめませんでした。ページを ひらきなおしてください。';
  console.error(error);
}

