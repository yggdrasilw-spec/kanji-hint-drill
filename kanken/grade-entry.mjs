import {startKanken} from './shared/kanken-app.mjs?v=elementary-context-reading';
import {elementaryLanguageContexts} from './shared/elementary-language-contexts.mjs?v=elementary-writing-review';

async function download(path) {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw Error('データを読み込めませんでした。');
  return response;
}

const grade = Number(document.body.dataset.kankenGrade);
const unitDedicated = grade >= 5 && grade <= 9;
const unitVersion = ({5:'early-unit-formats-1',6:'elementary-structure-negation'})[grade] || 'elementary-62';
try {
  const [markup,bank,curriculum,practice,unitPractice,reviewPractice,readingSources,writingSources,readingDetail,wordPractice,shared,homophone] = await Promise.all([
    download('grade-page.html?v=20261218-2').then(response => response.text()),
    download('../kanken' + grade + '/data/questions.json?v=20261219-' + (grade === 6 ? '6' : grade === 5 ? 'early-repeat' : '3')).then(response => response.json()),
    download('../data/curriculum.json').then(response => response.json()),
    [7,8,9].includes(grade) ?
      download('../kanken' + grade + '/data/whole-practice.json?v=' + (grade === 9 ? 'elementary-early-repeat' : grade === 7 ? 'elementary-early-vocabulary' : 'elementary-format-depth-1')).then(response => response.json()) : [],
    unitDedicated ?
      download('../kanken' + grade + '/data/unit-practice.json?v=' + unitVersion).then(response => response.json()) : [],
    grade === 5 ? Promise.all([
      import('./shared/grade5-radical-review.mjs').then(module => module.grade5RadicalReview),
      import('./shared/grade5-reading-review.mjs').then(module => module.grade5ReadingReview),
    ]).then(groups => groups.flat()) :
      grade === 6 ? Promise.all([
        import('./shared/elementary-radical-review.mjs').then(module => module.elementaryRadicalReview(grade)),
        import('./shared/grade6-reading-review.mjs').then(module => module.grade6ReadingReview).catch(()=>[]),
      ]).then(groups => groups.flat()) :
        grade >= 7 && grade <= 8 ? import('./shared/elementary-radical-review.mjs').then(module => module.elementaryRadicalReview(grade)) : [],
    grade >= 5 && grade <= 8 ? import('./shared/elementary-reading-sources.mjs?v=shared-reading-review-3').then(module => [...module.readingSourceReferences,...module.sharedReadingSourceReferences]).catch(()=>[]) : [],
    grade >= 5 && grade <= 8 ? import('./shared/elementary-writing-sources.mjs?v=elementary-repeat-contexts-6').then(module => module.sharedWritingSourceReferences).catch(()=>[]) : [],
    grade >= 5 && grade <= 8 ? import('./shared/elementary-reading-detail.mjs').then(module => module.elementaryReadingDetail(grade)).catch(()=>[]) : [],
    grade >= 5 && grade <= 9 ? import('./shared/grade7-word-reading.mjs?v=elementary-word-review-2').then(module => module.elementaryWordReadingReview(grade)) : [],
    import('./shared/elementary-shared-review.mjs?v=elementary-repeat-contexts-6'),
    grade<=8 ? import('./shared/elementary-homophone-contexts.mjs').then(module=>module.elementaryHomophoneContexts) : null
  ]);
  const shell = new DOMParser().parseFromString(markup,'text/html');
  document.querySelector('main').replaceChildren(shell.getElementById('grade-main').content.cloneNode(true));
  document.querySelector('footer').prepend(shell.getElementById('grade-credits').content.cloneNode(true));
  document.body.append(shell.getElementById('grade-dialogs').content.cloneNode(true));
  document.getElementById('grade-title').textContent = bank.title;
  document.getElementById('grade-scope').textContent = '小学1〜' + bank.schoolGrade + '年生の配当漢字 ' + bank.targetCount + '字';
  const homophonePractice=homophone ? homophone(curriculum,bank.schoolGrade) : [];
  startKanken({...bank,questions:[...bank.questions,...practice,...unitPractice,...shared.assignedElementaryPractice(grade)]},curriculum,{unitDedicated,reviewPractice:[...reviewPractice,...readingDetail,...wordPractice,...shared.sharedElementaryReviewFor(grade),...homophonePractice],readingSources,writingSources,languageContexts:elementaryLanguageContexts});
} catch (error) {
  document.getElementById('boot').textContent = '問題を読み込めませんでした。ページを開き直してください。';
  console.error(error);
}
