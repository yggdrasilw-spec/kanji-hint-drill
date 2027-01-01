import {grade3PracticeBatches} from '../kanken3/questions.mjs';
import {thirdGrade3Paper} from '../kanken3/paper3.mjs';
import {exposureIndex,questionFingerprints} from '../kanken/shared/kanken-unseen.mjs';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {inventory} from '../kanken3/practice-coverage-inventory.mjs';
import {grade3PracticeCoverage as coverage,grade3ReviewReading} from '../kanken3/practice-coverage.mjs';
import {grade3DirectReading} from '../kanken3/practice-direct-reading.mjs';
import {reviewQuestionFingerprints} from '../kanken/shared/kanji-review.mjs';
import {grade3SingleWriting,grade3SingleReading} from '../kanken3/practice-single-writing.mjs';
import {normalizeReading} from '../reading.mjs';

const root = new URL('../',import.meta.url);
const local = new URL('kanken3/',root);
const canonicalPath = process.env.GRADE3_PRACTICE_REFERENCE_DIR;
const canonical = canonicalPath ? pathToFileURL(resolve(canonicalPath)+sep) : local;
const {grade3Practice,firstGrade3Paper} = await import(new URL('questions.mjs',canonical));
const {grade3PracticeExpansion} = await import(new URL('practice-expansion.mjs',canonical));
const {secondGrade3Paper} = await import(new URL('paper2.mjs',existsSync(new URL('paper2.mjs',canonical)) ? canonical : local));
const read = path => JSON.parse(readFileSync(new URL(path,root)));
const baseline = [...grade3Practice,...grade3PracticeExpansion];
const added = read('kanken3/data/allocation.json');
const prior = read('kanken/data/upper-allocation.json')['4'];
const curriculum = read('data/curriculum.json').glyphs;
const scope = new Set([...Object.keys(curriculum),...prior,...added]);
const refs = Object.assign({},...['kanjivg-paths','kanjivg-practice-expansion-paths','kanjivg-practice-coverage-paths']
  .map(name=>read('kanken3/data/'+name+'.json')));
const labels = new Set(read('assets/labels.json'));
const flat = paper => paper.questions.flatMap(q=>q.items?.map(item=>({...item,id:q.id,sectionId:q.sectionId})) || [q]);
const existing = [...baseline,...flat(firstGrade3Paper),...flat(secondGrade3Paper)];
const kanji = text => text.match(/\p{Unified_Ideograph}/gu) || [];
const reading = q => q.sectionId==='reading';
const stem = q => reading(q) ? q.target : q.answer;
const clean = text => normalizeReading(text).replace(/[\p{P}\p{Z}\p{S}\s]/gu,'');
const sentence = q => clean([q.before,stem(q),q.kanaTail,q.after].join(''));
const mask = q => clean(q.before || '')+'□'+clean(q.after || '');

function near(a,b) {
  if (a===b) return true;
  const limit = Math.floor(.16*Math.max(a.length,b.length));
  if (Math.min(a.length,b.length)<12 || Math.abs(a.length-b.length)>limit) return false;
  let previous = Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++) {
    const row = [i];
    for (let j=1;j<=b.length;j++) {
      row[j] = Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+Number(a[i-1]!==b[j-1]));
    }
    if (Math.min(...row)>limit) return false;
    previous = row;
  }
  return previous[b.length]<=limit;
}

const optionalIndex = process.env.GRADE3_JOYO_HTML;
function readJoyo(path) {
  const raw = readFileSync(path);
  let html = raw.toString('utf8');
  if (html.includes('\uFFFD')) html = new TextDecoder('shift_jis').decode(raw);
  const entries = [...html.matchAll(/<tr><td><font size="7">(.)<\/font>[^<]*(?:<font[^>]*>[^<]*<\/font>)?<\/td>\s*<td>(.*?)<\/td>/gsu)];
  assert.ok(entries.length>=2100);
  return new Map(entries.map(([,char,field])=>[char,field.split(/<br\s*\/?>/u).map(token=>token.trim())]));
}

