import {normalizeReading} from '../../../reading.mjs';
import {handwriting} from './handwriting.mjs';

function el(tag,text,cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

export function promptFor(question) {
  const prompt = el('p','','prompt');
  if (question.target) prompt.append(question.before,el('u',question.target),question.after);
  else if (question.reading) {
    const ruby = el('ruby','□');
    ruby.append(el('rt',question.reading));
    prompt.append(question.before,ruby,question.after);
  } else if (question.readingBefore !== undefined) {
    prompt.append(question.word,el('span',question.readingBefore + '□' + question.readingAfter,'fill-reading'));
  } else prompt.textContent = question.word || '';
  return prompt;
}

export function choicesUI(options, selected, onChange) {
  const group = el('div','','options');
  for (const option of options) {
    const button = el('button',option);
    button.type = 'button';
    button.setAttribute('aria-pressed',String(option === selected));
    button.onclick = () => {
      for (const child of group.children) child.setAttribute('aria-pressed',String(child === button));
      onChange(option);
    };
    group.append(button);
  }
  return group;
}

function keyboard(value, change) {
  const input = document.createElement('input');
  input.className = 'reading-input';
  input.type = 'text';
  input.setAttribute('aria-label','ひらがなの こたえ');
  input.autocomplete = 'off';
  input.value = value || '';
  input.oninput = () => change(input.value);
  return input;
}

function kanaInput(value, change, recognition) {
  const container = el('div','','kana-writing');
  let current = value || '', strokes = [], running = false;
  const {board,canvases} = handwriting(1,[],parts => { strokes = parts[0]; });
  const commit = el('button','ひらがなを よみとる');
  const remove = el('button','さいごの もじを けす');
  const hint = el('div','','kana-candidates');
  const update = next => {
    current = next;
    field.value = current;
    change(current);
  };
  remove.onclick = () => update([...current].slice(0,-1).join(''));
  commit.onclick = async () => {
    if (running || !strokes.length) return;
    running = true;
    commit.disabled = true;
    hint.textContent = 'よみとり中…';
    try {
      const predict = await recognition();
      const candidates = await predict(canvases[0],'kana');
      hint.replaceChildren(choicesUI(candidates.map(row => row.char),null,char => {
        update(current + char);
        hint.replaceChildren();
        board.querySelector('.ink-tools button:last-child').click();
      }));
    } catch {
      hint.textContent = 'よみとれませんでした。キーボードでも こたえられるよ。';
    } finally {
      commit.disabled = false;
      running = false;
    }
  };
  const field = keyboard(current,update);
  const row = el('div','','actions');
  row.append(commit,remove);
  // The typed field is also a fallback when the on-device model is unavailable.
  container.append(field,board,row,hint);
  return container;
}

export function readingControls(part, choices, selected, change, mode, recognition) {
  if (mode === 'keyboard') return keyboard(selected,change);
  if (mode === 'handwriting') return kanaInput(selected,change,recognition);
  return choicesUI(choices,selected,change);
}

export function markReading(part, answer) {
  const value = typeof answer === 'string' ? normalizeReading(answer) : answer;
  return {status:value === '' || value == null ? 'blank' : value === part.answer ? 'correct' : 'wrong'};
}

