import {startKanken} from './shared/kanken-app.mjs?v=20261219-1';

async function download(path) {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw Error('データを読み込めませんでした。');
  return response;
}

const grade = Number(document.body.dataset.kankenGrade);
try {
  const [markup,bank,curriculum] = await Promise.all([
    download('grade-page.html?v=20261218-2').then(response => response.text()),
    download('../kanken' + grade + '/data/questions.json?v=' + (grade === 9 ? '20261219-1' : grade === 5 ? '20261218-3' : '20261218-2')).then(response => response.json()),
    download('../data/curriculum.json').then(response => response.json())
  ]);
  const shell = new DOMParser().parseFromString(markup,'text/html');
  document.querySelector('main').replaceChildren(shell.getElementById('grade-main').content.cloneNode(true));
  document.querySelector('footer').prepend(shell.getElementById('grade-credits').content.cloneNode(true));
  document.body.append(shell.getElementById('grade-dialogs').content.cloneNode(true));
  document.getElementById('grade-title').textContent = bank.title;
  document.getElementById('grade-scope').textContent = '小学1〜' + bank.schoolGrade + '年生の配当漢字 ' + bank.targetCount + '字';
  startKanken(bank,curriculum);
} catch (error) {
  document.getElementById('boot').textContent = '問題を読み込めませんでした。ページを開き直してください。';
  console.error(error);
}
