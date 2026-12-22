import {kanjivgView,referenceStrokes} from '../../../shared/kanjivg-view.mjs';
import {matchStrokes} from '../../../shape/matching.mjs';
import {resample} from '../../../core.mjs';
import {handwriting,inkCanvas} from './handwriting.mjs?v=all-grade-ink-1';

import {fitOverflowInk} from '../../../shared/ink-overflow.mjs';

const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
export const line = points => points.map(({x,y},index) => (index ? 'L' : 'M') + x + ' ' + y).join(' ');

function endingData(part,paths) {
  const source = paths(part.char);
  const points = referenceStrokes([source[part.stroke-1]])[0];
  const cut = 22;
  const remaining = points.slice(cut);
  return {source,remaining,guide:source.map((d,index) => index === part.stroke-1 ? line(points.slice(0,cut+1)) : d)};
}

export function guideFor(part,paths) {
  const {guide,remaining} = endingData(part,paths);
  const picture = kanjivgView(guide,{label:'一画の終わりが欠けた字'});
  const middle = remaining[Math.floor(remaining.length/2)];
  const ring = document.createElementNS('http://www.w3.org/2000/svg','circle');
  ring.setAttribute('cx',middle.x);
  ring.setAttribute('cy',middle.y);
  ring.setAttribute('r',Math.max(9,...remaining.map(point => distance(point,middle)+3)));
  ring.setAttribute('fill','none');
  ring.setAttribute('stroke','currentColor');
  ring.setAttribute('stroke-dasharray','3 2');
  picture.append(ring);
  picture.classList.add('exam-ink-guide');
  return picture;
}

export function radicalReference(part,paths) {
  const lines = referenceStrokes(part.indices.map(index => paths(part.char)[index-1]));
  const points = lines.flat();
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const scale = 78 / Math.max(right-left,bottom-top);
  return lines.map(stroke => stroke.map(p => ({x:54.5+(p.x-(left+right)/2)*scale,y:54.5+(p.y-(top+bottom)/2)*scale})));
}

export function examInkInput(part,value,change,paths) {
  const ending = part.inkKind === 'ending';
  const {board} = handwriting(1,[value],([strokes]) => change(strokes),{
    friendly:true,label:ending ? '丸の中の線の終わりを書く' : '部首の形を書く'
  });
  if (ending) board.querySelector('.ink-frame').prepend(guideFor(part,paths));
  return board;
}

export function examInkMark(part,strokes,paths) {
  if (!strokes?.length) return {status:'blank'};
  if (part.inkKind === 'radical') {
    strokes = fitOverflowInk(strokes);
    const reference = radicalReference(part,paths);
    if (strokes.length === reference.length) {
      const match = matchStrokes(strokes,reference);
      if (match.available && !match.extras.length && !match.missing.length && match.mean <= 8 &&
          match.matches.every(entry => entry.error < 12 && entry.rawPoints[0] === entry.points[0])) return {status:'correct'};
    }
  } else if (strokes.length === 1) {
    const {remaining} = endingData(part,paths);
    const answer = resample(remaining,16);
    const input = resample(strokes[0],16);
    const mean = input.reduce((sum,point,i) => sum+distance(point,answer[i]),0)/answer.length;
    if (mean < 3.8 && distance(input[0],answer[0]) < 6 && distance(input.at(-1),answer.at(-1)) < 4 &&
        distance(input[0],input.at(-1)) > 3) return {status:'correct'};
  }
  return {status:'review',text:'書いた線とお手本を見比べ、○か×を確かめましょう。'};
}

export function examInkComparison(part,strokes,paths) {
  const ending = part.inkKind === 'ending';
  const figures = document.createElement('div');
  figures.className = 'review-images';
  const attempt = document.createElement('div');
  attempt.className = 'ink-frame';
  if (ending) attempt.append(guideFor(part,paths));
  attempt.append(inkCanvas(strokes,'かいた 字',1,0,{keepCoordinates:ending}));
  const reference = ending ? paths(part.char) : radicalReference(part,paths).map(line);
  figures.append(attempt,kanjivgView(reference));
  return figures;
}
