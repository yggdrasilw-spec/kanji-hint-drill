import {STORAGE_KEY,selectScope,questionsFor,gradeCharacters,selectedCharacters,questionsForCharacters,updateRecord,buildQueue,summaryFor,validateProgress} from './core.mjs';
import {createPracticeSound} from './practice-sound.mjs';
import {balancedReference} from './shape/center-balance.mjs';
import {createReading,readingQuestions} from './reading.mjs?v=20261217-1';
import {normalizeShapeSettings,checkCharacterShape,configureShapeData,analyzeCharacterWriting,sanitizeOverrides,DEFAULT_SHAPE_SETTINGS,rulesForCharacter} from './shape-rules.mjs';
const $=id=>document.getElementById(id);
let kana,reader;
let data,session,labels,modelError='',modelReady=false,questions=[],queue=[],queueIndex=0,queueLimit=0,results=[],strokes=[],drawing=null,current=null,answerSeen=false,hints=0,judged=false,busy=false,token=0;
let store={version:1,records:{}},settings={grade:1,selections:{},multiple:true,length:10,mode:'write',vertical:true,scopeMode:'characters',characters:[]},storageAvailable=true;
try{const raw=localStorage.getItem(STORAGE_KEY);if(raw)store=validateProgress(JSON.parse(raw));const saved=JSON.parse(localStorage.getItem(STORAGE_KEY+'-settings')||'null');if(saved&&[1,2,3,4,5,6].includes(+saved.grade)){settings={...settings,...saved};settings.selections=saved.selections&&typeof saved.selections==='object'?saved.selections:{};}}
catch(e){storageAvailable=false;$('storageMessage').textContent='保存した記録を読み込めませんでした。練習はできますが、記録の保存状態を確認してください。';}
settings.vertical=true;
const sound = createPracticeSound(settings.sound !== false);
function renderSoundToggle() {
 const enabled = settings.sound !== false;
 $('soundToggle').textContent = enabled ? '音あり' : '音なし';
 $('soundToggle').setAttribute('aria-pressed', String(enabled));
}
renderSoundToggle();
$('soundToggle').onclick = () => {
 settings.sound = settings.sound === false;
 sound.setEnabled(settings.sound);
 renderSoundToggle();
 persist();
 if (settings.sound) sound.play('hint');
};
settings.hand=settings.hand==='left'?'left':'right';
function renderHand(){document.body.dataset.hand=settings.hand;const left=settings.hand==='left';$('handToggle').textContent=left?'左手でかく':'右手でかく';$('handToggle').setAttribute('aria-pressed',String(left));$('handToggle').setAttribute('aria-label',left?'右利きに切り替える':'左利きに切り替える');}
renderHand();
$('handToggle').onclick=()=>{settings.hand=settings.hand==='left'?'right':'left';renderHand();persist();};
settings.shapeChecks=normalizeShapeSettings(settings.shapeChecks);
settings.recognitionFirst=settings.recognitionFirst===true;
const recognitionFirst=$('recognitionFirst');
recognitionFirst.checked=settings.recognitionFirst;
recognitionFirst.addEventListener('change',()=>{settings.recognitionFirst=recognitionFirst.checked;persist();});
document.body.classList.add('vertical-ui');
settings.shapeOverrides=sanitizeOverrides(settings.shapeOverrides);
if(!['characters','units'].includes(settings.scopeMode))settings.scopeMode='characters';
for(const control of document.querySelectorAll('[data-shape-setting]')){
 const key=control.dataset.shapeSetting;control.value=settings.shapeChecks[key];
 control.addEventListener('change',()=>{settings.shapeChecks=normalizeShapeSettings({...settings.shapeChecks,[key]:control.value});persist();});
}
$('resetShapeSettings').onclick=()=>{settings.shapeChecks=normalizeShapeSettings();for(const control of document.querySelectorAll('[data-shape-setting]'))control.value=settings.shapeChecks[control.dataset.shapeSetting];persist();document.querySelector('.shape-settings').dispatchEvent(new CustomEvent('shape-settings-reset',{detail:settings.shapeChecks}));};
const canvas=$('canvas'),ctx=canvas.getContext('2d');
function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(store));localStorage.setItem(STORAGE_KEY+'-settings',JSON.stringify(settings));}catch(e){storageAvailable=false;$('storageMessage').textContent='記録を保存できません。学習後に「記録を書き出す」で保存してください。';}}
function show(view){sound.stop();reader?.stop();shapeFocus=null;lastShape=null;activeShapePolicy=null;$('shapeFocus').replaceChildren();for(const id of ['setupView','drillView','recordView','resultView'])$(id).hidden=id!==view;$('setupTab').classList.toggle('active',view==='setupView');$('progressTab').classList.toggle('active',view==='recordView');window.scrollTo({top:0,behavior:'smooth'});}
function units(){return data.grades.find(g=>g.grade===+settings.grade).units;}
function selected(){return settings.selections[settings.grade]||[];}
function renderCharacterCards(){
 const container=$('characterGroups');container.replaceChildren();
 const picked=new Set(settings.characters);
 for(const grade of data.grades.map(g=>g.grade)){
  const chars=gradeCharacters(data,grade),section=document.createElement('section');section.className='character-grade';section.dataset.grade=grade;
  const heading=document.createElement('h3');heading.id='character-grade-'+grade;heading.textContent=grade+'年生';
  const count=document.createElement('small');count.textContent=chars.length+'字';heading.append(count);section.setAttribute('aria-labelledby',heading.id);
  const actions=document.createElement('div');actions.className='character-grade-actions';
  for(const [label,add] of [['この学年を全部えらぶ',true],['この学年を外す',false]]){
   const button=document.createElement('button');button.type='button';button.className='text-button';button.textContent=label;button.setAttribute('aria-label',grade+'年生：'+label);
   button.onclick=()=>{const selected=new Set(settings.characters);for(const char of chars)if(add)selected.add(char);else selected.delete(char);settings.characters=[...selected];persist();syncCharacterCards();refreshScope();};actions.append(button);
  }
  const top=document.createElement('div');top.className='character-grade-top';top.append(heading,actions);section.append(top);
  const grid=document.createElement('div');grid.className='character-grid';
  for(const char of chars){
   const button=document.createElement('button');button.type='button';button.className='character-card';button.dataset.char=char;button.textContent=char;
   button.setAttribute('aria-label',char+'（'+grade+'年生）');button.setAttribute('aria-pressed',String(picked.has(char)));button.classList.toggle('selected',picked.has(char));
   button.onclick=()=>{const selected=new Set(settings.characters);if(selected.has(char))selected.delete(char);else selected.add(char);settings.characters=[...selected];persist();syncCharacterCards();refreshScope();};grid.append(button);
  }
  section.append(grid);container.append(section);
 }
 filterCharacterCards();
}
function syncCharacterCards(){
 const picked=new Set(settings.characters);for(const button of $('characterGroups').querySelectorAll('.character-card')){const selected=picked.has(button.dataset.char);button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));}
}
function filterCharacterCards(){
 const query=$('characterSearch').value.trim(),grade=$('characterGradeFilter').value;
 let visible=0;for(const section of $('characterGroups').children){
  let count=0;for(const button of section.querySelectorAll('.character-card')){button.hidden=!!query&&!query.includes(button.dataset.char);if(!button.hidden)count++;}
  section.hidden=!!grade&&section.dataset.grade!==grade||!count;if(!section.hidden)visible+=count;
 }
 $('characterSearchEmpty').hidden=visible>0;
}
function renderScopeMode(){
 const cards=settings.scopeMode==='characters';$('characterPicker').hidden=!cards;$('unitPicker').hidden=cards;
 for(const button of document.querySelectorAll('[data-scope-mode]'))button.setAttribute('aria-pressed',String(button.dataset.scopeMode===settings.scopeMode));
}
function renderUnits(){
 $('units').replaceChildren();let volume;
 for(const [i,u] of units().entries()){
  if(volume!==u.volume){volume=u.volume;const title=document.createElement('p');title.className='volume-heading';title.textContent=volume==='通年'?'単元をえらぶ':volume+'巻';$('units').append(title);}
  const row=document.createElement('div');row.className='unit-row';const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=selected().includes(u.id);input.value=u.id;input.setAttribute('aria-label',u.title);const copy=document.createElement('span');copy.textContent=u.title;
  const note=document.createElement('small');const cs=selectScope(data,settings.grade,[u.id]);note.textContent=cs.join(' ');copy.append(note);label.append(input,copy);
  input.addEventListener('change',()=>{settings.selections[settings.grade]=[...$('units').querySelectorAll('input:checked')].map(x=>x.value);persist();refreshScope();});
  const until=document.createElement('button');until.type='button';until.className='until';until.textContent='ここまで';until.setAttribute('aria-label',u.title+'までを選ぶ');until.addEventListener('click',()=>{settings.selections[settings.grade]=units().slice(0,i+1).map(x=>x.id);persist();renderUnits();refreshScope();});row.append(label,until);$('units').append(row);
 }
}
function refreshScope(){
 const cards=settings.scopeMode==='characters',chars=cards?settings.characters:selectScope(data,settings.grade,selected());questions=cards?questionsForCharacters(data,chars,settings.multiple):questionsFor(data,settings.grade,selected(),settings.multiple);if(settings.mode==='read')questions=readingQuestions(questions,data);
 $('scopeCount').textContent=chars.length;$('selectionSummary').textContent=cards?(chars.length?`${chars.length}字を選択 · ${questions.length}通りの問題`:'れんしゅうしたい かんじを タップしてね。'):selected().length?`${selected().length}単元 · ${questions.length}通りの問題`:'単元をえらんでね。';$('scopePreview').replaceChildren();
 chars.forEach(c=>{const s=document.createElement('span');s.textContent=c;$('scopePreview').append(s);});$('start').disabled=!questions.length;$('quickStart').disabled=!questions.length;
}
async function loadModel(){
 try{
  if(!globalThis.ort)throw Error('実行ライブラリを読み込めません。');
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('./assets/',location.href).href;
  labels=await fetchJSON('./assets/labels.json');
  session=await ort.InferenceSession.create('./assets/recognizer.onnx',{executionProviders:['wasm'],graphOptimizationLevel:'all'});
  modelReady=true;$('modelStatus').textContent='手書きの自動判定が使えます。';
 }catch(e){modelError=e.message;$('modelStatus').textContent='自動判定を読み込めませんでした。答えを見て確認する練習ができます。';console.warn('recognition unavailable',e);}
}
async function fetchJSON(url){const r=await fetch(url);if(!r.ok)throw Error(`データを読み込めません (${r.status})`);return r.json();}
function redraw(){
 $('shapeFocus').replaceChildren();
 ctx.clearRect(0,0,480,480);ctx.lineWidth=11;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#263a32';ctx.fillStyle='#263a32';
 for(const s of [...strokes,...(drawing?[drawing]:[])]){if(!s.length)continue;ctx.beginPath();ctx.moveTo(s[0].x/109*480,s[0].y/109*480);for(const p of s.slice(1))ctx.lineTo(p.x/109*480,p.y/109*480);ctx.stroke();if(s.length===1){ctx.beginPath();ctx.arc(s[0].x/109*480,s[0].y/109*480,5.5,0,Math.PI*2);ctx.fill();}}
 $('strokeCount').textContent=strokes.length+'画';$('check').disabled=judged||busy||!strokes.length||!!drawing;if(reader?.active())reader.refresh();
}
function position(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*109,y:(e.clientY-r.top)/r.height*109};}
canvas.addEventListener('pointerdown',e=>{if(judged||busy||drawing||!current||e.button!==0)return;e.preventDefault();drawing=[position(e)];canvas.setPointerCapture(e.pointerId);redraw();});
canvas.addEventListener('pointermove',e=>{if(!drawing||!canvas.hasPointerCapture(e.pointerId))return;e.preventDefault();for(const sample of (e.getCoalescedEvents?.()||[e])){const p=position(sample);if(Math.hypot(p.x-drawing.at(-1).x,p.y-drawing.at(-1).y)>.3)drawing.push(p);}redraw();});
canvas.addEventListener('pointerup',e=>{if(!drawing||!canvas.hasPointerCapture(e.pointerId))return;drawing.push(position(e));strokes.push(drawing);drawing=null;canvas.releasePointerCapture(e.pointerId);redraw();});
canvas.addEventListener('pointercancel',()=>{drawing=null;redraw();});
function renderGuide(all=false,animateHint=false){
 if(reader?.active()){$('guide').replaceChildren();reader.renderHint(all,animateHint);return;}
 $('guide').replaceChildren();const paths=data.glyphs[current.char].paths;
 paths.slice(0,all?paths.length:hints).forEach((d,i)=>{
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d',d);
  $('guide').append(p);
  if(!all){
   if(animateHint&&i===hints-1){p.setAttribute('pathLength','1');p.classList.add('new-hint-stroke');}
   return;
  }
  p.style.stroke=i===hints-1?'#d47637':'#d4a872';
  p.style.opacity='.7';
  const len=p.getTotalLength();
  p.style.strokeDasharray=String(len);
  p.animate([{strokeDashoffset:len},{strokeDashoffset:0}],{duration:220,delay:i*220,fill:'both'});
  const pt=p.getPointAtLength(0),n=document.createElementNS('http://www.w3.org/2000/svg','text');
  n.setAttribute('x',String(Math.max(3,pt.x-5)));n.setAttribute('y',String(Math.max(7,pt.y-3)));
  n.style.fill='#a26028';n.style.stroke='none';n.style.fontSize='6px';n.textContent=i+1;
  $('guide').append(n);
 });
 const hintCount=data.glyphs[current.char].paths.length;$('hint').disabled=hints>=hintCount||judged||busy;
 $('hint').querySelector('span:nth-child(2)').firstChild.textContent=hints===0?'1かくめを みせて':hints>=hintCount?'ぜんぶ みせたよ':`${hints+1}かくめも みせて`;
}
function referenceStrokes(char=current.char){return data.glyphs[char].paths.map(d=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);const len=p.getTotalLength();return Array.from({length:32},(_,i)=>{const pt=p.getPointAtLength(i*len/31);return{x:pt.x,y:pt.y};});});}
function begin(){
 refreshScope();if(!questions.length)return;sound.unlock();queue=buildQueue(questions,store.records,+settings.length);queueLimit=queue.length+4;queueIndex=0;results=[];show('drillView');loadQuestion();
}
function setCopy(id,parts){
 const el=$(id);el.replaceChildren();for(const [i,text] of parts.entries()){if(i)el.append(document.createElement('wbr'));const phrase=document.createElement('span');phrase.className='copy-chunk';phrase.textContent=text;el.append(phrase);}
}
function appendVerticalText(container,text){
 for(const part of text.split(/([0-9A-Za-z０-９Ａ-Ｚａ-ｚ]{1,3})/).filter(Boolean)){
  if(/^[0-9A-Za-z０-９Ａ-Ｚａ-ｚ]+$/.test(part)){
   const joined=document.createElement('span');joined.className='upright-figure';joined.textContent=part;container.append(joined);
  }else container.append(part);
 }
}
function renderSentence(q,isRead){
 const sentence=$('masked');sentence.replaceChildren();sentence.classList.add('sentence');sentence.dataset.questionId=q.id;
 const target=document.createElement(isRead?'span':'ruby');target.id='sentenceTarget';target.className='sentence-target';
 const base=document.createElement('span');base.className='target-text';appendVerticalText(base,isRead?q.displayWord:q.masked);target.append(base);
 if(!isRead){const rt=document.createElement('rt');rt.textContent=q.reading;target.append(rt);}
 appendVerticalText(sentence,q.before);
 sentence.append(target);
 appendVerticalText(sentence,q.after);
}
function loadQuestion(){
 reader?.stop();token++;if(queueIndex>=queue.length){renderResults();return;}
 current=queue[queueIndex];strokes=[];drawing=null;hints=current.requiresHint?1:0;answerSeen=false;judged=false;busy=false;shapeFocus=null;lastShape=null;activeShapePolicy=null;
 $('shapeFocus').replaceChildren();$('shapeIssues').replaceChildren();$('shapeIssues').hidden=true;$('shapeIssueText').textContent='';
 const isRead=current.mode==='read';$('readingControls').hidden=!isRead;$('writingBox').hidden=false;$('kanaTools').hidden=true;setCopy('questionInstruction',isRead?['ぶんを よんで、','いろの ついた',' ことばを よもう']:['ぶんを よんで、','□の かんじを',' かこう']);$('reading').hidden=true;
 $('reading').textContent=current.reading;renderSentence(current,isRead);setCopy('cue',['よみがなと ぶんを',' ヒントに、','□の かんじを',' かいてね。']);
 $('sessionBadge').textContent=store.records[current.id]?.errors?'復習':'練習';renderProgress();
 $('feedback').textContent='';$('feedback').className='feedback';delete $('feedback').dataset.cue;$('next').hidden=true;$('confirmation').hidden=true;$('answer').disabled=false;$('clear').disabled=false;$('undo').disabled=false;$('check').textContent='できた！ たしかめる 🌸';if(isRead){setCopy('cue',['いろの ついた ぶぶんの',' よみを、','こたえてね。']);reader.unlock();reader.reset();}renderGuide();redraw();
}
async function recognize(kind='kanji'){
 if(!modelReady)throw Error('Model unavailable');
 const sample=document.createElement('canvas');sample.width=sample.height=128;const c=sample.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,128,128);c.drawImage(canvas,0,0,128,128);
 // DaKanji v2 expects light ink on a dark background; grid and hints stay out of this image.
 const pixels=c.getImageData(0,0,128,128).data,values=new Float32Array(128*128);for(let i=0;i<values.length;i++)values[i]=255-(.299*pixels[i*4]+.587*pixels[i*4+1]+.114*pixels[i*4+2]);
 const outputs=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',values,[1,1,128,128])});
 const raw=Array.from(outputs[session.outputNames[0]].data);if(raw.length!==labels.length||raw.some(x=>!Number.isFinite(x)))throw Error('認識結果を読み取れません。');
 const sum=raw.reduce((s,x)=>s+x,0);let probs=raw;
 if(raw.some(x=>x<0)||Math.abs(sum-1)>.1){const m=Math.max(...raw),exp=raw.map(x=>Math.exp(x-m)),s=exp.reduce((a,b)=>a+b,0);probs=exp.map(x=>x/s);}
 return probs.map((confidence,i)=>({char:labels[i],confidence})).filter(p=>kind!=='kana'||/^[ぁ-ゖー]$/.test(p.char)).sort((a,b)=>b.confidence-a.confidence).slice(0,5);
}
const homographs={'ニ':'二','エ':'工','カ':'力','タ':'夕'};
function renderProgress() {
 const attempted = queueIndex + Number(judged);
 $('position').textContent = `${queueIndex + 1} / ${queue.length}問`;
 $('progressFill').style.width = `${attempted / queue.length * 100}%`;
 $('progressTrack').setAttribute('aria-valuemax', queue.length);
 $('progressTrack').setAttribute('aria-valuenow', attempted);
}
function feedback(text,style='review'){
 $('feedback').textContent=text;
 $('feedback').className='feedback '+style;
}
function presentFeedback(cue, title) {
 const panel = $('feedback');
 panel.dataset.cue = cue;
 const heading = document.createElement('strong');
 heading.textContent = title;
 const message = document.createElement('span');
 message.textContent = panel.textContent;
 panel.replaceChildren(heading, message);
 sound.play(cue);
}
function focusPracticeControl(control) {
 control.focus({preventScroll: true});
 control.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
}
function record(outcome){if(judged)return;reader?.stop();
 if(current.mode!=='read'){const policy=activeShapePolicy?.settings||settings.shapeChecks;outcome.shapePolicy='v2;'+Object.keys(DEFAULT_SHAPE_SETTINGS).map(k=>k+'='+policy[k]).join(';');if(lastShape){outcome.engineVersion=lastShape.engineVersion;outcome.ruleSetVersion=lastShape.ruleSetVersion;outcome.shapeResults=lastShape.results;outcome.policySnapshot=lastShape.policySnapshot;}}
 judged=true;store.records[current.id]=updateRecord(store.records[current.id],outcome);persist();results.push({q:current,outcome});
 if((outcome.type!=='correct'||outcome.hints>0||outcome.answerSeen||outcome.needsReview)&&queue.length<queueLimit){const at=Math.min(queue.length,queueIndex+4);if(!queue.slice(queueIndex+1).some(q=>q.id===current.id))queue.splice(at,0,current);}
 const cue = outcome.type === 'correct' && outcome.reason === 'answer' ? 'compare' : outcome.type;
 const isReading = current.mode === 'read';
 const titles = {
  correct: isReading ? 'はなまる！' : '正解！',
  wrong: isReading ? 'おしい！' : 'もうすこし！',
  compare: 'みくらべ できたね',
  answer: 'おてほんを みよう',
 };
 presentFeedback(cue, titles[cue]);
 renderProgress();
 const next = $('next');
 next.textContent = queueIndex + 1 === queue.length ? 'きろくを みる →' : 'つぎの もんだい →';
 next.hidden=false;$('confirmation').hidden=true;$('check').disabled=true;$('clear').disabled=true;$('undo').disabled=true;$('answer').disabled=true;$('hint').disabled=true;if(reader?.active())reader.lock();
 focusPracticeControl(next);
}
function offerConfirmation(text){feedback(text);answerSeen=true;renderGuide(true);$('confirmation').hidden=false;$('check').disabled=true;$('answer').disabled=true;presentFeedback('compare','おてほんと くらべよう');focusPracticeControl($('selfCorrect'));}
let shapeFocus=null,lastShape=null,activeShapePolicy=null;
function renderShapeFocus(){
 const overlay=$('shapeFocus');overlay.replaceChildren();if(!shapeFocus)return;
 for(const number of new Set([shapeFocus.across,shapeFocus.stroke,...(shapeFocus.actualIndices||[]).map(i=>i+1)])){
  const points=strokes[number-1];if(!points?.length)continue;
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',points.map((p,i)=>(i?'L':'M')+p.x+','+p.y).join(' '));overlay.append(path);
 }
 const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');circle.setAttribute('cx',shapeFocus.point.x);circle.setAttribute('cy',shapeFocus.point.y);circle.setAttribute('r',shapeFocus.radius);circle.classList.add('focus-circle');overlay.append(circle);
 for(const point of (shapeFocus.anchors||[shapeFocus.tip,shapeFocus.acrossPoint]).filter(Boolean)){
  const anchor=document.createElementNS('http://www.w3.org/2000/svg','circle');anchor.setAttribute('cx',point.x);anchor.setAttribute('cy',point.y);anchor.setAttribute('r','1.3');anchor.classList.add('focus-anchor');overlay.append(anchor);
 }
}
function showShapeIssues(shape){
 const issues=[...shape.checks,...(shape.writingChecks||[]),...(shape.beautyChecks||[])].filter(c=>!['pass','skipped','unavailable'].includes(c.status));
 let selected=issues.find(c=>c.id===shape.ruleId&&c.focus)||issues.find(c=>c.focus)||issues[0],page=0;
 const panel=$('shapeIssues');panel.hidden=issues.length<2;
 const selectIssue=issue=>{selected=issue;shapeFocus=issue?.focus||null;$('shapeFocus').classList.toggle('position-advice',issue?.category==='writingPosition'&&issue?.adviceOnly===true);$('shapeIssueText').textContent=issue?(issue.adviceOnly||issue.layer==='beauty'?'きれいに かく ヒント：':'かきかたの れんしゅう：')+(issue.childText||'いろの ついた ところを、おてほんと みくらべよう。')+(issue.focus?'':'どの せんか、うまく わからなかったよ。おてほんと いっしょに みよう。'):'';renderShapeFocus();};
 const renderPage=()=>{panel.replaceChildren();for(const issue of issues.slice(page*4,page*4+4)){const button=document.createElement('button');button.type='button';button.textContent=issue.childLabel||'ここを みよう';button.setAttribute('aria-pressed',String(issue===selected));button.onclick=()=>{selectIssue(issue);renderPage();};panel.append(button);}
  if(issues.length>4)for(const [label,to] of [['まえの ところ',page-1],['つぎの ところ',page+1]]){const button=document.createElement('button');button.type='button';button.textContent=label;button.disabled=to<0||to>=Math.ceil(issues.length/4);button.onclick=()=>{page=to;selectIssue(issues[page*4]);renderPage();};panel.append(button);}
 };
 selectIssue(selected);renderPage();return issues.length?'いろの ついた ところを、ひとつずつ みよう。':'';
}

