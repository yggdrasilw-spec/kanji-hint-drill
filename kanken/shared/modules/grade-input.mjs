import {radicalHint} from './radical-hint.mjs';
import {handwriting} from './handwriting.mjs?v=k10-input-1';
import {choicesUI, promptFor, readingControls} from './reading-choice.mjs?v=20261220-14';
import {strokeOrder} from './stroke-order.mjs?v=20261218-2';
import {examInkInput} from './exam-ink.mjs?v=20261218-2';

function node(tag,text = '',className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

const choiceCodes = 'アイウエオカキクケコサシスセソ';

export function sharedWordChoices(q,options,values,save,first) {
  const panel = node('div','','shared-word-choices');
  const slots = node('div','','options word-slots');
  const shelf = node('div');
  let active = q.items.findIndex((_,index) => !values[index]);
  if (active < 0) active = 0;
  const redraw = () => {
    for (const [index,slot] of [...slots.children].entries()) {
      const option = options.indexOf(values[index]);
      slot.textContent = (first+index)+'　'+q.items[index].word+(option < 0 ? '' : '　'+choiceCodes[option]);
      slot.setAttribute('aria-pressed',String(index === active));
    }
    shelf.replaceChildren(choicesUI(options,values[active],option => {
      values[active] = option;
      const next = q.items.findIndex((_,index) => index > active && !values[index]);
      if (next >= 0) active = next;
      save(values.slice());
      redraw();
      slots.children[active].focus();
    },(option,index) => choiceCodes[index]+'　'+option));
  };
  q.items.forEach((_,index) => {
    const slot = node('button');
    slot.type = 'button';
    slot.onclick = () => { active = index; redraw(); };
    slots.append(slot);
  });
  panel.append(slots,shelf);
  redraw();
  return panel;
}

export function gradeWriting(q,value,change,{handwriteTail,readKana,draft,saveDraft,friendly = false} = {}) {
  const group = node('div','','writing-problem');
  const text = node('div','','prompt-group');
  if (q.cue) text.append(radicalHint(q.id,{compact:true}) || node('p',q.cue,'prompt writing-cue'));
  if (q.givenKanji) text.append(node('p','○ ' + q.givenKanji,'prompt writing-cue'));
  if (!q.hidePrompt) {
    const target = q.underlineReading ? q.reading.replace(/[ぁ-ゖ]/gu,char =>
      String.fromCharCode(char.charCodeAt(0)+96)) : q.kanaTail ? q.reading : q.target;
    text.append(promptFor(target ? {...q,target} : q));
  }
  if (text.childElementCount) group.append(text);
  let written = Array.from({length:q.boxes},(_,index) => value?.[index] || []);
  let tail = value?.[q.boxes] || '';
  const update = () => change(q.kanaTail ? [...written,tail] : written);
  const board = handwriting(q.boxes,written,strokes => { written = strokes; update(); },{labels:q.boxLabels,friendly}).board;
  group.append(board);
  if (q.kanaTail && handwriteTail) {
    const tailPane = node('div','','okurigana-pane');
    tailPane.append(node('p','送り仮名'),readingControls(null,tail,next => {tail = next; update();},
      'handwriting',readKana,draft,saveDraft,4,{autoRead:true}));
    group.append(tailPane);
  } else if (q.kanaTail) {
    const suffix = node('input','','reading-input');
    suffix.autocomplete = 'off';
    suffix.value = tail;
    suffix.oninput = () => { tail = suffix.value; update(); };
    const label = node('label','送り仮名');
    label.append(suffix);
    text.append(label);
  }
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

function numberedChoiceLabel(text,index) {
  const number = String(index + 1);
  const style = number.length === 2 ? 'choice-number two-digits' : 'choice-number';
  const label = document.createDocumentFragment();
  label.append(node('span',number,style),'　',text);
  return label;
}

export function gradePart(q,choices,value,change,{paths,bank,session,settings,mode,readKana,draft,saveDraft}) {
  if (q.type === 'handwriting') return gradeWriting(session?.mock && q.practiceCue ? {...q,cue:null} : q,value,change,
    {friendly:bank.kankenGrade === 10,handwriteTail:session?.mock && session.examRevision && settings.kanaMode !== 'keyboard',readKana,draft,saveDraft});
  if (q.type === 'correction') return correctionInput(q,value,change);
  if (q.type === 'exam-ink') {
    const pane = node('div');
    if (q.word) pane.append(promptFor(q));
    pane.append(examInkInput(q,value,change,paths));
    return pane;
  }
  const code = (option,index) => choiceCodes[index] + '　' + option;
  if (q.type === 'compound-build') {
    const pane = node('div');
    pane.append(promptFor(q));
    const parts = [...(value || [])];
    if (q.examGroup && choices[0].every((letter,index) => letter === choices[1][index])) {
      let active = parts[0] && !parts[1] ? 1 : 0;
      const slots = node('div','','options');
      const bank = node('div');
      const redraw = () => {
        for (const [index,slot] of [...slots.children].entries()) {
          const option = choices[0].indexOf(parts[index]);
          slot.textContent = `${index+1}字目　${option < 0 ? '□' : code(parts[index],option)}`;
          slot.setAttribute('aria-pressed',String(index===active));
        }
        bank.replaceChildren(choicesUI(choices[0],parts[active],(letter) => {
          parts[active] = letter;
          if (active===0 && !parts[1]) active=1;
          change(parts.slice());
          redraw();
          slots.children[active].focus();
        },code));
      };
      for (let i=0;i<2;i++) {
        const slot = node('button');
        slot.type = 'button';
        slot.onclick = () => { active=i; redraw(); };
        slots.append(slot);
      }
      redraw();
      pane.append(slots,bank);
      return pane;
    }
    for (const [i,options] of choices.entries()) {
      pane.append(node('p',(i + 1) + '字目'),choicesUI(options,parts[i],letter => {
        parts[i] = letter;
        change(parts.slice());
      },session.mock ? code : undefined));
    }
    return pane;
  }
  if (q.type === 'stroke-order') {
    if (session.mock && session.examRevision) {
      const wrapper = node('div');
      const label = node('label',q.subtype === 'total-strokes' ? '総画数' : '何画目');
      const input = node('input','','stroke-number');
      input.inputMode = 'numeric';
      input.size = 3;
      input.maxLength = 2;
      input.value = value ?? '';
      input.oninput = () => {
        const digits = input.value.normalize('NFKC').replace(/[^0-9]/gu,'').slice(0,2);
        input.value = digits;
        change(digits ? Number(digits) : null);
      };
      label.append(input);
      wrapper.append(strokeOrder(q,paths(q.char),bank.digitMax,value,change,false,{diagramOnly:true}),label);
      return wrapper;
    }
    if (q.subtype === 'total-strokes' && q.label) {
      const wrapper = node('div');
      wrapper.append(node('p',q.label),strokeOrder(q,paths(q.char),bank.digitMax,value,change,false));
      return wrapper;
    }
    return strokeOrder(q,paths(q.char),bank.digitMax,value,change,!session.mock && settings.color);
  }
  const group = node('div');
  group.className = 'answer-part';
  const numbered = q.subtype === 'kana-spelling-2choice' || Boolean(q.choiceContext);
  const display = q.choiceContext && session.mock ? {...q,before:q.choiceContext.before,after:q.choiceContext.after} :
    session.mock && q.examWord ? {...q,word:q.examWord} : q;
  if (!q.hidePrompt) group.append(promptFor(display));
  if (q.type === 'choice-generic') {
    group.append(choicesUI(choices,value,change,(option,index) => {
      if (session.mock && q.choiceContext) return numberedChoiceLabel(q.choiceContext.before + option + q.choiceContext.after,index);
      return session.mock ? numbered ? numberedChoiceLabel(option,index) : code(option,index) : option;
    }));
  } else if (q.subtype === 'kana-spelling-2choice') {
    group.append(choicesUI(choices,value,change,session.mock ? (option,index)=>numberedChoiceLabel(option,index) : undefined));
  } else {
    const fill = q.readingBefore !== undefined || q.subtype === 'single-kana';
    const rows = fill ? 1 : bank.kankenGrade === 10 ? 3 : q.hidePrompt ? 4 : 7;
    group.append(readingControls(choices,value,change,mode,readKana,draft,saveDraft,rows,
      {autoRead:true,wrap:!fill && !q.hidePrompt && bank.kankenGrade < 10}));
  }
  return group;
}
