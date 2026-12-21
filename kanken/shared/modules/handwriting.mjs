import {paintInk} from '../../../shared/writing-judge.mjs?v=k10-input-1';
import {fitOverflowInk, inkPoint} from '../../../shared/ink-overflow.mjs';

export function inkCanvas(strokes = [], label = 'かいた 字', rows = 1, bleed = 0, {keepCoordinates = false} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = Math.round(480 * (109 * rows + 2 * bleed) / (109 + 2 * bleed));
  canvas.setAttribute('aria-label',label);
  paintInk(canvas,bleed || keepCoordinates ? strokes ?? [] : fitOverflowInk(strokes ?? [],rows),rows,bleed);
  return canvas;
}

function control(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.onclick = action;
  return button;
}

function controlLabel(text) {
  const label = document.createElement('span');
  label.className = 'ink-label';
  label.textContent = text;
  return label;
}

export function handwriting(boxes, existing, change, {rows: rowCounts = 1, label, labels, onStart, friendly = false} = {}) {
  const board = document.createElement('div');
  board.className = 'writing-board' + (friendly ? ' friendly-ink-board' : '');
  // One board owns one active stroke; crossing another square never transfers it.
  let owner = null;
  const saved = Array.from({length:boxes}, (_, i) => existing?.[i] || []);
  const canvases = [];
  for (let index = 0; index < boxes; index++) {
    const rows = Array.isArray(rowCounts) ? rowCounts[index] : rowCounts;
    const tile = document.createElement('div');
    const frame = document.createElement('div');
    frame.className = 'ink-frame';
    const bleed = friendly ? 20 : 0;
    if (friendly) {
      frame.classList.add('friendly-ink-frame');
      frame.style.setProperty('--ink-inset-x',100 * bleed / (109 + 2 * bleed) + '%');
      frame.style.setProperty('--ink-inset-y',100 * bleed / (rows * 109 + 2 * bleed) + '%');
    }
    if (rows > 1) frame.style.setProperty('--ink-row',100 / rows + '%');
    const canvas = inkCanvas(saved[index], labels?.[index] ?? label ?? (boxes === 1 ? 'かん字を かく ます' : (index + 1) + 'もじめの ます'), rows, bleed);
    canvases.push(canvas);
    let active;
    const count = document.createElement('span');
    const undo = control('ひとつ もどす', () => commit(saved[index].slice(0,-1)));
    const clear = control('けす', () => commit([]));
    function refresh() {
      paintInk(canvas, [...saved[index], ...(active ? [active.points] : [])], rows, bleed);
      count.textContent = saved[index].length + 'かく';
      undo.disabled = clear.disabled = !saved[index].length;
    }
    function commit(strokes) {
      saved[index] = strokes;
      refresh();
      change(saved.slice());
    }
    function point(event) {
      return inkPoint(event, canvas.getBoundingClientRect(), rows, bleed);
    }
    canvas.onpointerdown = event => {
      if (active || (friendly && owner !== null) || canvas.dataset.locked || event.button !== 0) return;
      const first = point(event);
      if (!first) return;
      event.preventDefault();
      onStart?.();
      canvas.setPointerCapture(event.pointerId);
      if (friendly) owner = event.pointerId;
      active = {id:event.pointerId,points:[first]};
      refresh();
    };
    canvas.onpointermove = event => {
      if (active?.id !== event.pointerId) return;
      const batch = event.getCoalescedEvents?.();
      for (const sample of batch?.length ? batch : [event]) {
        const p = point(sample);
        if (!p) continue;
        const last = active.points.at(-1);
        if (Math.hypot(last.x - p.x,last.y - p.y) > .55) active.points.push(p);
      }
      refresh();
    };
    canvas.onpointerup = event => {
      if (active?.id !== event.pointerId) return;
      const end = point(event);
      const stroke = end ? [...active.points,end] : active.points;
      if (friendly) owner = null;
      active = null;
      commit([...saved[index],stroke]);
    };
    canvas.onpointercancel = canvas.onlostpointercapture = event => {
      if (active?.id !== event.pointerId) return;
      if (friendly) owner = null;
      active = null;
      refresh();
    };
    if (friendly) {
      const guide = document.createElement('span');
      guide.className = 'friendly-ink-guide';
      guide.setAttribute('aria-hidden','true');
      if (rows > 1) guide.style.setProperty('--guide-row',100 / rows + '%');
      frame.append(guide);
    }
    frame.append(canvas);
    const tools = document.createElement('div');
    tools.className = 'ink-tools';
    tools.append(count,undo,clear);
    if (labels?.[index]) tile.append(controlLabel(labels[index]));
    tile.append(frame,tools);
    board.append(tile);
    refresh();
  }
  return {board,canvases};
}