async function check(){sound.unlock();if(reader?.active()){reader.judge();return;}
 if(!strokes.length||judged||busy)return;
 if(!modelReady){offerConfirmation('じが うまく よめなかったよ。こたえの おてほんと みくらべよう。');return;}
 activeShapePolicy={settings:{...settings.shapeChecks},overrides:sanitizeOverrides(settings.shapeOverrides)};lastShape=null;busy=true;$('check').textContent='じを よんでいるよ…';redraw();const requestToken=token;
 try{
  const predictions=await recognize();if(requestToken!==token)return;const best=predictions[0],recognized=homographs[best.char]||best.char;
  if(best.confidence<.55){offerConfirmation('じが うまく よめなかったよ。まちがいには しないよ。おてほんと いっしょに たしかめよう。');return;}
  if(settings.recognitionFirst&&recognized===current.char){
   feedback(hints||answerSeen?'ヒントで おもいだせたね。':'じぶんの ちからで かけたね。','good');
   record({type:'correct',hints,answerSeen,recognized});
   return;
  }
  const reference=referenceStrokes(),analysis=analyzeCharacterWriting(current.char,strokes,reference,activeShapePolicy.settings);
  const shape=checkCharacterShape(current.char,strokes,reference,activeShapePolicy.settings,{overrides:activeShapePolicy.overrides});lastShape=shape;
  if(recognized===current.char){
   if(shape.status==='fail'){
    feedback(showShapeIssues(shape)||shape.text);
    record({type:'wrong',hints,answerSeen,reason:shape.kind,recognized});return;
   }
   if(shape.status==='uncertain'){
    offerConfirmation('「'+current.char+'」に みえたよ。\n'+(showShapeIssues(shape)||shape.text));return;
   }
   const writing=shape.writingChecks?.filter(c=>!['pass','skipped','unavailable'].includes(c.status))||[];
   const practice=writing.filter(c=>!c.adviceOnly),referenceNotes=writing.filter(c=>c.adviceOnly);
   if(practice.length&&analysis.type==='good'){analysis.type=practice[0].kind;analysis.text=practice[0].childText||'まるの なかを、おてほんと みくらべよう。';}
   const referenceText=referenceNotes.length?'\nもっと きれいに かく ヒントも あるよ。':'';
   const beauty=[...(shape.beautyChecks||[]),...(shape.presentationHints||[])].filter(c=>!['pass','skipped','unavailable'].includes(c.status));
   const beautyText=beauty.length&&!referenceNotes.length?'\nもっと きれいに かく ヒントも あるよ。':'';
   const issues=[...writing,...beauty];if(issues.length)showShapeIssues({checks:issues,focus:issues[0].focus,ruleId:issues[0].id});
   feedback(`${hints||answerSeen?'ヒントで おもいだせたね。':'じぶんの ちからで かけたね。'}\n${analysis.text}${referenceText}${beautyText}`,analysis.type==='good'?'good':'review');
   // Correct character with a stroke problem needs review; it is not counted as fluent mastery.
   const outcome={type:'correct',hints,answerSeen,reason:analysis.type==='good'?'':analysis.type,recognized,needsReview:analysis.type!=='good',beautyNotes:beauty.map(c=>c.id)};
   record(outcome);
  }else if(predictions.some(p=>(homographs[p.char]||p.char)===current.char&&p.confidence>.12)){
   offerConfirmation('似ている字の候補がありました。お手本と比べて確認しよう。');
  }else{
   feedback(`「${recognized}」に みえたよ。\nこたえは「${current.char}」。${analysis.type==='good'?'おてほんと、どこが ちがうか みてみよう。':analysis.text}`);answerSeen=true;renderGuide(true);record({type:'wrong',hints,answerSeen:true,reason:recognized!==current.char?'different-character':analysis.type,recognized});
  }
 }catch(e){if(requestToken!==token)return;offerConfirmation('自動判定が止まりました。今回は、お手本と比べて確認しよう。');console.warn(e);}
 finally{if(requestToken===token){busy=false;$('check').textContent='できた！ たしかめる 🌸';redraw();renderShapeFocus();if(!$('confirmation').hidden)$('check').disabled=true;}}
}
function renderResults(){show('resultView');sound.play('finish');focusPracticeControl($('resultTitle'));const independent=results.filter(r=>r.outcome.type==='correct'&&!r.outcome.hints&&!r.outcome.answerSeen&&!r.outcome.needsReview).length,helped=results.filter(r=>r.outcome.type==='correct'&&(r.outcome.hints||r.outcome.answerSeen||r.outcome.needsReview)).length,wrong=results.length-independent-helped;
 $('resultMessage').textContent=`${results.length}問練習しました。${storageAvailable?'記録はこの端末に保存しました。':'記録の保存ができません。学習の記録から書き出してください。'}`;metrics($('resultCounts'),[['自力で正解',independent],['ヒント・確認で正解',helped],['もう一度練習',wrong]]);$('resultItems').replaceChildren();
 const byChar=new Map();for(const r of results)byChar.set(r.q.char,r);for(const r of byChar.values()){const row=document.createElement('div');row.className='result-row';const c=document.createElement('strong');c.className='record-char';c.textContent=r.q.char;const text=document.createElement('div');text.textContent=r.q.word+'（'+r.q.reading+'）';const badge=document.createElement('span');badge.className='badge';badge.textContent=r.outcome.type==='correct'&&!r.outcome.hints&&!r.outcome.answerSeen&&!r.outcome.needsReview?'翌日以降に復習':'もう一度復習';row.append(c,text,badge);$('resultItems').append(row);}}
