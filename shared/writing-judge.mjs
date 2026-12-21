import {analyzeCharacterWriting, checkCharacterShape} from '../shape-rules.mjs';
import {canonicalKanji} from './recognizer.mjs';
import {referenceStrokes} from './kanjivg-view.mjs';
import {fitOverflowInk} from './ink-overflow.mjs';

export function paintInk(canvas, strokes, rows = 1, bleed = 0) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / (109 + 2 * bleed), canvas.height / (109 * rows + 2 * bleed));
  if (bleed) ctx.translate(bleed,bleed);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = ctx.fillStyle = '#263a32';
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const stroke of strokes) {
    const [first, ...rest] = stroke;
    ctx.beginPath();
    if (rest.length && rest.some(p => p.x !== first.x || p.y !== first.y)) {
      ctx.moveTo(first.x, first.y);
      for (const point of rest) ctx.lineTo(point.x, point.y);
      ctx.stroke();
    } else {
      ctx.arc(first.x, first.y, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export async function judgeWriting(char, strokes, paths, recognize, {childFriendly = false} = {}) {
  if (!strokes?.length) return {status:'blank', text:'こたえが かいて いないよ。'};
  strokes = fitOverflowInk(strokes);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 480;
  paintInk(canvas, strokes);
  const predictions = await recognize(canvas);
  const rank = predictions.slice(0, 3).findIndex(p => canonicalKanji(p.char) === char);
  const reference = referenceStrokes(paths);
  const shape = checkCharacterShape(char, strokes, reference);
  const analysis = analyzeCharacterWriting(char, strokes, reference);
  if (rank < 0 || shape.layers?.identity === 'fail') {
    return {status:'wrong', text:shape.text || 'おてほんと くらべて みよう。'};
  }
  if (childFriendly && rank === 0 && !['count','shape'].includes(analysis.type)) {
    const advice = analysis.type !== 'good' ? analysis.text :
      shape.writingChecks.find(check => check.status === 'fail')?.text;
    return {status:'correct', text:advice ? 'はなまる！ ' + advice : 'はなまる！'};
  }
  if (rank === 0 && analysis.type === 'good' && shape.layers?.identity === 'pass' &&
      !shape.writingChecks.some(check => check.status === 'fail')) {
    return {status:'correct', text:'ばっちり！'};
  }
  return {status:'review', text:analysis.type !== 'good' ? analysis.text :
    shape.text || 'かいた 字を おてほんと くらべよう。'};
}

