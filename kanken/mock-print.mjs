import {loadMockPrint} from './mock-print-data.mjs?v=1';
import {kanjivgView} from '../shared/kanjivg-view.mjs';
import {guideFor, radicalReference, line} from './shared/modules/exam-ink.mjs?v=b4-full-1';
import {radicalHint} from './shared/modules/radical-hint.mjs';

const $ = id => document.getElementById(id);
const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
const marks = 'アイウエオカキクケコサシスセソ';
const number = n => make('span', n, 'num');
function tag(n) {
  const span = make('span', null, 'num-tag');
  span.append(number(n));
  return span;
}
const toKatakana = s => s?.replace(/[ぁ-ゖ]/gu,c=>String.fromCharCode(c.charCodeAt(0)+96));
const split = q => q.items || q.pair || [q];
function ruby(text, reading) {
  const node = make('ruby',text);
  node.append(make('rt',reading));
  return node;
}

function prompt(p, readingMark, withoutReading) {
  const el = make('p', null, 'prompt');
  const before = p.before ?? '', after = p.after ?? '';
  if (p.blankWithoutReading || withoutReading) el.textContent = before + '□' + after;
  else if (p.target || (readingMark && p.reading)) {
    el.append(before,make('u',readingMark && p.reading ? toKatakana(p.reading) : p.target),after);
  } else if (p.reading) el.append(before,ruby('□',p.reading),after);
  else if (p.readingBefore !== undefined) el.append(p.word ?? '',p.readingBefore + '□' + p.readingAfter);
  else el.textContent = p.examWord ?? p.word ?? '';
  return el;
}

function choiceMarker(p,i) {
  return p.subtype === 'kana-spelling-2choice' || p.choiceContext ? number(i+1) : marks[i] || number(i+1);
}
function choicesLine(p, choices, prefix) {
  const el = make('p', prefix || '', 'options');
  choices.forEach((value,i) => {
    if (i) el.append('　');
    const option = make('span', null, 'option');
    option.append(choiceMarker(p,i),'・',p.choiceContext ? p.choiceContext.before + value + p.choiceContext.after : value);
    el.append(option);
  });
  return el;
}
function box(className) {
  return make('span',null,'answer-box'+(className ? ' '+className : ''));
}

function response(p, options) {
  const el = make('p',null,'answer-space');
  if (p.type === 'handwriting') {
    for (let i=0;i<p.boxes;i++) {
      if (p.boxLabels?.[i]) el.append(make('span',p.boxLabels[i],'box-label'));
      el.append(box());
    }
    if (p.kanaTail) el.append(make('span','送り仮名','box-label'),box('kana'));
  } else if (p.type === 'correction') {
    el.append(make('span','誤字','box-label'),box(),make('span','正字','box-label'),box());
  } else if (p.type === 'compound-build') el.append(box(),box());
  else if (p.type === 'stroke-order') el.append(box('stroke-number-box'));
  else if (p.type === 'choice-generic' || (options && p.subtype === 'kana-spelling-2choice'))
    el.append(box());
  else if (p.type === 'reading-choice' && (p.readingBefore !== undefined || p.subtype === 'single-kana')) el.append(box());
  else el.append(box('long'));
  return el;
}

function appendDiagram(target,p,data,key) {
  const paths = c => data.strokes[c];
  if (p.type === 'stroke-order' && !key) {
    if (!paths(p.char)?.length) throw Error('筆順図がありません: '+p.char);
    const diagram = kanjivgView(paths(p.char),{highlight:p.highlightStroke,label:p.highlightStroke?'一画を太くした筆順の図':'総画数を数えるための字形'});
    diagram.classList.add('stroke-diagram');
    const thick = diagram.querySelector('.highlight-stroke');
    if (thick) {
      // Paint the marked stroke above the strokes that cross it.
      // Retain path order in the source; a DOM move must not change scoring.
      thick.dataset.strokeIndex = p.highlightStroke;
      thick.setAttribute('stroke','#000');
      thick.setAttribute('stroke-width','10');
      diagram.append(thick);
    }
    for (const thin of diagram.querySelectorAll('path:not(.highlight-stroke)')) thin.setAttribute('stroke','#505050');
    target.append(diagram);
  } else if (p.type === 'exam-ink') {
    if (!paths(p.char)?.length) throw Error('手書き見本がありません: '+p.char);
    if (p.inkKind === 'ending') {
      const svg = key ? kanjivgView(paths(p.char),{highlight:p.stroke,label:'画の終わりの解答例'}) : guideFor(p,paths);
      svg.classList.add('draw');
      target.append(svg);
    } else if (key) {
      target.append(kanjivgView(radicalReference(p,paths).map(line),{label:'部首の解答例'}));
    }
  }
}