function metrics(el,items){el.replaceChildren();for(const [label,n] of items){const div=document.createElement('div');div.className='metric';const strong=document.createElement('strong');strong.textContent=n;const span=document.createElement('span');span.textContent=label;div.append(strong,span);el.append(div);}}
function renderMasteredCharacters(entries){
 if(!data)return;
 const mastered={write:new Set(),read:new Set()};
 for(const [id,record] of entries){
  if(record.stage<3||record.streak<3)continue;
  const [char]=id.split('|');
  if(!Object.hasOwn(data.glyphs,char))continue;
  mastered[id.endsWith('|read')?'read':'write'].add(char);
 }
 for(const [mode,id] of [['write','masteredWriting'],['read','masteredReading']]){
  const list=$(id);
  list.replaceChildren();
  for(const {grade} of data.grades){
   const chars=gradeCharacters(data,grade).filter(char=>mastered[mode].has(char));
   if(!chars.length)continue;
   const row=document.createElement('li');
   const label=document.createElement('strong');label.textContent=`${grade}年生・${chars.length}字`;
   row.append(label,document.createTextNode(chars.join('　')));
   list.append(row);
  }
  list.hidden=mastered[mode].size===0;
  $(id+'Empty').hidden=!list.hidden;
 }
}
const reasonNames={internalBars:'囲みの中の横線',strokePresence:'必要な線の過不足',topology:'線の位置関係',lengthIdentity:'字を区別する線の長短',compactEnding:'短い終画の収まり',hookGeometry:'はねの形',sweepGeometry:'はらいの向き',risingStroke:'偏の払い上げ',boundedEndpoint:'縦線の上下',contact:'線のつながり',reading:'よみをもう一度', 'different-character':'別の字に似ていた',protrusion:'横線より上に出る線',containment:'金へんの縦線の上下',connection:'金へんの1・2画目のつながり',rise:'金へんの8画目の払い上げ',sweepEnd:'右払いの終わり',count:'画の数',direction:'書く向き',order:'書き順',shape:'画の位置・長さ',answer:'答えを見て確認'};
function renderRecords(){
 const entries=Object.entries(store.records);metrics($('recordSummary'),[['練習したことば',entries.length],['復習の時期',entries.filter(([,r])=>r.due<=Date.now()).length],['自力で3回以上',entries.filter(([,r])=>r.stage>=3&&r.streak>=3).length]]);$('recordList').replaceChildren();
 renderMasteredCharacters(entries);
 if(!entries.length){const p=document.createElement('p');p.textContent='まだ記録はありません。単元を選んで練習してみよう。';$('recordList').append(p);return;}
 for(const [id,r] of entries.sort((a,b)=>a[1].due-b[1].due).slice(0,100)){
  const [char,word,reading]=id.split('|');const mode=id.split('|').at(-1);const row=document.createElement('div');row.className='record-row';const c=document.createElement('strong');c.className='record-char';c.textContent=char;const detail=document.createElement('div');detail.className='record-detail';detail.textContent=`${word==='direct'?char:word}（${reading}）・${mode==='read'?'よむ':'かく'}`;const small=document.createElement('small');small.textContent=`自力 ${r.correct}回 · ヒント ${r.helped}回 · 練習し直し ${r.errors}回`;detail.append(small);
  const issues=[...new Set(r.history.map(h=>h.reason).filter(Boolean))];if(issues.length){const reason=document.createElement('small');reason.className='reason-label';reason.textContent='見直すところ：'+issues.map(x=>reasonNames[x]||'ヒントで確認').join('、');detail.append(reason);}
  const due=document.createElement('span');due.className='badge';due.textContent=r.due<=Date.now()?'今、復習しよう':new Date(r.due).toLocaleDateString('ja-JP',{month:'numeric',day:'numeric'})+'に復習';row.append(c,detail,due);$('recordList').append(row);
 }
}
$('grade').addEventListener('change',()=>{settings.grade=+$('grade').value;if(!Array.isArray(settings.selections[settings.grade]))settings.selections[settings.grade]=[units()[0].id];persist();renderUnits();refreshScope();});
$('multiple').addEventListener('change',()=>{settings.multiple=$('multiple').checked;persist();refreshScope();});$('sessionLength').addEventListener('change',()=>{settings.length=+$('sessionLength').value;persist();});
for(const button of document.querySelectorAll('[data-scope-mode]'))button.onclick=()=>{settings.scopeMode=button.dataset.scopeMode;persist();renderScopeMode();refreshScope();};
$('characterSearch').addEventListener('input',filterCharacterCards);$('characterGradeFilter').addEventListener('change',filterCharacterCards);
$('characterSelectAll').onclick=()=>{settings.characters=Object.keys(data.glyphs);persist();syncCharacterCards();refreshScope();};
$('characterSelectNone').onclick=()=>{settings.characters=[];persist();syncCharacterCards();refreshScope();};
$('selectAll').onclick=()=>{settings.selections[settings.grade]=units().map(u=>u.id);persist();renderUnits();refreshScope();};$('selectNone').onclick=()=>{settings.selections[settings.grade]=[];persist();renderUnits();refreshScope();};$('start').onclick=$('quickStart').onclick=begin;
$('setupTab').onclick=$('back').onclick=$('finish').onclick=()=>{token++;busy=false;show('setupView');refreshScope();};$('progressTab').onclick=()=>{token++;busy=false;renderRecords();show('recordView');};$('restart').onclick=begin;
$('undo').onclick=()=>{if(judged||busy)return;strokes.pop();shapeFocus=null;lastShape=null;$('shapeIssues').hidden=true;$('shapeIssueText').textContent='';redraw();};$('clear').onclick=()=>{if(judged||busy)return;strokes=[];drawing=null;shapeFocus=null;lastShape=null;$('shapeIssues').hidden=true;$('shapeIssueText').textContent='';redraw();};
$('hint').onclick=()=>{if(judged||busy)return;hints++;renderGuide(false,true);sound.play('hint');if(reader?.active()){feedback('ひらがなの ヒントを ひとふで ふやしたよ。');return;}feedback(`${hints}かくめまで みせたよ。つづきを かいてみよう。`);};
$('answer').onclick=()=>{if(judged||busy)return;answerSeen=true;renderGuide(true);if(reader?.active()){feedback('こたえは「'+current.reading+'」。こえに だして よんでみよう。');record({type:'answer',hints,answerSeen:true,reason:'answer'});return;}feedback(`こたえは「${current.char}」。${data.glyphs[current.char].paths.length}かくだよ。\n1かくめから じゅんばんに みよう。`);record({type:'answer',hints,answerSeen:true,reason:'answer'});};$('check').onclick=check;
$('selfCorrect').onclick=()=>{feedback('おてほんと みくらべられたね。つぎは ヒントなしで かこう。','good');record({type:'correct',hints,answerSeen:true,reason:'answer'});};$('selfWrong').onclick=()=>{feedback('また あとで、この じを れんしゅうしよう。');record({type:'wrong',hints,answerSeen:true,reason:'answer'});};
$('next').onclick=()=>{
 sound.stop();
 queueIndex++;
 loadQuestion();
 if (!$('drillView').hidden && document.activeElement !== $('readingInput')) {
  focusPracticeControl($('questionInstruction'));
 }
};
$('export').onclick=()=>{const blob=new Blob([JSON.stringify(store,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ひとふでヒント-学習記録.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('import').onchange=async()=>{try{const file=$('import').files[0];if(!file)return;if(file.size>5e6)throw Error('記録ファイルが大きすぎます。');const incoming=validateProgress(JSON.parse(await file.text()));for(const [id,r] of Object.entries(incoming.records))if(!store.records[id]||(r.lastSeen||0)>(store.records[id].lastSeen||0))store.records[id]=r;persist();renderRecords();$('storageMessage').textContent='記録を読み込みました。新しい記録を優先してまとめています。';}catch(e){$('storageMessage').textContent='読み込めませんでした：'+e.message;}finally{$('import').value='';}};
try{
 [data,kana]=await Promise.all([fetchJSON('./data/curriculum.json'),fetchJSON('./data/kana.json')]);
 try{const [components,rules]=await Promise.all([fetchJSON('./data/shape-components.json'),fetchJSON('./data/shape-rules.json')]);configureShapeData(components,rules);$('shapeCoverage').textContent='1,026字・9,662画の始点／終点／経路／終わりの向き／長さ、47,138組の線の関係、5,567部品を棚卸し済みです。手本の特徴と教育上の必須性は別です。筆圧・止める力は測定せず、実筆跡での校正は未実施です。';}catch(e){$('shapeCoverage').textContent='追加の字形データを読み込めません。文字認識と従来の確認で練習できます。';console.warn(e);}
 setupCharacterShapeSettings();
 reader=createReading({$,kana,getCurrent:()=>current,getState:()=>({judged,busy,strokes,drawing,hints,answerSeen}),setStrokes:s=>{strokes=s;redraw();},setBusy:value=>{busy=value;redraw();},recognize,record,feedback});reader.setQuestions(()=>questions);
 if(!['write','read'].includes(settings.mode))settings.mode='write';
 document.body.classList.toggle('vertical-ui',settings.vertical!==false);
 $('verticalToggle').setAttribute('aria-pressed',String(settings.vertical!==false));$('verticalToggle').textContent=settings.vertical===false?'よこがき ↔':'たてがき ↕';
 $('verticalToggle').onclick=()=>{settings.vertical=settings.vertical===false;document.body.classList.toggle('vertical-ui',settings.vertical);$('verticalToggle').setAttribute('aria-pressed',String(settings.vertical));$('verticalToggle').textContent=settings.vertical?'たてがき ↕':'よこがき ↔';persist();};
 for(const radio of document.querySelectorAll('input[name="mode"]')){radio.checked=radio.value===settings.mode;radio.onchange=()=>{settings.mode=radio.value;persist();refreshScope();};}
 $('grade').value=settings.grade;$('multiple').checked=settings.multiple;$('sessionLength').value=[5,10,20].includes(+settings.length)?settings.length:10;
 for(const g of data.grades)if(!Array.isArray(settings.selections[g.grade]))settings.selections[g.grade]=[g.units[0].id];
 settings.characters=selectedCharacters(data,settings.characters);renderCharacterCards();renderScopeMode();renderUnits();refreshScope();
 if(!$('recordView').hidden)renderRecords();
 await loadModel();
}catch(e){$('fatal').hidden=false;$('fatal').textContent='漢字のデータを読み込めません。HTTPでアプリを開き直してください。';console.error(e);}

function setupCharacterShapeSettings(){
 let rulePage=0;const filter=$('shapeRuleCategory');
 const select=$('shapeCharacter');for(const char of Object.keys(data.glyphs).sort((a,b)=>data.glyphs[a].grade-data.glyphs[b].grade||a.codePointAt(0)-b.codePointAt(0))){const o=document.createElement('option');o.value=char;o.textContent=char+'（'+data.glyphs[char].grade+'年）';select.append(o);}
 const names={beautyCenter:'たての中心線',beautySymmetry:'縦画から左右の長さ',writingPosition:'始点・終点の位置',writingPath:'線の経路・折れ曲がり',writingFinish:'終わりの向き',writingCrossing:'交差・突き出す長さ',writingSeparation:'線の離れ',beautyLayout:'全部品の位置・大きさ',beautyParallel:'横線の平行',beautySlope:'横線の右上がり',structure:'骨組み・線の過不足',structureContact:'線の接触（参考）',internalBars:'囲みの中の横線',identityLength:'字を区別する長短',identityExtent:'字を区別する突出',compactEnding:'短い終画',writingHook:'はねの形',writingSweep:'はらいの形',writingRise:'偏の払い上げ',writingBounds:'偏の縦線の上下',writingContact:'偏の線の接続',beautyLength:'美文字：線の長短',beautyAspect:'美文字：部品の幅',beautySpacing:'美文字：目の間隔'};
 function render(){const char=select.value,box=$('shapeCharacterRules');box.replaceChildren();const own=settings.shapeOverrides[char]||{categories:{},rules:{}};
  const add=(key,label,type,category)=>{const row=document.createElement('label'),title=document.createElement('span');title.textContent=label;const control=document.createElement('select');for(const [v,t] of [['','共通設定を使う'],['off','見ない'],['relaxed','ゆるめ'],['normal','標準'],['strict','厳しめ']]){const o=document.createElement('option');o.value=v;o.textContent=t;control.append(o);}control.value=own[type][key]||'';control.dataset.category=category;if(type==='rules')control.dataset.ruleId=key;const note=document.createElement('small');const actual=()=>{const global=settings.shapeChecks[category],value=global==='off'?'off':own.rules[type==='rules'?key:'']||own.categories[category]||global;note.textContent='実効値：'+({off:'見ない',relaxed:'ゆるめ',normal:'標準',strict:'厳しめ'}[value]||'見ない')+(global==='off'?'（共通設定が優先）':own[type][key]?'（この字の調整）':'（継承）');};actual();control.onchange=()=>{if(control.value)own[type][key]=control.value;else delete own[type][key];settings.shapeOverrides[char]=own;persist();actual();};row.append(title,control,note);box.append(row);};
  const all=rulesForCharacter(char),applicable=new Set(all.map(r=>r.category)),old=filter.value;
  if(balancedReference(char,referenceStrokes(char))){applicable.add('beautyCenter');applicable.add('beautySymmetry');}
  filter.replaceChildren(...[...applicable].map(key=>new Option(names[key]||key,key)));filter.value=applicable.has(old)?old:applicable.has('writingPosition')?'writingPosition':[...applicable][0];
  const chosen=filter.value,rows=all.filter(r=>r.category===chosen),pages=Math.max(1,Math.ceil(rows.length/8));rulePage=Math.min(rulePage,pages-1);
  if(chosen)add(chosen,names[chosen]||chosen,'categories',chosen);
  for(const rule of rows.slice(rulePage*8,rulePage*8+8))add(rule.id,rule.label+'：'+rule.text,'rules',rule.category);
  const pager=$('shapeRulePager');pager.replaceChildren();for(const [text,to] of [['前へ',rulePage-1],[(rulePage+1)+'／'+pages+'頁（'+rows.length+'箇所）',rulePage],['次へ',rulePage+1]]){const button=document.createElement('button');button.type='button';button.textContent=text;button.disabled=to===rulePage||to<0||to>=pages;button.onclick=()=>{rulePage=to;render();};pager.append(button);}
  $('shapeCharacterReview').href='shape-review.html?char='+encodeURIComponent(char)+'&category='+encodeURIComponent(['beautyCenter','beautySymmetry'].includes(chosen)?'beautyLayout':chosen);
  $('resetCharacterShape').onclick=()=>{delete settings.shapeOverrides[char];persist();render();};
 }
 filter.onchange=()=>{rulePage=0;render();};select.onchange=()=>{rulePage=0;render();};render();for(const control of document.querySelectorAll('[data-shape-setting]'))control.addEventListener('change',render);$('resetShapeSettings').addEventListener('click',render);
}
