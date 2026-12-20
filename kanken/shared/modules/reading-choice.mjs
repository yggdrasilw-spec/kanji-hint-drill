import {normalizeReading} from '../../../reading.mjs';
import {handwriting} from './handwriting.mjs?v=20261218-2';

function el(tag,text,cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

export function promptFor(question) {
  const prompt = el('p','','prompt');
  if (question.blankWithoutReading) prompt.textContent = question.before + '□' + question.after;
  else if (question.target) prompt.append(question.before,el('u',question.target),question.after);
  else if (question.reading) {
    const ruby = el('ruby','□');
    ruby.append(el('rt',question.reading));
    prompt.append(question.before,ruby,question.after);
  } else if (question.readingBefore !== undefined) {
    prompt.append(question.word,el('span',question.readingBefore + '□' + question.readingAfter,'fill-reading'));
  } else prompt.textContent = question.word || '';
  return prompt;
}

export function choicesUI(options, selected, onChange, label = option => option) {
  const group = el('div','','options');
  for (const [index,option] of options.entries()) {
    const button = el('button');
    button.append(label(option,index));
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

function kanaInput(value, change, readInk, draft, saveDraft, rows, {autoRead = false, wrap = false} = {}) {
  const container = el('div','','kana-writing' + (wrap ? ' kana-wrap' : ''));
  let strokes = draft || [];
  let timer, revision = 0;
  let inFlight = Promise.resolve();
  const commit = el('button','まとめて よみとる');
  commit.type = 'button';
  const hint = el('div','','kana-candidates');
  hint.setAttribute('aria-live','polite');
  const cancel = () => {
    clearTimeout(timer);
    commit.disabled = !strokes.length;
    return ++revision;
  };
  const field = keyboard(value,change);
  field.oninput = () => {
    cancel();
    change(field.value);
    hint.replaceChildren();
  };
  const update = next => {
    field.value = next;
    change(next);
  };
  const splitAt = 4 * 109;
  const offset = (stroke,y) => stroke.map(point => ({x:point.x,y:point.y+y}));
  const initial = wrap ? [
    strokes.filter(stroke => stroke[0]?.y < splitAt),
    strokes.filter(stroke => stroke[0]?.y >= splitAt).map(stroke => offset(stroke,-splitAt))
  ] : [strokes];
  const {board} = handwriting(initial.length,initial,parts => {
    cancel();
    strokes = wrap ? [...parts[0], ...parts[1].map(stroke => offset(stroke,splitAt))] : parts[0];
    saveDraft(strokes);
    update('');
    hint.replaceChildren();
    commit.disabled = !strokes.length;
    if (autoRead && strokes.length) timer = setTimeout(() => recognizeInk(false),850);
  },{rows:wrap ? [4,rows-4] : rows,onStart:cancel,
    label:wrap ? undefined : 'ひらがなを うえから かく ところ'});
  if (wrap) {
    board.querySelectorAll('canvas').forEach((canvas,i) =>
      canvas.setAttribute('aria-label',i ? 'ひらがな 続きの列' : 'ひらがな 最初の列'));
  }
  commit.disabled = !strokes.length;
  function recognizeInk(manual) {
    const sample = strokes;
    if (!sample.length) return;
    const id = cancel();
    const current = () => revision === id && strokes === sample && container.isConnected &&
      !container.closest('[inert]');
    commit.disabled = true;
    if (manual) hint.textContent = 'よみとり中…';
    inFlight = inFlight.then(async () => {
      try {
        if (!current()) return;
        const candidates = await readInk(sample);
        if (!current()) return;
        if (!candidates.length) throw Error('no candidates');
        update(candidates[0]);
        hint.replaceChildren(choicesUI(candidates,field.value,next => { cancel(); update(next); }));
      } catch {
        if (manual && current()) hint.textContent = 'よみとれませんでした。キーボードでも かけます。';
      } finally {
        if (revision === id) commit.disabled = false;
      }
    });
  }
  commit.onclick = () => recognizeInk(true);
  field.placeholder = 'よみとった こたえ';
  const tools = el('div','','kana-tools');
  tools.append(commit,field);
  if (!wrap) tools.append(board.querySelector('.ink-tools'));
  tools.append(hint);
  container.append(board,tools);
  return container;
}

export function readingControls(choices, selected, change, mode, readInk, draft, saveDraft, rows, options) {
  if (mode === 'keyboard') return keyboard(selected,change);
  if (mode === 'handwriting') return kanaInput(selected,change,readInk,draft,saveDraft,rows,options);
  return choicesUI(choices,selected,change);
}

export function markReading(part, answer) {
  const value = typeof answer === 'string' ? normalizeReading(answer) : answer;
  return {status:value === '' || value == null ? 'blank' : value === part.answer ? 'correct' : 'wrong'};
}

