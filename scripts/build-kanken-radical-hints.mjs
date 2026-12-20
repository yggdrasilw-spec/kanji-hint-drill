import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {forms,positionOverrides} from './kanken-radical-forms.mjs';

const root = resolve(import.meta.dirname,'..');
const json = path => JSON.parse(readFileSync(resolve(root,path),'utf8'));
const {characters} = json('data/shape-components.json');
const curriculum = json('data/curriculum.json');
const {glyphs} = curriculum;
const output = resolve(process.argv[2] || resolve(root,'qa/radical-hints'));
const dictionary = json('scripts/kanken-radical-evidence.json');
const assets = resolve(root,'kanken/shared/radical-hints');
const sourceBase = 'https://github.com/KanjiVG/kanjivg/blob/master/kanji/';
const license = 'https://creativecommons.org/licenses/by-sa/3.0/';
const bankLabel = label => label === '日へん' ? 'ひへん' : label;
const retiredCorrections = {
  助:{radical:'力',source:'https://www.kanjipedia.jp/sakuin/bushu/detail/2/19'},
  字:{radical:'子',source:'https://www.kanjipedia.jp/sakuin/bushu/detail/3/38'},
  初:{radical:'刀',source:'https://www.kanjipedia.jp/sakuin/bushu/detail/2/18'}
};
const records = [];
const notes = [];
const diagrams = new Map();
const runtimeFiles = new Map();
const positionNames = {left:'左',right:'右',top:'上',bottom:'下',nyo:'左下',kamae:'囲い',tare:'左上',standalone:'単独'};
const blank = {left:[55,13,43,83],right:[11,13,42,83],top:[13,57,83,39],
  bottom:[13,13,83,45],nyo:[42,12,54,62],kamae:[37,43,36,43],tare:[39,36,54,57]};
// These representatives need more clearance between their strokes and the empty guide.
const blankByForm = {strike:[11,13,24,83],head:[11,13,38,83],cart:[58,13,40,83],
  'heart-bottom':[13,13,83,42],gate:[37,46,36,40],rain:[13,59,83,37]};
const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const write = (file,text) => {mkdirSync(dirname(file),{recursive:true});writeFileSync(file,text);};
const svgSource = char => sourceBase + char.codePointAt(0).toString(16).padStart(5,'0') + '.svg';

function resolveShape(form,char) {
  const components = characters[char]?.components || [];
  const valid = components.filter(({attributes,strokes}) =>
    attributes.element === form.element && (attributes.original || attributes.element) === form.canonical &&
    (positionOverrides[char+':'+form.element] || attributes.position ||
      (strokes.length === glyphs[char]?.paths.length ? 'standalone' : '')) === form.position);
  if (valid.length !== 1) return null;
  const component = valid[0];
  const paths = component.strokes.map(stroke => glyphs[char]?.paths[stroke-1]);
  if (!paths.every(Boolean) || (!form.review && paths.length >= glyphs[char].paths.length)) return null;
  return {char,strokes:component.strokes,marker:component.attributes.radical || null,paths,source:svgSource(char)};
}

function dictionaryEvidence(form,chars) {
  const entry = dictionary[form.id];
  if (!entry) return null;
  return {source:entry.source,matches:chars.filter(char=>entry.matches.includes(char)),
    differs:chars.filter(char=>entry.differs.includes(char)),
    unknown:chars.filter(char=>!entry.matches.includes(char) && !entry.differs.includes(char))};
}

function record(grade,q,usage,bank,chars,label,variants = []) {
  const matches = forms.filter(form => (q.retired || !form.review) && form.bank.includes(bank) &&
    chars.every(char => resolveShape(form,char)));
  const form = matches.length === 1 ? matches[0] : null;
  const evidence = form ? dictionaryEvidence(form,chars) : null;
  const namesAgree = !label || (form && label === bankLabel(form.label));
  const row = {grade,question:q.id,usage,bank,bankLabel:label || null,chars,
    form:form?.id || null,retired:Boolean(q.retired),legacy:Boolean(q.examLegacy),
    geometry:form ? chars.map(char=>{const {paths,...shape}=resolveShape(form,char);return shape;}) : [],
    publishedDictionary:evidence,choices:variants,namesAgree};
  row.classification = evidence?.differs.length ? 'component-only' :
    evidence && !evidence.unknown.length ? 'dictionary-confirmed' : form ? 'unconfirmed' : 'component-not-confirmed';
  if (q.retired) row.retiredCorrections = chars.map(char=>retiredCorrections[char]).filter(Boolean);
  records.push(row);
  if (row.classification !== 'dictionary-confirmed' || !namesAgree) {
    notes.push({grade,question:q.id,usage,bank,chars,retired:row.retired,
      geometry:form?.id || null,classification:row.classification,namesAgree,retiredCorrections:row.retiredCorrections,dictionaryDifferences:evidence?.differs || [],source:evidence?.source || null});
  }
}

