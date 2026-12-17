import {createPracticeSound} from '../../practice-sound.mjs';
import {configureShapeData} from '../../shape-rules.mjs';
import {createRecognizer} from '../../shared/recognizer.mjs';
import {kanjivgView} from '../../shared/kanjivg-view.mjs';
import {judgeWriting} from '../../shared/writing-judge.mjs';
import {mockQuestions, practiceQuestions, scoreRows, secondsLeft, shuffle} from './kanken-runner.mjs';
import {createStorage} from './kanken-storage.mjs';
import {questionsThrough, unitsFor} from './unit-filter.mjs';
import {handwriting, inkCanvas} from './modules/handwriting.mjs';
import {markReading, promptFor, readingControls} from './modules/reading-choice.mjs';
import {strokeOrder} from './modules/stroke-order.mjs';

const $ = id => document.getElementById(id);
function element(tag,text = '',className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, action) {
  const node = element('button',text);
  node.type = 'button';
  node.onclick = action;
  return node;
}
const symbols = {correct:'○',review:'△',wrong:'×',blank:'みかいとう',unavailable:'ようかくにん'};
const hasAnswer = value => Array.isArray(value) ? value.some(part => Array.isArray(part) ? part.length : hasAnswer(part)) :
  value != null && String(value).trim() !== '';
const read = async path => {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw Error('データを よみこめません。');
  return response.json();
};

