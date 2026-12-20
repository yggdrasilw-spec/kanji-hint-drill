import {paintInk} from '../../../shared/writing-judge.mjs?v=20261218-1';

export function inkCanvas(strokes = [], label = 'かいた 字', rows = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 480 * rows;
  canvas.setAttribute('aria-label',label);
  paintInk(canvas,strokes ?? [],rows);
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

export function handwriting(boxes, existing, change, {rows: rowCounts = 1, label, labels, onStart} = {}) {
  const board = document.createElement('div');
  board.className = 'writing-board';
  const saved = Array.from({length:boxes}, (_, i) => existing?.[i] || []);
  const canvases = [];
  for (let index = 0; index < boxes; index++) {
    const rows = Array.isArray(rowCounts) ? rowCounts[index] : rowCounts;
    const tile = document.createElement('div');
    const frame = document.createElement('div');
    frame.className = 'ink-frame';
    if (rows > 1) frame.style.setProperty('--ink-row',100 / rows + '%');
    const canvas = inkCanvas(saved[index], labels?.[index] ?? label ?? (boxes === 1 ? 'かん字を かく ます' : (index + 1) + 'もじめの ます'), rows);
    canvases.push(canvas);
    let active;
    const count = document.createElement('span');
    const undo = control('ひとつ もどす', () => commit(saved[index].slice(0,-1)));
    const clear = control('けす', () => commit([]));
    function refresh() {
      paintInk(canvas, [...saved[index], ...(active ? [active.points] : [])], rows);
      count.textContent = saved[index].length + 'かく';
      undo.disabled = clear.disabled = !saved[index].length;
    }
    function commit(strokes) {
      saved[index] = strokes;
      refresh();
      change(saved.slice());
    }
    function point(event) {
      const rect = canvas.getBoundingClientRect();
      const clamp = value => Math.max(0, Math.min(1, value));
      return {x:clamp((event.clientX - rect.left) / rect.width) * 109,
        y:clamp((event.clientY - rect.top) / rect.height) * 109 * rows};
    }
    canvas.onpointerdown = event => {
      if (active || canvas.dataset.locked || event.button !== 0) return;
      event.preventDefault();
      onStart?.();
      canvas.setPointerCapture(event.pointerId);
      active = {id:event.pointerId,points:[point(event)]};
      refresh();
    };
    canvas.onpointermove = event => {
      if (active?.id !== event.pointerId) return;
      for (const sample of event.getCoalescedEvents?.() || [event]) {
        const p = point(sample);
        const last = active.points.at(-1);
        if (Math.hypot(last.x - p.x,last.y - p.y) > .55) active.points.push(p);
      }
      refresh();
    };
    canvas.onpointerup = event => {
      if (active?.id !== event.pointerId) return;
      const stroke = [...active.points,point(event)];
      active = null;
      commit([...saved[index],stroke]);
    };
    canvas.onlostpointercapture = () => {
      active = null;
      refresh();
    };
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

