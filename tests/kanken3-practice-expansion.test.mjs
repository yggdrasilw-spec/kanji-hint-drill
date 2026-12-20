import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {grade3Scope} from '../kanken3/format.mjs';
import * as localBank from '../kanken3/questions.mjs';
import {secondGrade3Paper} from '../kanken3/paper2.mjs';
import {grade3PracticeExpansion as addedItems} from '../kanken3/practice-expansion.mjs';
import {normalizeReading} from '../reading.mjs';

const read = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const elementary = read('data/curriculum.json').glyphs;
const corePaths = read('kanken3/data/kanjivg-paths.json');
const newPaths = read('kanken3/data/kanjivg-practice-expansion-paths.json');
const labels = new Set(read('assets/labels.json'));
const {added,characters} = grade3Scope(Object.keys(elementary),read('kanken/data/upper-allocation.json')['4'],
  read('kanken3/data/allocation.json'));
const newKanji = new Set(added);

const referencePath = process.env.GRADE3_PRACTICE_REFERENCE_DIR;
const reference = referencePath ? pathToFileURL(resolve(referencePath)+sep) : null;
const baseline = reference ? await import(new URL('questions.mjs',reference)) : localBank;
const paper2 = reference && existsSync(new URL('paper2.mjs',reference)) ?
  (await import(new URL('paper2.mjs',reference))).secondGrade3Paper : secondGrade3Paper;
const exams = [baseline.firstGrade3Paper,paper2].flatMap(paper=>paper.questions.flatMap(q=>
  q.items?.map(item=>({...item,sectionId:q.sectionId,id:q.id})) || [q]));
const oldItems = baseline.grade3Practice;

const han = text => text?.match(/\p{Unified_Ideograph}/gu) || [];
const plain = value => normalizeReading(value ?? '').replace(/[\p{P}\p{S}\p{Z}\s]/gu,'');
const forms = ['reading','sentence-writing'];
const isReading = q => q.sectionId==='reading';
const target = q => isReading(q) ? q.target : q.answer;
const solvedContext = q => q.sectionId==='correction' ? plain(q.word.replace(q.answer[0],q.answer[1])) :
  plain([q.before,target(q),q.kanaTail,q.after].join(''));
const kanaPattern = /^[ぁ-ゖー]+$/u;
const stripVoicing = text => text.normalize('NFD').replace(/[\u3099\u309a]/gu,'');

function joyoIndex(path) {
  const raw = readFileSync(path);
  let html = raw.toString('utf8');
  if (html.includes('\uFFFD')) html = new TextDecoder('shift_jis').decode(raw);
  const rows = [...html.matchAll(/<tr><td><font size="7">(.)<\/font>[^<]*(?:<font[^>]*>[^<]*<\/font>)?<\/td>\s*<td>(.*?)<\/td>/gsu)];
  assert.ok(rows.length>=2100,'常用漢字表の音訓索引が読み込めません。');
  return new Map(rows.map(([,char,cell])=>[char,cell.split(/<br\s*\/?>/u).map(label=>label.trim()).filter(Boolean)]));
}

const joyo = process.env.GRADE3_JOYO_HTML ? joyoIndex(process.env.GRADE3_JOYO_HTML) : null;
function matchesSurface(label,surface) {
  const actual = normalizeReading(surface);
  const norm = normalizeReading(label);
  if (/^[ァ-ヶ]/u.test(label)) {
    const contracted = /[きくちつ]$/u.test(norm) ? norm.slice(0,-1)+'っ' : norm;
    return stripVoicing(norm)===stripVoicing(actual) || contracted===actual;
  }
  return stripVoicing(norm).startsWith(stripVoicing(actual));
}

function near(a,b) {
  if (a===b) return true;
  const limit = Math.floor(.2*Math.max(a.length,b.length));
  if (Math.min(a.length,b.length)<12 || Math.abs(a.length-b.length)>limit) return false;
  let previous = Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++) {
    const row = [i];
    for (let j=1;j<=b.length;j++) {
      row[j]=Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+Number(a[i-1]!==b[j-1]));
    }
    if (Math.min(...row)>limit) return false;
    previous=row;
  }
  return previous[b.length]<=limit;
}

