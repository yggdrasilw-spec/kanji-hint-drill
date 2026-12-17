import {normalizeReading} from '../../../reading.mjs';
import {handwriting} from './handwriting.mjs?v=20261217-2';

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

function kanaInput(value, change, readInk, draft, saveDraft, rows) {
  const container = el('div','','kana-writing');
  let strokes = draft || [];
  const commit = el('button','まとめて よみとる');
  const hint = el('div','','kana-candidates');
  hint.setAttribute('aria-live','polite');
  const update = next => {
    field.value = next;
    change(next);
  };
  const {board} = handwriting(1,[strokes],parts => {
    strokes = parts[0];
    saveDraft(strokes);
    update('');
    hint.replaceChildren();
    commit.disabled = !strokes.length;
  },{rows,label:'ひらがなを 上から 下へ かく ところ'});
  commit.disabled = !strokes.length;
  commit.onclick = async () => {
    const sample = strokes;
    const typed = field.value;
    commit.disabled = true;
    hint.textContent = 'よみとり中…';
    try {
      const candidates = await readInk(sample);
      if (!container.isConnected || strokes !== sample) return;
      if (field.value === typed && candidates.length) update(candidates[0]);
      if (!candidates.length) throw Error('no candidates');
      hint.replaceChildren(choicesUI(candidates,field.value,update));
    } catch {
      if (strokes === sample) hint.textContent = 'よみとれませんでした。キーボードでも こたえられるよ。';
    } finally {
      if (strokes === sample) commit.disabled = false;
    }
  };
  const field = keyboard(value,change);
  field.placeholder = 'よみとった こたえ';
  const tools = el('div','','kana-tools');
  tools.append(commit,field,board.querySelector('.ink-tools'),hint);
  container.append(board,tools);
  return container;
}

export function readingControls(choices, selected, change, mode, readInk, draft, saveDraft, rows) {
  if (mode === 'keyboard') return keyboard(selected,change);
  if (mode === 'handwriting') return kanaInput(selected,change,readInk,draft,saveDraft,rows);
  return choicesUI(choices,selected,change);
}

export function markReading(part, answer) {
  const value = typeof answer === 'string' ? normalizeReading(answer) : answer;
  return {status:value === '' || value == null ? 'blank' : value === part.answer ? 'correct' : 'wrong'};
}

