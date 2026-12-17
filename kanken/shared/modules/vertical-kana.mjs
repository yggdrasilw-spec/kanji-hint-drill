import {inkCanvas} from './handwriting.mjs?v=20261217-2';

// Adapted from the shiritori word handwriting engine. Order and split strokes
// on the vertical axis, then classify each segment in its original orientation.
function bounds(strokes) {
  const points = strokes.flat();
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = Math.min(...ys), bottom = Math.max(...ys);
  return {left,right,top,bottom,width:Math.max(1,right-left),height:Math.max(1,bottom-top)};
}

export function planVerticalKana(strokes) {
  if (strokes.length > 64 || strokes.reduce((n,stroke) => n + stroke.length,0) > 24000) {
    throw Error('too many strokes');
  }
  const ordered = strokes.map(stroke => ({stroke,box:bounds([stroke])}))
    .sort((a,b) => (a.box.top+a.box.bottom) - (b.box.top+b.box.bottom));
  const width = Math.max(45,bounds(strokes).width);
  const upper = [], lower = [];
  for (let i = 0; i < ordered.length; i++) upper[i] = Math.max(upper[i-1] ?? -Infinity,ordered[i].box.bottom);
  for (let i = ordered.length-1; i >= 0; i--) lower[i] = Math.min(lower[i+1] ?? Infinity,ordered[i].box.top);
  const gaps = ordered.slice(1).map((_,i) => lower[i+1]-upper[i]);
  const cuts = gaps.map((gap,i) => {
    const neighbors = [gaps[i-1],gaps[i+1]].filter(Number.isFinite).map(value => Math.max(0,value));
    const relative = (Math.max(0,gap) - (neighbors.length ? Math.min(...neighbors) : Math.max(0,gap))) / width;
    return {split:Math.max(0,.26-gap/width)*4 + Math.min(2,Math.max(0,-relative-.08)*3),
      merge:Math.min(2,Math.max(0,relative-.10)*4)};
  });
  const merge = [0];
  for (const cut of cuts) merge.push(merge.at(-1) + cut.merge);
  const segments = [];
  for (const [start] of ordered.entries()) {
    let bottom = -Infinity, gap = 0;
    for (let end = start+1; end <= Math.min(ordered.length,start+10); end++) {
      const last = ordered[end-1].box;
      if (end > start+1) gap = Math.max(gap,last.top-bottom);
      bottom = Math.max(bottom,last.bottom);
      const members = ordered.slice(start,end).map(item => item.stroke);
      const box = bounds(members);
      if (box.height > width*1.65 && end > start+1) break;
      const overlap = Math.max(0,box.bottom-(ordered[end]?.box.top ?? Infinity));
      const geometry = Math.max(0,box.height/width-1.12)*4 + Math.max(0,gap/width-.20)*4 +
        Math.max(0,.32-box.width/width)*7 + Math.min(2,overlap/width*3) + (cuts[end-1]?.split || 0) +
        merge[end-1]-merge[start];
      segments.push({start,end,strokes:members,box,geometry});
    }
  }
  return {segments,count:ordered.length,width};
}

const smallKana = {つ:'っ',や:'ゃ',ゆ:'ゅ',よ:'ょ'};
const largeKana = Object.fromEntries(Object.entries(smallKana).map(([large,small]) => [small,large]));

function alternatives(segment, predictions) {
  const scores = new Map();
  for (const {char,confidence} of predictions) {
    const score = Math.log(Math.max(confidence,1e-7)) - segment.geometry;
    const sibling = largeKana[char] || smallKana[char];
    scores.set(char,Math.max(scores.get(char) ?? -Infinity,score));
    // The classifier sees a resized glyph, so the original ink size is a
    // better cue for choosing between normal and small forms of the same kana.
    if (sibling) scores.set(sibling,Math.max(scores.get(sibling) ?? -Infinity,score-.15));
  }
  return [...scores].sort((a,b) => b[1]-a[1]).slice(0,5);
}

export function decodeVerticalKana(plan,predictions) {
  const beams = Array.from({length:plan.count+1},() => new Map());
  beams[0].set('',{score:0,sizes:[]});
  for (const [index,segment] of plan.segments.entries()) {
    const previous = [...beams[segment.start]].sort((a,b) => b[1].score-a[1].score).slice(0,12);
    const size = Math.max(segment.box.width,segment.box.height);
    for (const [char,charScore] of alternatives(segment,predictions[index])) {
      for (const [prefix,previousPath] of previous) {
        const beam = beams[segment.end];
        const text = prefix+char;
        const score = previousPath.score+charScore;
        if (score > (beam.get(text)?.score ?? -Infinity)) {
          beam.set(text,{score,sizes:[...previousPath.sizes,size]});
        }
      }
    }
  }
  return [...beams.at(-1)].map(([text,{score,sizes}]) => {
    const typical = Math.max(...sizes);
    const sizeScore = [...text].reduce((total,char,i) => {
      if (!largeKana[char]) return total;
      const relativeSize = sizes[i]/typical;
      return total + Math.max(-.85,Math.min(.85,6*(.86-relativeSize)));
    },0);
    return {text,score:score+sizeScore};
  }).sort((a,b) => b.score-a.score).slice(0,5).map(({text}) => text);
}

export async function recognizeVerticalKana(strokes,recognize) {
  if (!strokes.length) return [];
  const plan = planVerticalKana(strokes);
  const predictions = [];
  for (const {box,strokes} of plan.segments) {
    const scale = 82 / Math.max(14,box.width,box.height);
    const centerX = (box.left+box.right)/2, centerY = (box.top+box.bottom)/2;
    const sample = strokes.map(stroke => stroke.map(point => ({
      x:54.5+(point.x-centerX)*scale, y:54.5+(point.y-centerY)*scale
    })));
    predictions.push(await recognize(inkCanvas(sample),'kana'));
  }
  return decodeVerticalKana(plan,predictions);
}
