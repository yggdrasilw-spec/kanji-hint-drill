import {startKanken} from './shared/kanken-app.mjs?v=20261220-15';

async function download(path) {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw Error('データを読み込めませんでした。');
  return response;
}

const grade = Number(document.body.dataset.kankenGrade);
const unitDedicated = grade >= 5 && grade <= 9;
try {
  const [markup,bank,curriculum,practice,unitPractice] = await Promise.all([
    download('grade-page.html?v=20261218-2').then(response => response.text()),
    download('../kanken' + grade + '/data/questions.json?v=20261219-' + (grade === 6 ? '4' : '3')).then(response => response.json()),
    download('../data/curriculum.json').then(response => response.json()),
    [7,8,9].includes(grade) ?
      download('../kanken' + grade + '/data/whole-practice.json?v=20261220-11').then(response => response.json()) : [],
    unitDedicated ?
      download('../kanken' + grade + '/data/unit-practice.json?v=20261220-12').then(response => response.json()) : []
  ]);
  const shell = new DOMParser().parseFromString(markup,'text/html');
  document.querySelector('main').replaceChildren(shell.getElementById('grade-main').content.cloneNode(true));
  document.querySelector('footer').prepend(shell.getElementById('grade-credits').content.cloneNode(true));
  document.body.append(shell.getElementById('grade-dialogs').content.cloneNode(true));
  document.getElementById('grade-title').textContent = bank.title;
  document.getElementById('grade-scope').textContent = '小学1〜' + bank.schoolGrade + '年生の配当漢字 ' + bank.targetCount + '字';
  if (grade === 5) {
    const printCard = document.createElement('section');
    printCard.className = 'home-card';
    const heading = document.createElement('h2');
    heading.textContent = '紙で れんしゅう';
    const link = document.createElement('a');
    link.href = new URL('../kanken5/print.html', import.meta.url);
    link.textContent = 'B4プリント（印刷・PDF）';
    printCard.append(heading, link);
    document.querySelector('#home .home-grid').after(printCard);
  }
  startKanken({...bank,questions:[...bank.questions,...practice,...unitPractice]},curriculum,{unitDedicated});
} catch (error) {
  document.getElementById('boot').textContent = '問題を読み込めませんでした。ページを開き直してください。';
  console.error(error);
}