test('既存の解答を数え、全284字への不足各形式を埋める', () => {
  const before = inventory(added,baseline);
  assert.equal(before.filter(x=>!x.reading.length).length,179);
  assert.equal(before.filter(x=>!x.writing.length).length,181);
  assert.equal(coverage.filter(reading).length,179);
  assert.equal(coverage.filter(q=>!reading(q)).length,181);
  // The later idiom expansion added twelve drills without changing the 284-character coverage.
  assert.equal(baseline.length+coverage.length,694+12);
  const missingAfter = inventory(added,[...baseline,...coverage]).filter(row=>row.missing.length);
  assert.deepEqual(missingAfter.map(({char,missing})=>({char,missing})),[]);
  const expected = new Map(before.map(row=>[row.char,row.missing]));
  const ids = new Set(baseline.map(q=>q.id));
  for (const q of coverage) {
    assert.match(q.id,/^k3-p3-[a-f0-9]+-[rw]$/u);
    assert.ok(!ids.has(q.id),q.id);
    ids.add(q.id);
    assert.ok(expected.get(q.targetChar)?.includes(reading(q)?'reading':'writing'),q.id);
  }
  for (const [begin,size] of [[10,62],[14,62],[18,61]]) {
    assert.equal(new Set(coverage.filter(q=>q.set>=begin && q.set<begin+4).map(q=>q.targetChar)).size,size);
  }
});

test('配当と読み、手書き用筆順、問題文での解答露出を検査', () => {
  const joyo = optionalIndex ? readJoyo(optionalIndex) : null;
  for (const q of coverage) {
    assert.ok(stem(q).includes(q.targetChar),q.id);
    assert.ok(/^[ぁ-ゖー]+$/u.test(q.lessonReading),q.id);
    if (q.officialReading==='熟字訓') {
      assert.ok(reading(q) && q.focusKind==='語' && q.lessonWord==='足袋' && q.lessonReading==='たび',q.id);
    } else {
      assert.ok(q.focusReading && q.lessonReading.includes(q.focusReading),q.id);
      if (joyo) assert.ok(joyo.get(q.targetChar)?.includes(q.officialReading),q.id+' 常用表');
    }
    const foreign = kanji(q.before+q.lessonWord+q.after).filter(char=>!scope.has(char));
    assert.deepEqual(foreign,[],q.id+' 配当外');
    if (!reading(q)) {
      assert.equal(q.boxes,[...q.answer].length,q.id);
      assert.ok(!clean(q.before+q.after).includes(q.answer),q.id+' 答えの露出');
      assert.equal(normalizeReading(q.target),q.reading,q.id);
      for (const char of q.answer) {
        assert.ok((curriculum[char]?.paths || refs[char])?.length && labels.has(char),q.id+' 手書き '+char);
      }
      if (q.answer.length>=2) {
        const leak = coverage.find(other=>other.id!==q.id && other.set===q.set &&
          !reading(other) && (other.before+other.after).includes(q.answer));
        assert.ok(!leak,q.id+' 同セットの別の設問に答えが露出 '+leak?.id);
      }
    }
  }
});

test('旧練習・模試・増補内で、空欄だけを差し替えた同文と近似文がない', () => {
  const stems = existing.filter(q=>q.before || q.after).map(q=>({id:q.id,text:sentence(q),mask:mask(q)}));
  const collisions = [];
  for (const q of coverage) {
    const display = mask(q), key = sentence(q);
    for (const old of stems) if (old.mask===display || near(key,old.text)) collisions.push([q.id,old.id,q.lessonWord]);
    stems.push({id:q.id,text:key,mask:display});
  }
  assert.deepEqual(collisions,[]);
});

test('同音の書き取り候補を語彙で抽出し、近い別解を個別に見直す', () => {
  const byReading = new Map();
  const add = (word,kana) => {
    if (!word || !kana || kanji(word).some(char=>!scope.has(char))) return;
    if (!byReading.has(kana)) byReading.set(kana,new Set());
    byReading.get(kana).add(word);
  };
  for (const glyph of Object.values(curriculum)) for (const word of glyph.words || []) add(word.word,word.reading);
  for (const q of [...existing,...coverage]) add(q.lessonWord || (reading(q) ? q.target : null),
    q.lessonReading || q.explanation?.match(/（([^）]+)）$/u)?.[1] || (reading(q) ? q.answer : null));
  const alternatives = Object.fromEntries(coverage.filter(q=>!reading(q))
    .map(q=>[q.id,{word:q.lessonWord,candidates:[...(byReading.get(q.lessonReading) || [])]
      .filter(word=>word!==q.lessonWord).sort()}]).filter(([,row])=>row.candidates.length));
  if (process.env.GRADE3_COVERAGE_HOMOPHONES) console.log(JSON.stringify(alternatives,null,2));
  assert.deepEqual(Object.fromEntries(Object.entries(alternatives).map(([id,row])=>[id,row.candidates])),reviewed);
});