function vocabulary(q) {
  if (q.lessonWord || q.idiomWord) return [q.lessonWord || q.idiomWord];
  if (q.words) return q.words.map(word=>word.replace('□',q.answer));
  if (q.sectionId==='relations') return [q.word,q.before.split(' ― ')[1]+q.answer+q.after];
  if (q.sectionId==='homophone') return [
    (q.before.match(/\p{Unified_Ideograph}+$/u)?.[0] || '')+q.answer+(q.after.match(/^\p{Unified_Ideograph}+/u)?.[0] || ''),
  ];
  if (q.sectionId==='okurigana') return [q.answer+q.kanaTail];
  if (isReading(q)) return [q.target];
  return [q.word];
}

function coverage(items) {
  const index = new Map([...characters].map(char=>[char,{reading:[],'sentence-writing':[],idioms:[]}]));
  for (const q of items) {
    if (q.sectionId==='four-kanji') {
      for (const char of new Set(han(q.answer))) index.get(char)?.idioms.push(q.id);
      continue;
    }
    if (!forms.includes(q.sectionId)) continue;
    for (const char of new Set(han(target(q)))) {
      const focus = q.targetChar===char;
      const options = focus && !q.officialReading && joyo ?
        (joyo.get(char) || []).filter(label=>matchesSurface(label,q.focusReading)) : [];
      const context = {
        id:q.id,set:q.set,focus,word:q.lessonWord,
        sentence:q.before+'【'+target(q)+'】'+q.after,
        surface:focus ? q.focusReading : null,
        officialReading:focus ? q.officialReading || (options.length===1 ? options[0] : null) : null,
      };
      index.get(char)?.[q.sectionId].push(context);
    }
  }
  return index;
}

const before = coverage(oldItems);
const after = coverage([...oldItems,...addedItems]);
const unasked = row => forms.every(form=>!row[form].length);
const reportFormats = row => Object.fromEntries(forms.map(form=>[form,{
  questionCount:row[form].length,
  focusCount:row[form].filter(item=>item.focus).length,
  contextCount:new Set(row[form].map(item=>item.sentence)).size,
  officialReadings:[...new Set(row[form].map(item=>item.officialReading).filter(Boolean))],
  surfaceReadings:[...new Set(row[form].map(item=>item.surface).filter(Boolean))],
  unresolvedFocusIds:row[form].filter(item=>item.focus && !item.officialReading).map(item=>item.id),
  questions:row[form],
}]));
const changed = new Set(addedItems.map(q=>q.targetChar));

test('両形式の解答に未出題だった3級新出64字を優先し、各字に読みと書き取りを登録', () => {
  assert.deepEqual(localBank.grade3Practice,oldItems);
  assert.deepEqual(localBank.firstGrade3Paper,baseline.firstGrade3Paper);
  assert.deepEqual(secondGrade3Paper,paper2);
  assert.equal(addedItems.length,166);
  assert.equal(addedItems.filter(isReading).length,86);
  assert.equal(changed.size,64);
  assert.equal(new Set([...oldItems,...addedItems].map(q=>q.id)).size,oldItems.length+addedItems.length);
  for (const [char,items] of Map.groupBy(addedItems,q=>q.targetChar)) {
    assert.ok(newKanji.has(char) && unasked(before.get(char)),char+' は既出');
    assert.ok(forms.every(form=>items.some(q=>q.sectionId===form)),char);
    assert.ok(items.length===2 || items.length===3,char);
    if (items.length===3) assert.ok(new Set(items.map(q=>q.officialReading)).size>=2,char+' 追加音訓');
    assert.ok(items.every(q=>q.practiceOnly && /^k3-p2-[a-f0-9]+-[rw]2?$/u.test(q.id)));
  }
});