for (const grade of [5,6,7,8,9,10]) {
  const file = grade === 10 ? 'kanken10/data/kanken10-questions.json' : 'kanken'+grade+'/data/questions.json';
  const bank = expandDedicatedSections(expandFinalQuestions(expandWritingPools(expandGradePools(expandMockBank(addPracticeContent(json(file),curriculum),curriculum),curriculum),curriculum),curriculum),curriculum);
  for (const q of bank.questions) {
    if (q.radical) {
      record(grade,q,'shared-hint',q.radical,(q.items || q.pair).map(part=>part.answer),q.radicalName);
    } else if (q.sectionId === 'radical-writing' && q.cue) {
      const [bank,label] = q.cue.split(/[（）]/u);
      record(grade,q,'writing-hint',bank,[q.answer],label);
    } else if (q.sectionId === 'radical-pair') {
      const [first,second] = q.items;
      const shapeIsInk = second.inkKind === 'radical';
      record(grade,q,'answer',shapeIsInk ? second.answer : first.answer,[...q.target],
        shapeIsInk ? first.answer : second.answer, q.items.map(part=>part.choices || []));
      if (q.radicalAnswerForm) assert.equal(q.radicalAnswerForm,records.at(-1).form,q.id);
      if (shapeIsInk) {
        const form = forms.find(form=>form.id===records.at(-1).form);
        assert.deepEqual(form && resolveShape(form,second.char).strokes,second.indices,q.id);
      }
    }
  }
}

function drawing(form,shape) {
  const field = blankByForm[form.id] || blank[form.position];
  const background = field ? '<rect x="'+field[0]+'" y="'+field[1]+'" width="'+field[2]+'" height="'+field[3]+
    '" rx="4" fill="#e5efe8" stroke="#719a89" stroke-width="1.5" stroke-dasharray="3 3"/>' : '';
  return background + '<g fill="none" stroke="#213732" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">'+
    shape.paths.map(d=>'<path d="'+d+'"/>').join('')+'</g>';
}

for (const form of forms) {
  const shape = resolveShape(form,form.sample);
  assert.ok(shape,form.id);
  const image = drawing(form,shape);
  const credit = 'KanjiVG / Ulrich Apel, CC BY-SA 3.0. Source: '+shape.source+
    '. Changes: retained strokes '+shape.strokes.join(', ')+' in their original coordinates; styled strokes and added an empty guide where applicable. License: '+license;
  const file = (form.review ? output : assets)+'/'+form.id+'.svg';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 109 109">\n<metadata>'+
    escape(credit)+'</metadata>\n'+image+'\n</svg>\n';
  if (form.review) write(file,svg);
  else runtimeFiles.set(file,svg);
  diagrams.set(form.id,{...form,file,image,source:shape.source,strokes:shape.strokes,license,
    nameEvidence:dictionaryEvidence(form,[form.sample])});
}

const supported = records.filter(row=>!row.retired);
const live = supported.filter(row=>!row.legacy);
const legacy = supported.filter(row=>row.legacy);
const eligible = supported.filter(row=>row.form);
assert.equal(new Set(records.map(row=>row.question)).size,records.length,'Repeated bank ID');
const count = rows => ({total:rows.length,covered:rows.filter(row=>row.form).length,
  missing:rows.filter(row=>!row.form).length,nameConflicts:rows.filter(row=>!row.namesAgree).length,
  dictionaryChecked:rows.filter(row=>row.publishedDictionary && !row.publishedDictionary.unknown.length).length,
  dictionaryDifferences:rows.filter(row=>row.publishedDictionary?.differs.length).length});
const canonical214 = new Map(Array.from({length:214},(_,i)=>[String.fromCodePoint(0x2f00+i).normalize('NFKC'),i+1]));
const used = forms.filter(form=>eligible.some(row=>row.form===form.id));
const baseFor = form => form.canonical === '辶' ? '辵' : form.canonical.normalize('NFKC');
const bases = new Set(used.map(baseFor));
const liveForms = new Set(live.map(row=>row.form));
assert.ok([...bases].every(base=>canonical214.has(base)));
const summary = {live:count(live),legacy:count(legacy),supported:count(supported),byGrade:Object.fromEntries([5,6,7,8,9,10].map(g=>[g,count(live.filter(row=>row.grade===g))])),
  byUsage:Object.fromEntries(['shared-hint','writing-hint','answer'].map(usage=>[usage,count(live.filter(row=>row.usage===usage))])),
  retired:count(records.filter(row=>row.retired)),activeForms:liveForms.size,
  supportedForms:used.length,
  generalRadicals:{canonicalTotal:canonical214.size,distinctBasesInCurrentForms:new Set(used.filter(form=>liveForms.has(form.id)).map(baseFor)).size,
    distinctBasesIncludingLegacy:bases.size,standaloneImagesInApp:0,positionedFormsInApp:used.length}};