const reviewed = {
  "k3-p3-5f90-w": [
    "除行"
  ],
  "k3-p3-7949-w": [
    "副詞"
  ],
  "k3-p3-65a4-w": [
    "金"
  ],
  "k3-p3-8aee-w": [
    "図る",
    "測る"
  ],
  "k3-p3-65e2-w": [
    "寄生",
    "帰省",
    "既製",
    "気勢",
    "規制"
  ],
  "k3-p3-9154-w": [
    "様",
    "用",
    "益",
    "陽"
  ],
  "k3-p3-4f8d-w": [
    "次女",
    "自助"
  ],
  "k3-p3-68cb-w": [
    "汽船"
  ],
  "k3-p3-7a42-w": [
    "歩"
  ],
  "k3-p3-9418-w": [
    "金"
  ],
  "k3-p3-6e7f-w": [
    "締める"
  ],
  "k3-p3-67b6-w": [
    "佳境"
  ],
  "k3-p3-5b22-w": [
    "上",
    "情",
    "状"
  ],
  "k3-p3-7532-w": [
    "候",
    "孝",
    "幸",
    "紅",
    "鋼"
  ],
  "k3-p3-6383-w": [
    "博"
  ],
  "k3-p3-7272-w": [
    "制",
    "性",
    "政",
    "正",
    "精",
    "背",
    "製"
  ],
  "k3-p3-5751-w": [
    "行動",
    "講堂"
  ],
  "k3-p3-623f-w": [
    "総"
  ],
  "k3-p3-6597-w": [
    "外"
  ],
  "k3-p3-85e9-w": [
    "判",
    "反",
    "版",
    "班",
    "阪"
  ],
  "k3-p3-5eca-w": [
    "老化"
  ],
  "k3-p3-99d0-w": [
    "注射"
  ],
  "k3-p3-902e-w": [
    "対",
    "帯"
  ],
  "k3-p3-5f6b-w": [
    "投る",
    "放る"
  ],
  "k3-p3-9686-w": [
    "交流",
    "拘留"
  ],
  "k3-p3-6edd-w": [
    "多岐",
    "長"
  ],
  "k3-p3-731f-w": [
    "両氏",
    "漁師"
  ],
  "k3-p3-53c8-w": [
    "復"
  ],
  "k3-p3-5e1d-w": [
    "公定",
    "工程",
    "校庭",
    "校訂",
    "行程",
    "高低"
  ]
};