function answerText(p, options) {
  if (p.type === 'compound-build') return [...p.answer].map((char,i) => {
    const index = options[i].indexOf(char);
    if (index < 0) throw Error('熟語の選択肢に正解がありません');
    return marks[index]+'（'+char+'）';
  }).join('、');
  if (options && (p.type === 'choice-generic' || p.subtype === 'kana-spelling-2choice')) {
    const index = options.indexOf(p.answer);
    if (index < 0) throw Error('選択肢に正解がありません: '+p.answer);
    const mark = choiceMarker(p,index);
    return (typeof mark === 'string' ? mark : mark.textContent) + '（'+ p.answer +'）';
  }
  if (p.type === 'correction') return [...p.text][p.position] ? [...p.text][p.position]+' → '+p.answer : p.answer;
  if (p.boxLabels?.length) return [...String(p.answer)].map((char,i)=> (p.boxLabels[i]??'')+' '+char).join('、');
  const alternatives = [...(p.acceptedReadings || []),...(p.acceptedKanaTails || []).map(tail=>p.answer+tail)];
  return [String(p.answer)+(p.kanaTail || ''),...new Set(alternatives)].filter((text,i,all)=>all.indexOf(text)===i).join('／');
}

function recordSections(data) {
  const sections = [];
  const seen = new Set();
  for (const section of data.sections) {
    const items = data.items.filter(q=>q.sectionId===section.id);
    let n = 1;
    const rows = items.map(q => {
      if (seen.has(q.id)) throw Error('問題の重複: '+q.id);
      seen.add(q.id);
      const parts = split(q);
      const stride = q.examOnly && q.sectionId === 'stroke-pair' && parts.length === 2 ? section.mockCount : 1;
      const numbers = parts.map((_,i)=>n+i*stride);
      n += stride === 1 ? parts.length : 1;
      return {q,numbers,options:data.choices[q.id],parts};
    });
    sections.push({section,rows});
  }
  if (seen.size !== data.items.length || sections.some(({rows})=>!rows.length)) throw Error('模試の大問または設問が不足しています');
  return sections;
}
function clueText(row,data,rows) {
  const q = row.q;
  const relation = q.sectionId === 'relations' || (q.sectionId === 'antonym' && data.grade === '7');
  const readings = relation ? q.sharedKanaBank || rows.filter(({q:other})=>other.sampleGroup===q.sampleGroup)
    .map(({q:other})=>other.reading).filter(Boolean).sort((a,b)=>a.localeCompare(b,'ja')) : null;
  return [q.sharedReading,q.groupLabel,q.kanaBank?.join('・'),readings?.join('・')].filter(Boolean);
}
function commonBanks(rows,data) {
  const banks = new Map(), perRow = new Map();
  const track = (q,id,create) => {
    if (!banks.has(id)) banks.set(id,{create,ids:new Set()});
    banks.get(id).ids.add(q.id);
  };
  for (const row of rows) {
    const {q,parts,options} = row;
    const references = {clues:new Map(),options:new Map()};
    perRow.set(q.id,references);
    for (const clue of clueText(row,data,rows)) {
      if (!clue.includes('・')) continue;
      const id = 'kana:'+clue;
      track(q,id,()=>make('p',clue,'options'));
      references.clues.set(clue,id);
    }
    parts.forEach((p,i)=>{
      const optionsForPart = p.type==='compound-build' && JSON.stringify(options[i]?.[0])===JSON.stringify(options[i]?.[1])
        ? options[i]?.[0] : p.type==='choice-generic' && !p.choiceContext ? options[i] : null;
      if (!optionsForPart?.length) return;
      const id = 'choice:'+JSON.stringify(optionsForPart);
      track(q,id,()=>choicesLine(p,optionsForPart));
      references.options.set(i,id);
    });
  }
  for (const [id,bank] of banks) if (bank.ids.size<2) banks.delete(id);
  [...banks.values()].forEach((entry,i)=>entry.label=String.fromCharCode(65+i));
  return {banks,perRow};
}
function questionCol(row,data,rows,key,shared=null,inline=true) {
  const {q,parts,numbers,options} = row;
  const col = make('div',null,'question-col');
  const sharedOptions = !key && parts.length>1 && options[0]?.length && parts.every((p,i)=>
    p.type==='choice-generic' && !p.choiceContext && JSON.stringify(options[i])===JSON.stringify(options[0]));
  const references = shared?.perRow.get(q.id);
  const used = new Set();
  const useBank = id => {
    const bank = shared?.banks.get(id);
    if (bank) used.add(bank);
    return bank;
  };
  if (!key) {
    const instruction = (data.fixed && q.instruction) || q.groupInstruction || (q.subtype === 'total-strokes' && 'ぜんぶで なんかく あるかな？');
    if (instruction) col.append(make('p', instruction, 'group-clue'));
    if (q.radical) col.append(radicalHint(q.id) || make('p',q.radical+(q.radicalName || ''),'group-clue'));
    for (const clue of clueText(row,data,rows)) {
      const bank = useBank(references?.clues.get(clue));
      if (!bank) col.append(make('p',clue,'group-clue'));
      else col.append(make('p','候補'+bank.label,'bank-reference'));
    }
    if (sharedOptions && !useBank(references?.options.get(0))) col.append(choicesLine(parts[0],options[0],'共通の候補　'));
    if (q.context) {
      if (q.contextKind === 'kana') col.append(make('p',q.word,'prompt'));
      const line = make('p',null,'prompt');
      for (const segment of q.context) {
        if (typeof segment === 'string') line.append(segment);
        else {
          const label = tag(numbers[segment.slot]);
          if (!inline) label.dataset.part = q.id+'/'+segment.slot;
          const text = segment.text || '□';
          line.append(label,q.contextKind === 'reading' ? make('u',text)
            : q.contextKind === 'writing' ? ruby(text,parts[segment.slot].reading) : text);
        }
      }
      col.append(line);
    }
  }
  if (!key && parts.length===2 && parts.every(p=>p.type==='stroke-order' && p.char===parts[0].char) &&
      parts[0].subtype==='which-stroke' && parts[1].subtype==='total-strokes') {
    const diagram = make('div',null,'stroke-pair-diagram');
    appendDiagram(diagram,parts[0],data,false);
    col.append(diagram);
    parts.forEach((p,i)=>{
      const part = make('div',null,'part stroke-pair-response');
      part.dataset.part = q.id+'/'+i;
      part.append(tag(numbers[i]),i===0?'太い画の番号':'総画数');
      if (inline) part.append(response(p));
      col.append(part);
    });
    return col;
  }
  if (!key && !inline && q.context) return col;
  parts.forEach((p,i) => {
    const n = numbers[i], variants = options[i];
    const part = make('div',null,key ? 'part key-example' : 'part');
    part.dataset.part = q.id+'/'+i;
    const label = tag(n);
    part.append(label);
    if (key) {
      if (p.type === 'exam-ink') appendDiagram(part,p,data,true);
      else {
        const answer = make('span',answerText(p,variants),'printed-answer');
        if (/^\d{1,2}$/u.test(answer.textContent)) answer.classList.add('num');
        part.append(answer);
      }
      col.append(part);
      return;
    }
    if (!q.context && p.type !== 'stroke-order') {
      if (p.cue && !p.practiceCue) part.append(radicalHint(p.id,{compact:true}) || make('p',p.cue,'group-clue'));
      if (p.givenKanji && !p.kanaTail) part.append(make('p','○ '+p.givenKanji,'group-clue'));
      const mark = p.type==='handwriting' && p.kanaTail || (data.fixed
        ? ['sentence-writing','okurigana','four-kanji','homophone'].includes(q.sectionId) && p.type==='handwriting' && !p.blankWithoutReading
        : Number(data.grade)<=7 && ['sentence-writing','homophone','three-kanji','four-kanji'].includes(q.sectionId));
      if (p.type === 'correction') part.append(make('p',p.text,'prompt'));
      else part.append(prompt(p.choiceContext ? {...p,...p.choiceContext} : p,mark,q.sectionId==='relations' || (q.sectionId==='antonym' && data.grade==='7')));
    }
    if (p.type === 'stroke-order' && p.subtype === 'total-strokes') part.append('総画数');
    appendDiagram(part,p,data,false);
    const printedChoice = p.type === 'choice-generic' || p.subtype === 'kana-spelling-2choice';
    const optionBank = useBank(references?.options.get(i));
    if (optionBank) part.append(make('span','候補'+optionBank.label,'bank-reference'));
    else if (p.type === 'compound-build') {
      if (JSON.stringify(variants[0]) === JSON.stringify(variants[1])) part.append(choicesLine(p,variants[0],'候補　'));
      else variants.forEach((v,index)=>part.append(choicesLine(p,v,index ? '二字目　' : '一字目　')));
    } else if (!sharedOptions && variants && printedChoice) part.append(choicesLine(p,variants));
    if (inline && (p.type !== 'exam-ink' || p.inkKind !== 'ending')) part.append(response(p,variants));
    col.append(part);
  });
  col.usedBanks = used;
  return col;
}

