import {referenceStrokes} from '../shared/kanjivg-view.mjs';
import {paintInk} from '../shared/writing-judge.mjs';
import {matchStrokes} from '../shape/matching.mjs';

const confirm = {status:'review',text:'字の形をお手本と見比べて確認しましょう。'};

function barIdentity(geometry) {
  if (!geometry.available || geometry.missing.length || geometry.extras.length) return;
  const bars = geometry.matches?.slice(0,2).map(stroke => {
    if (!stroke || stroke.error > 12) return null;
    const x = stroke.points.map(point => point.x);
    const y = stroke.points.map(point => point.y);
    const width = Math.max(...x) - Math.min(...x);
    if (width < 3 * (Math.max(...y) - Math.min(...y))) return null;
    return {width, middle:(Math.max(...y) + Math.min(...y)) / 2};
  });
  if (!bars || bars.length !== 2 || bars.some(bar => !bar)) return;
  const [upper,lower] = bars.sort((a,b) => a.middle-b.middle);
  if (lower.middle-upper.middle < 5 || Math.abs(upper.width-lower.width) < .12 * Math.max(upper.width,lower.width)) return;
  return upper.width < lower.width ? '未' : '末';
}

export function assessGrade4Writing(char,predictions,geometry,acceptedForms = []) {
  const [first,second] = predictions;
  if (!first || first.confidence < .80 || first.confidence - (second?.confidence ?? 0) < .55) return confirm;
  const sameShape = geometry.available && geometry.mean <= 7 && !geometry.missing.length && !geometry.extras.length;
  if (['未','末'].includes(char) && ['未','末'].includes(first.char)) {
    const identity = barIdentity(geometry);
    if (first.char !== identity) return confirm;
    if (identity !== char) return {status:'wrong',text:'「未」は上の横画が短く、「末」は下の横画が短い字です。'};
  }
  if (first.char === char || acceptedForms.includes(first.char)) return sameShape ? {status:'correct'} : confirm;
  return sameShape ? confirm : {status:'wrong',text:'お手本の漢字と見比べましょう。'};
}

export async function judgeGrade4Writing(char,strokes,paths,recognize,acceptedForms) {
  if (!paths.length) return {status:'unavailable',text:'お手本のデータを読み込めませんでした。'};
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 480;
  paintInk(canvas,strokes);
  const predictions = await recognize(canvas);
  const geometry = matchStrokes(strokes,referenceStrokes(paths));
  return assessGrade4Writing(char,predictions,geometry,acceptedForms);
}