test('3級は本番と重ならない30問の読みを2セットと、同じ字の別問題を用意する',()=>{
  const known=exposureIndex([firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(paper=>
    paper.questions.map(q=>[q.id,questionFingerprints(q)])));
  for (const sets of grade3PracticeBatches.reading) {
    const questions=[...baseline,...coverage].filter(q=>reading(q)&&sets.includes(q.set));
    assert.equal(questions.length,30);
    for (const q of questions) {
      const signatures=questionFingerprints(q);
      assert.equal(known.has(q.id,signatures),false,q.id);
      known.add(q.id,signatures);
    }
  }
  for (const q of grade3ReviewReading) {
    assert.equal(q.practiceOnly,true);
    assert.equal(q.requireHiragana,true);
    assert.equal(q.target.length,1);
    assert.deepEqual(kanji(q.before+q.target+q.after).filter(char=>!scope.has(char)),[],q.id);
    assert.ok(!known.has(q.id,questionFingerprints(q)),q.id);
    assert.ok(firstGrade3Paper.questions.some(p=>reading(p)&&p.target===q.target),q.id);
  }
});

test('3級の新出字を一字だけ書く練習は模試と重ならず、手書き採点の対象になる',()=>{
  const ids=new Set();
  const mockRows=[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(flat);
  const seen=exposureIndex(mockRows.map(q=>[q.id,questionFingerprints(q)]));
  const exactMockSentences=new Set(mockRows.map(sentence));
  const oldSets=new Set([...baseline,...coverage].filter(q=>q.sectionId==='sentence-writing').map(q=>q.set));
  for(const q of grade3SingleWriting){
    assert(q.practiceOnly && q.type==='handwriting' && q.boxes===1 && !oldSets.has(q.set),q.id);
    assert(!ids.has(q.id) && added.includes(q.answer),q.id);
    ids.add(q.id);
    assert(/^[ぁ-ゖー]+$/u.test(q.reading),q.id);
    assert(kanji(q.before+q.answer+q.after).every(char=>scope.has(char)),q.id);
    assert((curriculum[q.answer]?.paths || refs[q.answer])?.length && labels.has(q.answer),q.id);
    const signatures=questionFingerprints(q);
    assert(!seen.has(q.id,signatures) && !exactMockSentences.has(sentence(q)),q.id);
    seen.add(q.id,signatures);
  }
});

test('3級の全新出字に一字書きがあり、補完した字は一字読みも練習できる',()=>{
  const tested=new Set(grade3SingleWriting.map(q=>q.answer));
  assert.equal(tested.size,grade3SingleWriting.length);
  const upperFormats=['practice-formats','practice-extra','practice-exam-depth','practice-idiom-radical','practice-word-relations'];
  return Promise.all(upperFormats.map(name=>import(new URL(name+'.mjs',local)))).then(modules=>{
    const other=modules.flatMap(m=>Object.values(m).filter(Array.isArray)).flat();
    const old=[...baseline,...coverage,...other];
    for(const q of old)for(const part of q.items||q.pair||[q]){
      if(part.type==='handwriting' && part.boxes===1 && !part.kanaTail && !part.givenKanji && !part.cue && added.includes(part.answer) &&
        !['relations','antonym','four-kanji','proverbs','common'].includes(q.sectionId)) tested.add(part.answer);
    }
    assert.deepEqual([...tested].sort(),[...added].sort());
    const papers=[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions);
    const seen=exposureIndex(papers.map(q=>[q.id,questionFingerprints(q)]));
    const strictWrites=[...grade3SingleWriting].filter(q=>q.id.includes('new-direct'));
    const newReadIds=new Set(grade3SingleReading.map(q=>q.id));
    assert.equal(newReadIds.size,grade3SingleReading.length);
    for(const q of grade3SingleReading){
      assert(added.includes(q.target) && scope.has(q.target) && q.requireHiragana && q.practiceOnly,q.id);
      assert(kanji(q.before+q.after).every(char=>scope.has(char)),q.id);
      assert(!seen.has(q.id,questionFingerprints(q)),q.id);
      assert(strictWrites.some(w=>w.answer===q.target && w.reading===q.answer && sentence(w)!==sentence(q)),q.id);
    }
  });
});

test('3級の新出字は全て、既存の書き取りと模試とは別の文で一字読みを練習できる',async()=>{
  const modules=await Promise.all(['practice-formats','practice-extra','practice-exam-depth',
    'practice-idiom-radical','practice-word-relations'].map(name=>import(new URL(name+'.mjs',local))));
  const other=modules.flatMap(m=>Object.values(m).filter(Array.isArray)).flat();
  const practice=[...baseline,...coverage,...other,...grade3ReviewReading,...grade3SingleWriting,...grade3SingleReading];
  const tested=new Set(practice.flatMap(q=>(q.items||q.pair||[q]).filter(
    part=>['reading','reading-choice'].includes(part.type||q.type) && !q.retired && !q.examOnly && !q.examLegacy && !part.cue).map(part=>part.target)));
  const previousSets=new Set(practice.filter(q=>q.sectionId==='reading').map(q=>q.set));
  const papers=[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(paper=>paper.questions);
  const all=[...practice,...papers];
  const ids=new Set(all.map(q=>q.id));
  const seen=exposureIndex(all.map(q=>[q.id,reviewQuestionFingerprints(q)]));
  const contexts=new Map();
  for(const q of all)for(const part of q.items||q.pair||[q]){
    const target=part.type==='handwriting'||part.type==='correction' ? part.answer : part.target;
    if(!target || part.before==null) continue;
    const text=clean(part.before+target+(part.kanaTail||'')+(part.after||''));
    for (const char of new Set(kanji(target))) {
      if(!contexts.has(char)) contexts.set(char,[]);
      contexts.get(char).push(text);
    }
  }
  assert.deepEqual(grade3DirectReading.map(q=>q.target).sort(),[...added].filter(char=>!tested.has(char)).sort());
  for(const q of grade3DirectReading){
    assert(q.type==='reading-choice' && q.practiceOnly && q.requireHiragana,q.id);
    assert(/^[ぁ-ゖー]+$/u.test(q.answer) && kanji(q.before+q.target+q.after).every(char=>scope.has(char)),q.id);
    assert(!ids.has(q.id) && !previousSets.has(q.set),q.id);
    assert(!seen.has(q.id,reviewQuestionFingerprints(q)),q.id);
    const text=sentence(q);
    assert(!(contexts.get(q.target)||[]).some(old=>near(old,text)),q.id);
    ids.add(q.id);
    seen.add(q.id,reviewQuestionFingerprints(q));
    tested.add(q.target);
  }
  assert([...added].every(char=>tested.has(char)));
});
