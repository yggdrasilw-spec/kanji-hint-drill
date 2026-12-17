function svgNode(name, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export function referenceStrokes(paths) {
  return paths.map(d => {
    const path = svgNode('path', {d});
    const length = path.getTotalLength();
    return Array.from({length:32}, (_, i) => {
      const point = path.getPointAtLength(i * length / 31);
      return {x:point.x, y:point.y};
    });
  });
}

export function kanjivgView(paths, {highlight, color = false, animate = false, label = 'おてほん'} = {}) {
  const svg = svgNode('svg', {viewBox:'0 0 109 109', role:'img', 'aria-label':label, class:'glyph'});
  const numbers = [];
  paths.forEach((d, i) => {
    const active = highlight === i + 1;
    const path = svgNode('path', {d, fill:'none', stroke:active && color ? '#b42935' : '#222',
      'stroke-width':active ? 8.5 : 3.2, 'stroke-linecap':'round', 'stroke-linejoin':'round'});
    if (active) path.classList.add('highlight-stroke');
    svg.append(path);
    if (!animate) return;
    const point = path.getPointAtLength(0);
    const number = svgNode('text', {x:Math.max(3, point.x - 5), y:Math.max(8, point.y - 4),
      'font-size':8, fill:'#0e685f'});
    number.textContent = i + 1;
    numbers.push(number);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const length = path.getTotalLength();
    path.style.strokeDasharray = String(length);
    path.animate([{strokeDashoffset:length},{strokeDashoffset:0}], {duration:220, delay:i * 220, fill:'both'});
    number.animate([{opacity:0},{opacity:1}], {duration:130, delay:i * 220, fill:'both'});
  });
  svg.append(...numbers);
  return svg;
}