function keyColumns(rows,data) {
  // Stack short answers vertically instead of wasting one full column per answer.
  const columns = [];
  let column, capacity = 0;
  for (const row of rows) for (const part of [...questionCol(row,data,rows,true).children]) {
    const glyphs = [...part.textContent].length + 3 + (part.querySelector('svg') ? 7 : 0);
    if (!column || capacity + glyphs > 31) {
      column = make('div',null,'question-col key-col');
      columns.push(column);
      capacity = 0;
    }
    column.append(part);
    capacity += glyphs;
  }
  return columns;
}

function answerColumns(rows) {
  const columns = [];
  let col, capacity = 0;
  for (const row of rows) for (const [i,p] of row.parts.entries()) {
    if (p.type==='exam-ink' && p.inkKind==='ending') continue; // draw right on the printed glyph
    const long = p.type==='reading-choice' && p.readingBefore===undefined && !p.subtype;
    const space = (long ? 24 : p.type==='handwriting' ? (p.boxes*12+(p.kanaTail ? 21 : 0))
      : ['correction','compound-build'].includes(p.type) ? 25 : 12) + 8;
    if (!col || capacity+space>198) {
      col = make('div',null,'question-col answer-column');
      columns.push(col);
      capacity=0;
    }
    const part = make('div',null,'part');
    part.dataset.part = row.q.id+'/'+i;
    part.append(tag(row.numbers[i]),response(p,row.options[i]));
    col.append(part);
    capacity += space;
  }
  return columns;
}

