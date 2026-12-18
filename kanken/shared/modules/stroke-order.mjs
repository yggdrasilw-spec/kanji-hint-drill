import {kanjivgView} from '../../../shared/kanjivg-view.mjs';
import {choicesUI} from './reading-choice.mjs';

export function strokeOrder(question, paths, max, value, change, color, {diagramOnly = false} = {}) {
  const group = document.createElement('div');
  group.className = 'stroke-problem';
  const diagram = kanjivgView(paths,{highlight:question.highlightStroke,color,label:'ひつじゅんの もんだい'});
  group.append(diagram);
  if (!diagramOnly) group.append(choicesUI(Array.from({length:max},(_,i) => i + 1),value,change));
  return group;
}