export function startKanken(bank,curriculum) {
  const storage = createStorage(bank.kankenGrade,() => {
    $('storage-message').textContent = 'この ブラウザーに ほぞん できません。';
    $('storage-message').hidden = false;
  });
  const {state} = storage;
  const settings = state.settings;
  const sound = createPracticeSound(settings.sound);
  const byId = new Map(bank.questions.map(q => [q.id,q]));
  const sections = new Map(bank.sections.map(section => [section.id,section]));
  const sectionFor = q => sections.get(q.sectionId);
  const paths = char => curriculum.glyphs[char]?.paths || [];
  const questionTotal = bank.sections.reduce((sum,s) => sum + s.mockCount * s.parts,0);
  let recognitionPromise, shapePromise, session, result, busy = false, checked = null;

  function recognition() {
    if (!recognitionPromise) recognitionPromise = createRecognizer().catch(error => {
      recognitionPromise = null;
      throw error;
    });
    return recognitionPromise;
  }

  async function shapeReady() {
    if (!shapePromise) {
      shapePromise = Promise.all([read('../../data/shape-components.json'),read('../../data/shape-rules.json')])
        .then(([components,rules]) => configureShapeData(components,rules)).catch(error => {
          shapePromise = null;
          throw error;
        });
    }
    await shapePromise;
  }

  function show(id) {
    for (const page of ['home','play','result']) $(page).hidden = page !== id;
    if (id !== 'play') window.scrollTo(0,0);
  }

  function settingsChanged() {
    document.body.dataset.vertical = settings.vertical;
    document.body.dataset.left = settings.left;
    sound.setEnabled(settings.sound);
    storage.save();
    if (!$('play').hidden && !busy && !checked) renderQuestion(false);
  }

  function formatBar(title,points,possible) {
    const label = element('label',title + '  ' + (possible ? points + '/' + possible : '—'));
    const meter = document.createElement('meter');
    meter.max = possible || 1;
    meter.value = points;
    label.append(meter);
    return label;
  }

  function poolForPractice() {
    const pool = bank.questions.filter(q => q.sectionId === $('section').value);
    return questionsThrough(pool,curriculum,bank.schoolGrade,$('unit').value);
  }

  function refreshPool() {
    const pool = poolForPractice();
    const count = pool.reduce((sum,q) => sum + sectionFor(q).parts,0);
    $('available').textContent = count ? count + 'もん あります。' : 'この たんげんには もんだいが ありません。';
    $('start-practice').disabled = !pool.length;
  }

  function savedTest() {
    const saved = state.saved;
    return saved?.ids?.length && saved.ids.every(id => byId.has(id)) ? saved : null;
  }

  function home() {
    show('home');
    refreshPool();
    const saved = savedTest();
    $('resume-mock').hidden = $('discard-mock').hidden = !saved;
    $('start-mock').hidden = !!saved;
    $('last-result').hidden = !state.lastResult?.rows?.every(row => byId.has(row.id));
    const best = state.history.reduce((max,row) => Math.max(max,row.score),0);
    const passes = state.history.filter(row => row.score >= bank.passScore).length;
    $('summary').textContent = state.history.length ? 'さいこう ' + best + '/' + bank.maxScore + 'てん ・ ごうかくの めやすに ' + passes + 'かい とうたつ' :
      'もぎテストを おえると、ここに てんすうが のこるよ。';
    $('accuracy').replaceChildren(...bank.sections.map(s => {
      const row = state.attempts[s.id];
      return formatBar(s.title,row?.correct || 0,row?.attempted || 0);
    }));
    const weak = weakPool();
    $('start-weak').disabled = !weak.length;
    $('weak-description').textContent = weak.length ? weak.length + 'つの もんだいを ふりかえろう。' :
      'まちがえた もんだいを、あとで ここから れんしゅう できるよ。';
  }

  function weakPool() {
    return bank.questions.filter(q => state.weak[q.id] > 0)
      .sort((a,b) => state.weak[b.id] - state.weak[a.id]);
  }

  function persistTest() {
    if (session.mock) {
      state.saved = session;
      storage.save();
    }
  }

  function begin(items,mock = false) {
    if (!items.length) return;
    const duration = bank.timeLimitMinutes * 60000;
    session = {id:crypto.randomUUID(),mock,ids:items.map(q => q.id),index:0,answers:{},rows:{},
      remaining:duration,deadline:mock ? Date.now() + duration : null,choices:{}};
    for (const q of items) {
      if (q.type === 'handwriting' || q.type === 'stroke-order') continue;
      session.choices[q.id] = (q.pair || [q]).map(part => shuffle(part.choices));
    }
    openSession();
  }

  function openSession() {
    checked = null;
    busy = false;
    sound.unlock();
    if (session.ids.some(id => byId.get(id).type === 'handwriting')) {
      recognition().catch(() => {});
      shapeReady().catch(() => {});
    }
    show('play');
    persistTest();
    renderQuestion();
    tick();
  }

  function answerTo(q,value) {
    session.answers[q.id] = value;
    persistTest();
    if (!session.mock) $('check').disabled = !hasAnswer(value);
  }

  function numberAt(index) {
    const q = byId.get(session.ids[index]);
    const positions = session.ids.slice(0,index).map(id => byId.get(id))
      .filter(item => item.sectionId === q.sectionId);
    const first = positions.reduce((sum,item) => sum + sectionFor(item).parts,1);
    return {first,last:first + sectionFor(q).parts - 1};
  }

  function renderQuestion(focus = true) {
    const q = byId.get(session.ids[session.index]);
    const section = sectionFor(q);
    const {first,last} = numberAt(session.index);
    const count = session.ids.filter(id => byId.get(id).sectionId === q.sectionId).length * section.parts;
    const answer = session.answers[q.id];
    $('play-title').textContent = 'だいもん ' + section.sectionNo + '　' + section.title;
    $('progress').textContent = (last > first ? first + '・' + last : first) + ' / ' + count + 'もん';
    $('progress-bar').max = session.ids.length;
    $('progress-bar').value = session.index + 1;
    $('instruction').textContent = q.subtype === 'total-strokes' ? 'ぜんぶで なんかく あるかな？' : section.instruction;
    $('question').inert = false;
    $('question').dataset.question = q.id;
    $('question').replaceChildren();
    $('feedback').replaceChildren();
    $('play-status').textContent = '';
    $('timer-controls').hidden = !session.mock;
    $('submit').hidden = !session.mock;
    $('previous').hidden = !session.mock;
    $('previous').disabled = session.index === 0;
    $('check').hidden = session.mock;
    $('reveal').hidden = session.mock;
    $('check').disabled = !hasAnswer(answer);
    $('next').hidden = !session.mock;
    $('next').disabled = session.mock && session.index === session.ids.length - 1;
    $('next').textContent = 'つぎへ';
    if (q.type === 'stroke-order') {
      $('question').append(strokeOrder(q,paths(q.char),bank.digitMax,answer,value => answerTo(q,value),!session.mock && settings.color));
    } else if (q.type === 'handwriting') {
      const group = element('div','','writing-problem');
      const text = element('div','','prompt-group');
      if (q.cue) text.append(element('p',q.cue));
      text.append(promptFor(q));
      group.append(text,handwriting(q.boxes,answer,value => answerTo(q,value)).board);
      $('question').append(group);
    } else {
      const parts = q.pair || [q];
      const values = q.pair ? [...(answer || [])] : [answer];
      for (const [index,part] of parts.entries()) {
        const group = element('div','',q.pair ? 'problem-part problem-pair' : 'problem-part');
        group.append(promptFor(part));
        const mode = q.subtype === 'kana-spelling-2choice' ? 'choice' : settings.kanaMode;
        group.append(readingControls(part,session.choices[q.id][index],values[index],value => {
          values[index] = value;
          answerTo(q,q.pair ? values.slice() : value);
        },mode,recognition));
        $('question').append(group);
      }
    }
    if (focus) $('play-title').focus({preventScroll:true});
  }

  async function evaluate(q,value) {
    let marks;
    if (q.type === 'handwriting') {
      marks = [];
      for (const [i,char] of [...q.answer].entries()) {
        try {
          if (value?.[i]?.length) {
            await shapeReady();
            marks.push(await judgeWriting(char,value[i],paths(char),await recognition()));
          } else marks.push({status:'blank'});
        } catch {
          marks.push({status:'unavailable',text:'じどうで よみとれませんでした。おてほんと くらべてね。'});
        }
      }
    } else if (q.pair) marks = q.pair.map((part,i) => markReading(part,value?.[i]));
    else marks = [markReading(q,value)];
    return {id:q.id,sectionId:q.sectionId,answer:value ?? null,marks};
  }

  function lock(locked) {
    busy = locked;
    $('play').inert = locked;
    if (locked) $('check').disabled = true;
  }

  async function checkPractice(reveal = false) {
    if (busy || checked) return;
    const q = byId.get(session.ids[session.index]);
    const value = reveal ? undefined : session.answers[q.id];
    if (!reveal && !hasAnswer(value)) return;
    lock(true);
    $('play-status').textContent = 'こたえを みています…';
    checked = await evaluate(q,value);
    session.rows[q.id] = checked;
    $('play-status').textContent = '';
    lock(false);
    showFeedback(q,checked);
  }

  function showFeedback(q,row) {
    const correct = row.marks.every(mark => mark.status === 'correct');
    const text = row.marks.map((mark,i) => symbols[mark.status] + ' ' +
      (mark.text || 'こたえは「' + (q.pair?.[i].answer ?? q.answer) + '」')).join('　');
    $('feedback').append(element('p',correct ? '○ ばっちり！' : text));
    if (q.explanation) $('feedback').append(element('p',q.explanation));
    if (q.type === 'stroke-order') $('feedback').append(kanjivgView(paths(q.char),{animate:true}));
    if (q.type === 'handwriting' && !correct) {
      [...q.answer].forEach((char,i) => {
        const frame = $('question').querySelectorAll('.ink-frame')[i];
        if (frame) frame.prepend(kanjivgView(paths(char)));
        $('feedback').append(kanjivgView(paths(char),{animate:true}));
      });
    }
    $('question').inert = true;
    $('check').hidden = true;
    $('reveal').hidden = true;
    $('next').hidden = false;
    $('next').textContent = session.index === session.ids.length - 1 ? 'ふりかえりへ' : 'つぎへ';
    if (q.type === 'handwriting' && !correct) {
      $('feedback').append(button('かきなおす',() => retry(q)));
    }
    sound.play(correct ? 'correct' : 'compare');
  }

  function next(offset) {
    if (busy) return;
    if (!session.mock && !checked) return;
    const index = session.index + offset;
    if (index === session.ids.length) {
      if (!session.mock) finish();
      return;
    }
    if (index < 0) return;
    checked = null;
    session.index = index;
    persistTest();
    $('question').inert = false;
    renderQuestion();
  }

  async function finish() {
    if (busy || !session) return;
    lock(true);
    $('play-status').textContent = 'こたえを まとめています…';
    try {
      const rows = [];
      for (const id of session.ids) {
        const q = byId.get(id);
        rows.push(session.rows[id] || await evaluate(q,session.answers[id]));
      }
      result = {id:session.id,date:Date.now(),mock:session.mock,rows};
      tally();
      storage.finish(result);
      sound.play('finish');
      renderResult();
    } finally {
      lock(false);
    }
  }

  function tally() {
    result.sections = scoreRows(result.rows,bank,result.mock);
    result.score = result.sections.reduce((sum,row) => sum + row.points,0);
  }

  function updateScore() {
    const possible = result.sections.reduce((sum,row) => sum + row.possible,0);
    $('result-score').textContent = result.score + ' / ' + possible + 'てん' +
      (result.mock && result.score >= bank.passScore ? '　ごうかくの めやすに とどいたよ！' : '');
    $('result-bars').replaceChildren(...result.sections.filter(row => row.possible).map(row => formatBar(row.title,row.points,row.possible)));
  }

  function comparison(char,strokes) {
    const group = element('div','','review-images');
    const self = element('figure'), model = element('figure');
    self.append(inkCanvas(strokes),element('figcaption','かいた 字'));
    model.append(kanjivgView(paths(char)),element('figcaption','おてほん'));
    group.append(self,model);
    return group;
  }

  function renderResult() {
    show('result');
    updateScore();
    $('review').replaceChildren();
    const counter = new Map();
    for (const row of result.rows) {
      const q = byId.get(row.id);
      const section = sectionFor(q);
      const number = (counter.get(section.id) || 0) + 1;
      counter.set(section.id,number + section.parts - 1);
      const review = element('details');
      const statusText = mark => mark.manual === undefined ? symbols[mark.status] : mark.manual ? '○' : '×';
      const summaryText = () => 'だいもん ' + section.sectionNo + ' ・ ' + number +
        (q.pair ? '・' + (number + 1) : '') + '　' + row.marks.map(statusText).join(' ');
      const summary = element('summary',summaryText());
      review.append(summary);
      if (q.type === 'stroke-order') review.append(kanjivgView(paths(q.char),{highlight:q.highlightStroke}));
      for (const [index,part] of (q.pair || [q]).entries()) {
        review.append(promptFor(part));
        const mark = row.marks[index];
        const answer = q.type === 'handwriting' ? [...q.answer][index] : part.answer;
        const userValue = q.pair ? row.answer?.[index] : row.answer;
        if (q.type !== 'handwriting' && hasAnswer(userValue)) review.append(element('p','えらんだ こたえ　' + userValue));
        review.append(element('p',symbols[mark.status] + '　こたえは「' + answer + '」','mark-' + mark.status));
        if (q.type !== 'handwriting') continue;
        if (mark.text) review.append(element('p',mark.text));
        review.append(comparison(answer,row.answer?.[index]));
        if (result.mock && ['review','unavailable'].includes(mark.status)) {
          const label = element('label','先生や おうちの 人と たしかめる');
          const select = document.createElement('select');
          for (const [value,text] of [['auto','じどうの てんすう'],['yes','○にする'],['no','×にする']]) select.add(new Option(text,value));
          select.value = mark.manual === undefined ? 'auto' : mark.manual ? 'yes' : 'no';
          select.onchange = () => {
            if (select.value === 'auto') delete mark.manual;
            else mark.manual = select.value === 'yes';
            summary.textContent = summaryText();
            tally();
            updateScore();
            storage.finish(result,false);
          };
          label.append(select);
          review.append(label);
        }
      }
      if (q.type === 'handwriting') review.append(button('もういちど かく',() => retry(q)));
      if (q.explanation) review.append(element('p',q.explanation));
      $('review').append(review);
    }
    $('result-title').focus();
  }

  function retry(q) {
    let strokes = [];
    const {board} = handwriting(q.boxes,[],value => {
      strokes = value;
      check.disabled = !hasAnswer(strokes);
    });
    const response = element('p');
    response.setAttribute('role','status');
    const check = button('こたえあわせ',async () => {
      const attempt = strokes;
      check.disabled = true;
      board.inert = true;
      response.textContent = 'みています…';
      try {
        const row = await evaluate(q,attempt);
        response.textContent = row.marks.map(mark => symbols[mark.status] + ' ' + (mark.text || '')).join('　');
      } finally {
        board.inert = false;
        check.disabled = false;
      }
    });
    check.disabled = true;
    $('retry-area').replaceChildren(promptFor(q),board,check,response);
    $('retry-dialog').showModal();
  }

  function tick() {
    if (!session?.mock || $('play').hidden) return;
    const seconds = secondsLeft(session);
    $('timer').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
    $('timer').hidden = settings.hideTime;
    $('toggle-clock').textContent = settings.hideTime ? 'じかんを みる' : 'じかんを かくす';
    $('toggle-timer').textContent = session.deadline === null ? 'とけいを うごかす' : 'とけいを とめる';
    if (seconds === 0 && !busy) {
      if ($('confirm-dialog').open) $('confirm-dialog').close('cancel');
      if ($('jump-dialog').open) $('jump-dialog').close();
      if ($('settings').open) $('settings').close();
      finish();
    }
  }

  function pause() {
    session.remaining = Math.max(0,session.deadline - Date.now());
    session.deadline = null;
  }

  function confirm(title, label, action) {
    const dialog = $('confirm-dialog');
    $('confirm-title').textContent = title;
    $('confirm-ok').textContent = label;
    dialog.returnValue = 'cancel';
    dialog.onclose = () => { if (dialog.returnValue === 'ok') action(); };
    dialog.showModal();
  }

  $('jump').onclick = () => {
    $('jump-list').replaceChildren(...bank.sections.map(section => {
      const group = element('section');
      group.append(element('h3',section.sectionNo + '　' + section.title));
      const grid = element('div','','jump-grid');
      session.ids.forEach((id,index) => {
        if (byId.get(id).sectionId !== section.id) return;
        const {first,last} = numberAt(index);
        const node = button(first === last ? first : first + '・' + last,() => {
          $('jump-dialog').close();
          session.index = index;
          persistTest();
          renderQuestion();
        });
        if (hasAnswer(session.answers[id])) node.dataset.answered = '';
        node.setAttribute('aria-current',String(session.index === index));
        grid.append(node);
      });
      group.append(grid);
      return group;
    }));
    $('jump-dialog').showModal();
  };

  for (const section of bank.sections) $('section').add(new Option(section.sectionNo + '　' + section.title,section.id));
  $('unit').add(new Option('ぜんぶの たんげん',''));
  for (const unit of unitsFor(curriculum,bank.schoolGrade)) {
    $('unit').add(new Option(unit.volume + '・' + unit.title + ' まで',unit.id));
  }
  $('section').onchange = $('unit').onchange = refreshPool;
  $('mock-details').textContent = questionTotal + 'もん ・ ' + bank.timeLimitMinutes + 'ぷん ・ ' + bank.maxScore + 'てん';
  $('start-practice').onclick = () => begin(practiceQuestions(poolForPractice(),Number($('count').value)));
  $('start-mock').onclick = () => begin(mockQuestions(bank),true);
  $('start-weak').onclick = () => begin(weakPool().slice(0,10));
  $('resume-mock').onclick = () => {
    session = savedTest();
    if (!session) return;
    if (session.resumeClock) {
      session.deadline = Date.now() + session.remaining;
      delete session.resumeClock;
    }
    openSession();
  };
  $('discard-mock').onclick = () => confirm('中だんした テストを けす？','けす',() => {
    state.saved = null;
    storage.save();
    home();
  });
  $('leave-play').onclick = () => {
    if (session.mock) {
      if (session.deadline !== null) {
        pause();
        session.resumeClock = true;
      }
      persistTest();
      home();
    } else confirm('れんしゅうを おえる？','ホームへ',home);
  };
  $('submit').onclick = () => confirm('もぎテストを おえる？','こたえあわせ',finish);
  $('check').onclick = () => checkPractice();
  $('reveal').onclick = () => checkPractice(true);
  $('previous').onclick = () => next(-1);
  $('next').onclick = () => next(1);
  $('result-home').onclick = home;
  $('last-result').onclick = () => { result = state.lastResult; renderResult(); };
  $('export-records').onclick = storage.exportRecords;
  $('toggle-timer').onclick = () => {
    if (session.deadline === null) session.deadline = Date.now() + session.remaining;
    else pause();
    persistTest();
    tick();
  };
  $('toggle-clock').onclick = () => {
    settings.hideTime = !settings.hideTime;
    storage.save();
    tick();
  };
  $('open-settings').onclick = () => $('settings').showModal();
  for (const input of $('settings').querySelectorAll('[data-setting]')) {
    const property = input.dataset.setting;
    input.checked = settings[property];
    input.onchange = () => { settings[property] = input.checked; settingsChanged(); };
  }
  $('kana-mode').value = settings.kanaMode;
  $('kana-mode').onchange = () => { settings.kanaMode = $('kana-mode').value; settingsChanged(); };
  settingsChanged();
  $('boot').hidden = true;
  home();
  setInterval(tick,250);
}