function articleCols(rows,data,inline) {
  // The original digital mock repeats the same passage with a single underline.
  // On paper, combine the underlines into one copy of each passage.
  const groups = Map.groupBy(rows,({q})=>q.before+q.target+q.after);
  return [...groups].map(([passage,items])=>{
    const col = make('div',null,'question-col article-col');
    const text = make('p',null,'prompt');
    let position = 0;
    for (const {q,numbers:[n]} of [...items].sort((a,b)=>a.q.before.length-b.q.before.length)) {
      const label=tag(n);
      if (!inline) label.dataset.part=q.id+'/0';
      text.append(passage.slice(position,q.before.length),label,make('u',q.target));
      position=q.before.length+q.target.length;
    }
    text.append(passage.slice(position));
    col.append(text);
    for (const {q,numbers:[n]} of inline ? items : []) {
      const part = make('div',null,'part');
      part.dataset.part = q.id+'/0';
      part.append(tag(n),response(q));
      col.append(part);
    }
    return col;
  });
}

const data = loadMockPrint(new URL(location.href).searchParams.get('paper'));
const status = $('status'), sheets = $('sheets'), side = $('side'), scope = $('scope'), print = $('print'), zoom = $('zoom');
const resize = () => sheets.style.setProperty('--zoom',Math.min(1,(innerWidth-28)/(364*96/25.4)));
function render(strategy=0) {
  try {
    print.disabled = true;
    if (!data) throw Error('この用紙は開き直せません。級の模試画面から「模試を印刷」を押してください。');
    const complete = recordSections(data);
    const sections = complete.filter(({section})=>scope.value==='all' || Boolean(section.supplement)===(scope.value==='extra'));
    const key = side.value === 'key';
    const blank = side.value === 'response';
    const student = !key && !blank;
    // Give 8–10級 the first chance to use the roomiest inline writing boxes.
    // If inline would force a third page, retain all items and writing size on a separate answer sheet.
    const layouts = [[2,0],[3,0],[2,1],[3,1],[2,2],[3,2]];
    const low = Number(data.grade)>=8;
    const inline = low && strategy < layouts.length;
    const limit = low && data.grade!=='10' ? layouts.length*2-1 : layouts.length-1;
    let basePages = 0;
    const [bandsPerPage,density] = layouts[strategy % layouts.length];
    sheets.dataset.inlineBase = String(inline);
    const nextLayout = () => strategy < limit ? render(strategy+1) : undefined;
    const tallyFor = set => set.reduce((sum,s)=>sum+s.rows.reduce((n,row)=>n+row.parts.length,0),0);
    const tally = tallyFor(complete.filter(({section})=>!section.supplement));
    const extras = tallyFor(complete.filter(({section})=>section.supplement));
    const pages = [], outline = [];
    // Measure at full size regardless of screen zoom. All page breaks are explicit.
    sheets.replaceChildren();
    sheets.classList.add('actual');
    const code = new URL(location.href).searchParams.get('paper').slice(0,8).toUpperCase();
    const sideTitle = key?'解答例・採点用':blank?'答案（記入用）':'問題';
    const paperTitle = '漢検 '+data.title+'　模試 '+sideTitle;
    function newPage(extra=false) {
      const page = make('section',null,'paper'+(Number(data.grade)>=8?' low':''));
      page.id = 'paper-'+(pages.length+1);
      page.classList.toggle('supplement-paper',extra);
      page.classList.toggle('compact',student);
      page.classList.toggle('dense',student && density>=1);
      page.classList.toggle('tight',student && density>=2);
      page.style.setProperty('--bands', student ? bandsPerPage : 1);
      const head = make('header',null,'sheet-head');
      const foot = make('footer',null,'sheet-foot');
      const body = make('div',null,'sheet-body');
      const label = make('span');
      head.append(make('strong',extra ? '漢検 '+data.title+'　補足 '+(key?'解答例':blank?'答案（記入用）':'問題') : paperTitle),
        make('span',extra ? '公式出題範囲の補足｜模試の配点・時間に含めない｜'+extras+'欄'
          : [data.label,data.time+'分・'+data.max+'点',tally+'採点欄'].filter(Boolean).join(' ｜ ')));
      if (!key) head.append(make('span','なまえ _____________________'));
      foot.append(make('span','ひとふでヒント 独自模試｜用紙番号 '+code),label,make('span',student && !inline && !extra ? '答案用紙またはノートに記入' : student ? '解答欄に記入' : ''),make('span','筆順図：KanjiVG（CC BY-SA 3.0）','print-credits'));
      page.append(head,body,foot);
      const frame = make('div',null,'paper-frame');
      frame.append(page);
      sheets.append(frame);
      pages.push(label);
      return body;
    }
    const heading = (section,continuation) => {
      const el = make('div',null,'section-label');
      const title = make('strong',section.supplement?'補足 ':'第');
      title.append(number(section.sectionNo),(section.supplement?'　':'問　')+section.title,continuation?'（続き）':'');
      el.append(title);
      if (student && !continuation) el.append(make('span',section.instruction+
        (section.id.includes('stroke')&&!section.id.includes('ending')?' 数字で答えましょう。':'')));
      return el;
    };
    const overflow = body => {
      const {left,right} = body.getBoundingClientRect();
      return [...body.children].some(child=>{
        const bounds = child.getBoundingClientRect();
        return bounds.left < left + 10 || bounds.right > right + .5;
      });
    };
    let onExtra = scope.value==='extra';
    let body = newPage(onExtra);
    let band, bandBanks;
    const newBand = () => {
      if (body.childElementCount >= (student ? bandsPerPage : 1)) body = newPage(onExtra);
      band = make('div',null,'sheet-band');
      bandBanks = new Set();
      body.append(band);
    };
    newBand();
    for (const {section,rows} of sections) {
      if (section.supplement && !onExtra) {
        basePages = pages.length;
        if (student && basePages>2 && strategy<limit) return nextLayout();
        onExtra = true;
        body = newPage(true);
        newBand();
      }
      let firstPage = pages.length;
      const shared = student && commonBanks(rows,data);
      const inQuestion = inline || Boolean(section.supplement);
      const columns = key ? keyColumns(rows,data) : blank ? answerColumns(rows)
        : /^article-/u.test(section.id) ? articleCols(rows,data,inQuestion) : rows.map(row=>questionCol(row,data,rows,false,shared,inQuestion));
      if (!columns.length) continue;
      function additionalBanks(col) {
        return [...(col.usedBanks || [])].filter(entry=>!bandBanks.has(entry)).map(entry=>{
          const node = make('div',null,'sheet-bank');
          node.append(make('strong','候補'+entry.label),entry.create());
          return {entry,node};
        });
      }
      let title = heading(section,false);
      for (const [i,col] of columns.entries()) {
        if (!i) band.append(title);
        let additions = additionalBanks(col);
        band.append(...additions.map(x=>x.node),col);
        if (overflow(band)) {
          col.remove();
          additions.forEach(x=>x.node.remove());
          if (!i) title.remove();
          newBand();
          if (!i) firstPage = pages.length;
          title = heading(section,i>0);
          additions = additionalBanks(col);
          band.append(title,...additions.map(x=>x.node),col);
          if (overflow(band)) throw Error('問題の幅が印刷範囲を超えました。');
        }
        for (const {entry} of additions) bandBanks.add(entry);
      }
      const line = make('li');
      const link = make('a',[section.supplement?'補足':'第',section.sectionNo,section.supplement?'　':'問　',section.title,'（',firstPage,pages.length>firstPage?'〜'+pages.length:'','ページ）'].join(''));
      link.href = '#paper-'+firstPage;
      line.append(link);
      outline.push(line);
    }
    if (!onExtra) basePages=pages.length;
    if (student && basePages>2 && strategy<limit) return nextLayout();
    const extraPages = pages.length-basePages;
    if (student) {
      const entry = side.querySelector('[value="response"]');
      entry.hidden = inline;
      $('format-note').textContent = inline ? '模試も補足も、問題用紙に直接書き込めます。' :
        '模試は別の答案用紙かノートに記入します。補足問題は用紙に直接書き込めます。';
    }
    $('contents-list').replaceChildren(...outline);
    $('contents').hidden = false;
    pages.forEach((p,i)=>p.textContent=(i+1)+' / '+pages.length);
    sheets.classList.toggle('actual',zoom.getAttribute('aria-pressed')==='true');
    status.textContent = (key?'採点用解答':blank?'記入用答案':'問題')+'：B4横 '+
      [basePages?'模試 '+basePages+'枚':'',extraPages?'補足 '+extraPages+'枚':''].filter(Boolean).join(' ＋ ')+'。';
    document.title = paperTitle+'（'+code+'）';
    print.textContent = (key?'解答':blank?'答案':'問題')+'を印刷・PDF保存';
    side.disabled = scope.disabled = print.disabled = zoom.disabled = false;
  } catch (error) {
    sheets.replaceChildren();
    status.textContent = data ? '印刷用紙を表示できませんでした。模試画面から開き直してください。' : error.message;
    if (data) console.error(error);
  }
}

if (data) {
  $('title').textContent = '漢検 '+data.title+'　B4全範囲';
  if (!data.sections.some(s=>s.supplement)) {
    $('scope').closest('label').hidden = true;
  }
  $('back').textContent = '模試画面へ戻る';
  const from = new URL(data.from);
  if (from.origin === location.origin) $('back').href = from;
}
side.onchange = scope.onchange = () => render();
print.onclick = () => window.print();
zoom.onclick = () => {
  const actual = zoom.getAttribute('aria-pressed') !== 'true';
  zoom.setAttribute('aria-pressed',String(actual));
  zoom.textContent = actual ? '全体を表示' : '原寸で表示';
  sheets.classList.toggle('actual',actual);
};
resize();
addEventListener('resize',resize);
if (document.fonts) await document.fonts.ready;
render();