test('配当範囲・音訓と入力用かな・筆順・答えの露出を確認', () => {
  for (const q of addedItems) {
    assert.ok(target(q).includes(q.targetChar),q.id);
    assert.ok(q.lessonReading.includes(q.focusReading),q.id);
    assert.ok(kanaPattern.test(q.lessonReading) && kanaPattern.test(q.focusReading),q.id);
    assert.ok(q.officialReading && matchesSurface(q.officialReading,q.focusReading),q.id);
    if (joyo) assert.ok(joyo.get(q.targetChar)?.includes(q.officialReading),q.id+' 常用外');
    const text = [q.before,q.after,q.target,q.answer,q.lessonWord].join('');
    assert.deepEqual([...new Set(han(text))].filter(char=>!characters.has(char)),[],q.id+' 配当外');
    if (isReading(q)) {
      assert.ok(!plain(q.before+q.after).includes(q.answer),q.id+' 読みの露出');
    } else {
      assert.equal(q.boxes,[...q.answer].length,q.id);
      assert.equal(normalizeReading(q.target),q.reading,q.id);
      assert.ok(!plain(q.before+q.after).includes(q.answer),q.id+' 答えの露出');
      if (han(q.answer).length>=2) {
        const visibleElsewhere = addedItems.filter(other=>other.id!==q.id && other.set===q.set &&
          [other.before,other.after,other.target].some(text=>text?.includes(q.answer)));
        assert.deepEqual(visibleElsewhere.map(other=>other.id),[],q.id+' 同じセットに答えが露出');
      }
      for (const char of q.answer) {
        assert.ok(labels.has(char) && (elementary[char]?.paths || corePaths[char] || newPaths[char])?.length,
          q.id+' 手書き '+char);
      }
    }
  }
});

test('原案・模試・増補内の出題語、正規化した文と近似文を照合', () => {
  const terms = new Map();
  const stems = [];
  const add = q => {
    for (const word of vocabulary(q)) {
      if (han(word).length>=2) terms.set(han(word).join(''),q.id);
    }
    const text = solvedContext(q);
    if (text) stems.push([q.id,text]);
  };
  [...oldItems,...exams].forEach(add);
  const issues = [];
  for (const q of addedItems) {
    const key = han(q.lessonWord).join('');
    if (key.length>=2 && terms.has(key)) issues.push([q.id,terms.get(key),q.lessonWord]);
    const stem = solvedContext(q), masked = plain(q.before)+'□'+plain(q.after);
    for (const [id,text] of stems) {
      if (near(stem,text)) issues.push([q.id,id,stem]);
    }
    for (const p of [...oldItems,...exams,...addedItems]) {
      if (p.id!==q.id && (p.before || p.after) && masked===plain(p.before)+'□'+plain(p.after)) {
        issues.push([q.id,p.id,'同じ文脈']);
      }
    }
    add(q);
  }
  assert.deepEqual(issues,[]);
});

test('書き取りの同音候補を配当内の語彙から抽出し、文脈をレビューした候補と突き合わせる', () => {
  const dictionary = new Map();
  const register = (word,reading) => {
    if (!word || !reading || han(word).some(char=>!characters.has(char))) return;
    const key = normalizeReading(reading);
    if (!dictionary.has(key)) dictionary.set(key,new Set());
    dictionary.get(key).add(word);
  };
  for (const glyph of Object.values(elementary)) for (const word of glyph.words || []) register(word.word,word.reading);
  for (const [word,reading] of [['延ばす','のばす'],['換気','かんき']]) {
    register(word,reading);
  }
  for (const q of [...oldItems,...exams,...addedItems]) {
    if (q.lessonWord) register(q.lessonWord,q.lessonReading || q.explanation?.match(/（([^）]+)）$/u)?.[1]);
    else if (isReading(q)) register(q.target,q.answer);
  }
  const ambiguity = {};
  for (const q of addedItems.filter(q=>!isReading(q))) {
    const alternatives = [...(dictionary.get(q.lessonReading) || [])].filter(word=>word!==q.lessonWord).sort();
    if (alternatives.length) ambiguity[q.lessonWord] = alternatives;
  }
  // Each contrast uses the same reading, so the visible sentence must do the work.
  // A corpus change that adds candidates requires another content review.
  assert.deepEqual(ambiguity,Object.fromEntries(Object.entries(reviewedAlternatives)
    .map(([word,{candidates}])=>[word,candidates])));
});