const manifest = Object.fromEntries(used.map(({id,label})=>[id,label]));
const ids = usage => Object.fromEntries(eligible.filter(row=>usage.includes(row.usage)).map(row=>[row.question,row.form]));
runtimeFiles.set(resolve(assets,'index.mjs'),'// Generated by scripts/build-kanken-radical-hints.mjs.\n'+
  'export const labels = '+JSON.stringify(manifest,null,2)+';\n'+
  'export const hints = '+JSON.stringify(ids(['shared-hint','writing-hint']),null,2)+';\n'+
  'export const answers = '+JSON.stringify(ids(['answer']),null,2)+';\n');

const aliases = {sun:['ひへん','にちへん'],earth:['どへん'],rain:['あまかんむり'],
  strike:['ぼくづくり'],walk:['しんにゅう'],fire:['れんが'],grass:['そうこう']};
function catalogEntry(form) {
  const source = diagrams.get(form.id);
  const indexPage = source.nameEvidence?.source;
  const kanjipediaIndexNumber = Number(indexPage?.split('/').at(-1));
  return {radicalId:'kanjipedia:'+kanjipediaIndexNumber,kanjipediaIndexNumber,
    kangxiNumber:canonical214.get(baseFor(form)),formId:form.id,form:form.element,
    position:form.position,reading:form.label,aliases:aliases[form.id] || [],
    file:'kanken/shared/radical-hints/'+form.id+'.svg',
    sources:{indexPage,exampleSvg:source.source},license};
}
const formCatalog = used.map(catalogEntry);
const catalogByForm = new Map(formCatalog.map(form=>[form.formId,form]));
const kanji = new Map();
for (const row of eligible) for (const shape of row.geometry) {
  const form = catalogByForm.get(row.form);
  const key = shape.char+':'+row.form;
  const existing = kanji.get(key);
  if (existing && (!existing.legacyOnly || row.legacy)) continue;
  kanji.set(key,{kanji:shape.char,radicalId:form.radicalId,kanjipediaIndexNumber:form.kanjipediaIndexNumber,
    kangxiNumber:form.kangxiNumber,
    formId:form.formId,form:form.form,position:form.position,reading:form.reading,aliases:form.aliases,
    legacyOnly:row.legacy,role:'radical',sources:{indexPage:form.sources.indexPage,kanjiVG:shape.source}});
}
write(resolve(output,'catalog.json'),JSON.stringify({forms:formCatalog,kanji:[...kanji.values()]},null,2)+'\n');

const cards = [...diagrams.values()];
const contact = cards.map(({id,label,position,sample,image,review},i) => {
  const x = (i%5)*190+12, y = Math.floor(i/5)*154+75;
  return '<g transform="translate('+x+' '+y+')"><rect width="178" height="145" rx="10" fill="'+
    (review?'#fff2db':'#fffef9')+'" stroke="#cad6cd"/><g transform="translate(42 2) scale(.86)">'+image+
    '</g><text x="89" y="112" class="label">'+escape(label)+'</text><text x="89" y="133">'+
    escape(id+' · '+positionNames[position]+' · '+sample)+'</text></g>';
}).join('\n');
const height = Math.ceil(cards.length/5)*154+88;
write(resolve(output,'contact-sheet.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="970" height="'+height+
  '" viewBox="0 0 970 '+height+'"><metadata>KanjiVG / Ulrich Apel; adapted component strokes, source SVGs in audit.json. CC BY-SA 3.0: '+license+
  '</metadata><style>text{font:14px system-ui,sans-serif;fill:#213732;text-anchor:middle} .label{font:bold 17px system-ui,sans-serif}</style>'+
  '<rect width="970" height="'+height+'" fill="#eef3ee"/><text x="485" y="26" class="label">部首の字形と位置</text>'+
  '<text x="485" y="52">白＝アプリ対象　黄＝比較用　濃い線＝部品の画　点線枠＝答えを伏せる範囲　下段＝位置・出典字</text>'+
  contact+'</svg>\n');
write(resolve(output,'audit.json'),JSON.stringify({summary,notes,records,forms:cards.map(({image,...form})=>form)},null,2)+'\n');
console.log(JSON.stringify({...summary,audit:resolve(output,'audit.json'),contactSheet:resolve(output,'contact-sheet.svg')},null,2));
assert.equal(summary.supported.missing,0,'Position or strokes are missing for an active bank item');
assert.equal(summary.supported.nameConflicts,0,'An active name differs from the reviewed display name');
assert.equal(summary.supported.dictionaryChecked,supported.length,'Check any new forms or characters against the dictionary');
assert.equal(summary.supported.dictionaryDifferences,0,'An active component differs from the dictionary classification');

for (const [file,content] of runtimeFiles) write(file,content);
