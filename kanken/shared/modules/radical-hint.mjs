import {answers,hints,labels} from '../radical-hints/index.mjs';

export function radicalHint(questionId,{afterAnswer = false,compact = false,answerForm} = {}) {
  if (!questionId) return null;
  const form = afterAnswer ? answers[questionId] || answerForm : hints[questionId];
  if (!form) return null;

  const clue = document.createElement('p');
  clue.className = compact ? 'shared-radical writing-radical' : 'shared-radical';
  const image = document.createElement('img');
  image.className = 'radical-glyph';
  image.alt = '';
  image.src = new URL('../radical-hints/'+form+'.svg',import.meta.url);
  const label = document.createElement('span');
  label.className = 'radical-name';
  label.textContent = labels[form];
  clue.append(image,label);
  return clue;
}