const reviewedAlternatives = {
  '一隻':{candidates:['一石'],basis:'入港した漁船を数える助数詞。'},
  '喚起':{candidates:['寒気','換気','歓喜'],basis:'事故への注意を促す。'},
  '委嘱':{candidates:['異色','移植'],basis:'専門委員の職を依頼する。'},
  '宴会':{candidates:['沿海'],basis:'旅館で団体客が集まる催し。'},
  '弧状':{candidates:['古城','湖上'],basis:'弓のように曲がる形状。'},
  '後悔':{candidates:['公海','航海'],basis:'資料を失った判断を悔やむ。'},
  '怪談':{candidates:['会談','階段'],basis:'幽霊が現れ、聞き手が怖がる話。'},
  '意匠':{candidates:['衣装'],basis:'器の形と模様に取り入れるデザイン。'},
  '憩う':{candidates:['以降','移行','遺構'],basis:'木陰でしばらく休む。「う」は提示済み。'},
  '拘禁':{candidates:['公金'],basis:'法律の用語で、自由を奪い閉じ込める。'},
  '伸ばす':{candidates:['延ばす'],basis:'上方へ手を届かせるために腕をまっすぐにする動作。'},
  '摂取':{candidates:['接取','接種'],basis:'水を飲んで水分を体内に取り入れる。'},
  '炊く':{candidates:['宅'],basis:'なべで米に火を通す。「く」は提示済み。'},
  '粋':{candidates:['往き','息','意気','活き','生き'],basis:'あか抜けた着こなしを表す形容動詞。'},
  '酵素':{candidates:['控訴'],basis:'でんぷんの分解を助ける物質。'},
  '金塊':{candidates:['近海'],basis:'延べ棒の材質を純度で確かめる。'},
};

if (process.env.GRADE3_PRACTICE_REPORT) {
  const statistics = index => {
    const rows = added.map(char=>index.get(char));
    const focused = form => rows.filter(row=>row[form].some(item=>item.focus)).length;
    const distribution = values => ({zero:values.filter(n=>n===0).length,
      one:values.filter(n=>n===1).length,twoOrMore:values.filter(n=>n>=2).length});
    const focusItems = (row,forms) => forms.flatMap(form=>row[form].filter(item=>item.focus));
    const counts = (selectedForms,field) => rows.map(row=>new Set(focusItems(row,selectedForms)
      .map(item=>item[field]).filter(Boolean)).size);
    return {
      readingTested:rows.filter(row=>row.reading.length).length,
      writingTested:rows.filter(row=>row['sentence-writing'].length).length,
      bothTested:rows.filter(row=>forms.every(form=>row[form].length)).length,
      neitherTested:rows.filter(unasked).length,
      focusedReading:focused('reading'),focusedWriting:focused('sentence-writing'),
      focusContextsByForm:Object.fromEntries(forms.map(form=>[form,distribution(counts([form],'sentence'))])),
      distinctOfficialReadingsByForm:Object.fromEntries(forms.map(form=>[form,distribution(counts([form],'officialReading'))])),
      distinctOfficialReadingsCombined:distribution(counts(forms,'officialReading')),
      bothMultipleFocusContexts:rows.filter(row=>forms.every(form=>
        new Set(row[form].filter(item=>item.focus).map(item=>item.sentence)).size>=2)).length,
    };
  };
  const rows = [...characters].map(char=>({
    char,newInGrade3:newKanji.has(char),addedAsFocus:changed.has(char),
    before:reportFormats(before.get(char)),after:reportFormats(after.get(char)),
    idiomAnswerIds:after.get(char).idioms,
  }));
  writeFileSync(process.env.GRADE3_PRACTICE_REPORT,JSON.stringify({
    baseline:referencePath || 'localBank',
    joyoLabelsChecked:Boolean(joyo),summary:{before:statistics(before),after:statistics(after)},
    expansion:{questions:addedItems.length,characters:changed.size,
      reading:addedItems.filter(isReading).length,writing:addedItems.filter(q=>!isReading(q)).length,
      multiReadingCharacters:[...Map.groupBy(addedItems,q=>q.targetChar).values()]
        .filter(items=>new Set(items.map(q=>q.officialReading)).size>=2).length},
    reviewedAlternatives,characters:rows,
  },null,2)+'\n');
}
