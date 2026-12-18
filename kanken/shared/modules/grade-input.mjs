import {handwriting} from './handwriting.mjs?v=20261218-1';
import {choicesUI, promptFor, readingControls} from './reading-choice.mjs?v=20261218-1';
import {strokeOrder} from './stroke-order.mjs';

function node(tag,text = '',className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

export function gradeWriting(q,value,change) {
  const group = node('div','','writing-problem');
  const text = node('div','','prompt-group');
  if (q.cue) text.append(node('p',q.cue,'prompt writing-cue'));
  text.append(promptFor(q));
  group.append(text);
  const board = handwriting(q.boxes,value,strokes => {
    if (q.kanaTail) change([...strokes,suffix.value]);
    else change(strokes);
  }).board;
  const suffix = node('input');
  if (q.kanaTail) {
    suffix.className = 'reading-input';
    suffix.autocomplete = 'off';
    suffix.value = value?.[q.boxes] || '';
    const label = node('label','送り仮名');
    label.append(suffix);
    suffix.oninput = () => {
      const saved = Array.isArray(value) ? value.slice(0,q.boxes) : Array(q.boxes).fill(null);
      change([...saved,suffix.value]);
    };
    text.append(label);
    const notify = change;
    change = next => {
      value = next;
      notify(next);
    };
  }
  group.append(board);
  return group;
}

export function correctionInput(q,value,change) {
  const group = node('div');
  const sentence = node('p','','prompt');
  for (const [i,char] of [...q.text].entries()) {
    if (!/\p{Unified_Ideograph}/u.test(char)) {
      sentence.append(char);
      continue;
    }
    const button = node('button',char);
    button.setAttribute('aria-pressed',String(i === value?.[0]));
    button.onclick = () => {
      value = [i,value?.[1] || []];
      for (const other of sentence.querySelectorAll('button')) other.setAttribute('aria-pressed',String(other === button));
      change(value);
    };
    sentence.append(button);
  }
  const board = handwriting(1,[value?.[1]],parts => {
    value = [value?.[0] ?? null,parts[0]];
    change(value);
  });
  group.append(sentence,board.board);
  return group;
}

export function gradePart(q,choices,value,change,{paths,bank,session,settings,mode,readKana,draft,saveDraft}) {
  if (q.type === 'handwriting') return gradeWriting(q,value,change);
  if (q.type === 'correction') return correctionInput(q,value,change);
  if (q.type === 'compound-build') {
    const pane = node('div');
    pane.append(promptFor(q));
    const parts = [...(value || [])];
    for (const [i,options] of choices.entries()) {
      pane.append(node('p',(i + 1) + '字目'),choicesUI(options,parts[i],letter => {
        parts[i] = letter;
        change(parts.slice());
      }));
    }
    return pane;
  }
  if (q.type === 'stroke-order') {
    if (q.subtype === 'total-strokes' && q.label) {
      const wrapper = node('div');
      wrapper.append(node('p',q.label),strokeOrder(q,paths(q.char),bank.digitMax,value,change,false));
      return wrapper;
    }
    return strokeOrder(q,paths(q.char),bank.digitMax,value,change,!session.mock && settings.color);
  }
  const group = node('div');
  group.className = 'answer-part';
  group.append(promptFor(q));
  if (q.type === 'choice-generic') {
    group.append(choicesUI(choices,value,change));
  } else {
    group.append(readingControls(choices,value,change,mode,readKana,draft,saveDraft,bank.kankenGrade === 10 ? 3 : 7,{autoRead:bank.kankenGrade === 10, wrap:bank.kankenGrade === 9}));
  }
  return group;
}
