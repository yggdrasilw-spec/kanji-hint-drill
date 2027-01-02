import {essayRelationsPractice} from '../kanken1/essay-relations-practice.mjs';
import {formatChoicePractice} from '../kanken1/format-choice-practice.mjs';
import {formatDepthPractice} from '../kanken1/format-depth-practice.mjs';
import {specialistRound40Practice} from '../kanken1/specialist-round40-practice.mjs';
import {specialistRound39Practice} from '../kanken1/specialist-round39-practice.mjs';
import {specialistRound38Practice} from '../kanken1/specialist-round38-practice.mjs';
import {specialistRound37Practice} from '../kanken1/specialist-round37-practice.mjs';
import {specialistRound36Practice} from '../kanken1/specialist-round36-practice.mjs';
import {specialistRound35Practice} from '../kanken1/specialist-round35-practice.mjs';
import {specialistRound34Practice} from '../kanken1/specialist-round34-practice.mjs';
import {specialistRound33Practice} from '../kanken1/specialist-round33-practice.mjs';
import {specialistRound32Practice} from '../kanken1/specialist-round32-practice.mjs';
import {specialistRound31Practice} from '../kanken1/specialist-round31-practice.mjs';
import {specialistRound30Practice} from '../kanken1/specialist-round30-practice.mjs';
import {specialistRound29Practice} from '../kanken1/specialist-round29-practice.mjs';
import {specialistRound28Practice} from '../kanken1/specialist-round28-practice.mjs';
import {specialistRound27Practice} from '../kanken1/specialist-round27-practice.mjs';
import {specialistRound26Practice} from '../kanken1/specialist-round26-practice.mjs';
import {specialistRound25Practice} from '../kanken1/specialist-round25-practice.mjs';
import {specialistRound24Practice} from '../kanken1/specialist-round24-practice.mjs';
import {specialistRound23Practice} from '../kanken1/specialist-round23-practice.mjs';
import {specialistRound22Practice} from '../kanken1/specialist-round22-practice.mjs';
import {specialistRound21Practice} from '../kanken1/specialist-round21-practice.mjs';
import {specialistRound20Practice} from '../kanken1/specialist-round20-practice.mjs';
import {specialistRound19Practice} from '../kanken1/specialist-round19-practice.mjs';
import {specialistRound18Practice} from '../kanken1/specialist-round18-practice.mjs';
import {specialistRound17Practice} from '../kanken1/specialist-round17-practice.mjs';
import {specialistRound16Practice} from '../kanken1/specialist-round16-practice.mjs';
import {specialistRound15Practice} from '../kanken1/specialist-round15-practice.mjs';
import {specialistRound14Practice} from '../kanken1/specialist-round14-practice.mjs';
import {specialistRound13Practice} from '../kanken1/specialist-round13-practice.mjs';
import {specialistRound12Practice} from '../kanken1/specialist-round12-practice.mjs';
import {specialistRound11Practice} from '../kanken1/specialist-round11-practice.mjs';
import {specialistRound10Practice} from '../kanken1/specialist-round10-practice.mjs';
import {specialistRound9Practice} from '../kanken1/specialist-round9-practice.mjs';
import {specialistRound8Practice} from '../kanken1/specialist-round8-practice.mjs';
import {specialistRound7Practice} from '../kanken1/specialist-round7-practice.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sections} from '../kanken1/build.mjs';
import {questions as practice} from '../kanken1/practice-bank.mjs';
import {questions as mock} from '../kanken1/mock-bank.mjs';
import {questions as third} from '../kanken1/full3-bank.mjs';
import {specialistPractice} from '../kanken1/specialist-practice.mjs';
import {authored} from '../kanken1/specialist-source.mjs';
import {round2Authored} from '../kanken1/specialist-round2-source.mjs';
import {round2Evidence} from '../kanken1/specialist-round2-evidence.mjs';
import {specialistRound2Practice} from '../kanken1/specialist-round2-practice.mjs';
import {scopeEvidence,dictionaryEvidence,holdWords} from '../kanken1/specialist-evidence.mjs';
import {pairedCharacters} from '../kanken1/paired-characters.mjs';
import {round3Authored} from '../kanken1/specialist-round3-source.mjs';
import {round4Authored} from '../kanken1/specialist-round4-source.mjs';
import {round5Authored} from '../kanken1/specialist-round5-source.mjs';
import {round6Authored} from '../kanken1/specialist-round6-source.mjs';
import {round6Evidence} from '../kanken1/specialist-round6-evidence.mjs';
import {specialistRound6Practice} from '../kanken1/specialist-round6-practice.mjs';
import {round5Evidence} from '../kanken1/specialist-round5-evidence.mjs';
import {specialistRound5Practice} from '../kanken1/specialist-round5-practice.mjs';
import {round4Evidence} from '../kanken1/specialist-round4-evidence.mjs';
import {specialistRound4Practice} from '../kanken1/specialist-round4-practice.mjs';
import {round3Evidence} from '../kanken1/specialist-round3-evidence.mjs';
import {specialistRound3Practice} from '../kanken1/specialist-round3-practice.mjs';
import {questions as second} from '../kanken1/full2-bank.mjs';
import {questions as full} from '../kanken1/full-bank.mjs';
import {formatPractice} from '../kanken1/format-practice.mjs';
import {counterpartPractice,counterpartTarget,nextFormatQuestion,reviewFormat,reviewPrompt} from '../kanken1/practice-review.mjs';
import {confirmWriting} from '../kanken-pre1/writing-policy.mjs';

const parts = question=>question.items || [question];
const questionContent = question=>parts(question).map(part=>part.before || part.target || part.after ?
  [part.before,part.target,part.after].join('') : part.word).join(' ');
const normalized = text=>text.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
// Set numbers are local to each format. Compare historical vocabulary launches
// against their original bank before later format-specific exercises.
const vocabularyBank = practice.slice(0,practice.indexOf(formatDepthPractice[0]));

test('1級試作は専用IDと独立した語・文脈を持つ',()=>{
  const all = [...practice,...mock];
  assert.equal(new Set(all.map(question=>question.id)).size,all.length);
  assert.equal(new Set(all.map(question=>question.passageId ? question.sectionId+'/'+question.passageId+'/'+question.before.length : normalized(questionContent(question)))).size,all.length);
  const key = q=>q.idiomWord || (q.type==='handwriting' ? q.answer : q.target);
  const practiceWords = new Set(practice.filter(q=>!q.practiceWord).flatMap(q=>parts(q).map(key)));
  for (const question of mock) assert(!practiceWords.has(key(question)),question.id);
  assert(practice.every(q=>q.gradeId==='1' && q.id.startsWith('k1-practice-')));
  assert(mock.every(q=>q.gradeId==='1' && q.id.startsWith('k1-mock1-')));
});

test('短縮模試の構成と独自配点を保持する',()=>{
  assert.deepEqual([...new Set(mock.map(q=>q.sectionId))].map(id=>mock.filter(q=>q.sectionId===id).length),[8,6,4,4,2]);
  const points = new Map(sections.map(s=>[s.id,s.pointsPerQuestion]));
  assert.equal(mock.reduce((sum,q)=>sum+points.get(q.sectionId),0),36);
  for (const question of [...practice,...mock]) {
    assert(points.has(question.sectionId));
    const fixed = mock.includes(question);
    if (fixed) assert.equal(question.set,1);
    assert(question.explanation);
    for (const part of parts(question)) {
      if (part.type==='reading-choice') {
        assert(part.requireHiragana);
        assert.match(part.answer,fixed ? /^[ぁ-ゖ]+$/u : /^[ぁ-ゖー]+$/u);
      } else {
        assert.equal(part.type,'handwriting');
        assert.equal([...part.answer].length,part.boxes);
        assert(!questionContent(part).includes(part.answer),question.id);
      }
    }
  }
});

test('試作の書字は自動正解にせず、各ページを試作と表示する',async ()=>{
  assert.equal(confirmWriting('矜',[]).status,'blank');
  assert.equal(confirmWriting('矜',[[{x:1,y:1},{x:2,y:2}]]).status,'unavailable');
  for (const file of ['index.html','mock/index.html']) {
    const html = await readFile(new URL('../kanken1/'+file,import.meta.url),'utf8');
    assert.match(html,/<title>漢検1級 試作/);
    assert.match(html,/<meta name="robots" content="noindex">/);
  }
});

test('新しい練習の採点欄数は公開例の各分野にそろい、短縮模試には入らない',()=>{
  assert.equal(sections.reduce((sum,s)=>sum+s.officialCount,0),130);
  assert.equal(sections.reduce((sum,s)=>sum+s.officialCount*s.pointsPerQuestion,0),200);
  const formats = ['word-choice','onkun','idiom-meaning','relations','article-write','article-read'];
  for (const id of formats) {
    const questions = formatPractice.filter(q=>q.sectionId===id);
    assert.equal(questions.reduce((sum,q)=>sum+parts(q).length,0),sections.find(s=>s.id===id).officialCount);
    assert(!mock.some(q=>q.sectionId===id));
    for (const q of questions) {
      const followup = nextFormatQuestion(q,formatPractice);
      assert(followup, q.id);
      assert.notEqual(followup.id,q.id);
      assert.equal(followup.sectionId,q.sectionId);
      assert.equal(followup.reviewKind,q.reviewKind);
      if (q.passageId) assert.notEqual(followup.passageId,q.passageId);
      if (q.kanaBank) {
        assert.equal(q.kanaBank.length,new Set(q.kanaBank).size);
        if (q.type==='handwriting') assert(q.kanaBank.every(reading=>/^[ぁ-ゖ]+$/u.test(reading)));
      }
    }
  }
  assert.equal(nextFormatQuestion(formatPractice[0],[formatPractice[0]]),undefined);
});

test('1級完全形式は公開例に対応する9区分・130欄・200点で独立している',()=>{
  assert.equal(new Set(sections.map(section=>section.sectionNo)).size,9);
  const previous = [...practice,...mock];
  const all = [...previous,...full];
  assert.equal(new Set(all.map(q=>q.id)).size,all.length);
  const term = q=>q.idiomWord || (q.type==='handwriting' ? q.answer : q.target);
  const priorTerms = new Set(previous.filter(q=>!q.practiceWord).flatMap(q=>parts(q).map(term)).filter(Boolean));
  const priorPrompts = new Set(previous.map(q=>normalized(questionContent(q))));
  for (const q of full) {
    assert.equal(q.gradeId,'1');
    assert(q.explanation);
    assert(!priorPrompts.has(normalized(questionContent(q))),q.id);
    for (const part of parts(q)) {
      assert(!priorTerms.has(term(part)),q.id);
      if (part.type==='handwriting') {
        assert.equal([...part.answer].length,part.boxes);
        assert(!questionContent(part).includes(part.answer),q.id);
      } else {
        assert(part.requireHiragana);
        assert.match(part.answer,/^[ぁ-ゖ]+$/u);
      }
    }
    assert(nextFormatQuestion(q,practice),q.id);
  }
  assert.equal(full.flatMap(parts).length,130);
  for (const section of sections) {
    assert.equal(full.filter(q=>q.sectionId===section.id).flatMap(parts).length,section.officialCount,section.id);
  }
  const writing = full.filter(q=>q.reviewKind==='国字');
  assert.deepEqual(writing.map(q=>q.answer),['凩','裃']);
  assert(writing.every(q=>q.boxes===1 && nextFormatQuestion(q,practice).reviewKind==='国字'));
  const onkun = full.filter(q=>q.sectionId==='onkun');
  assert.equal(onkun.length,5);
  assert(onkun.every(q=>q.items[0].target.includes(q.items[1].target)));
  const distinctTexts = new Set(full.filter(q=>q.passageId).map(q=>q.passageId));
  assert.equal(distinctTexts.size,2);
  assert.deepEqual(full.find(q=>q.target==='朔日').acceptedReadings,['さくじつ']);
});

test('第2回は全130欄を独立して出題し、どの誤答も既存練習に接続する',()=>{
  const earlier = [...practice,...mock,...full];
  const identities = new Set(earlier.map(q=>q.id));
  const term = q=>q.idiomWord || (q.type==='handwriting' ? q.answer : q.target);
  const vocabulary = new Set(earlier.filter(q=>!q.practiceWord).flatMap(q=>parts(q).map(term)).filter(Boolean));
  const prompts = new Set(earlier.map(q=>normalized(questionContent(q))));
  for (const q of second) {
    assert(!identities.has(q.id),q.id);
    identities.add(q.id);
    assert(!prompts.has(normalized(questionContent(q))),q.id);
    assert(q.explanation);
    const next = nextFormatQuestion(q,practice);
    assert(next,q.id);
    assert.equal(next.sectionId,q.sectionId);
    assert.equal(next.reviewKind,q.reviewKind);
    if (q.passageId) assert.notEqual(q.passageId,next.passageId);
    for (const part of parts(q)) {
      assert(!vocabulary.has(term(part)),q.id);
      if (part.type==='handwriting') {
        assert.equal([...part.answer].length,part.boxes);
        assert(!questionContent(part).includes(part.answer),q.id);
      } else assert.match(part.answer,/^[ぁ-ゖ]+$/u);
    }
  }
  let points=0;
  for (const section of sections) {
    const count=second.filter(q=>q.sectionId===section.id).flatMap(parts).length;
    assert.equal(count,section.officialCount,section.id);
    points+=count*section.pointsPerQuestion;
  }
  assert.equal(points,200);
  assert.equal(second.flatMap(parts).length,130);
  assert.deepEqual(second.filter(q=>q.reviewKind==='国字').map(q=>q.answer),['雫','辷']);
  assert.deepEqual(second.find(q=>q.target==='暁闇').acceptedReadings,['あかつきやみ']);
  assert.deepEqual(second.find(q=>q.target==='掉尾').acceptedReadings,['ちょうび']);
});

test('第3回の130欄は短縮・第1回・第2回から独立し全欄に復習先がある',()=>{
  const earlier=[...practice,...mock,...full,...second];
  const term=q=>q.idiomWord || (q.type==='handwriting' ? q.answer : q.target);
  const previousWords=new Set(earlier.filter(q=>!q.practiceWord).flatMap(q=>parts(q).map(term)).filter(Boolean));
  const previousTexts=new Set(earlier.map(q=>normalized(questionContent(q))));
  const inputs=[...earlier,...third];
  assert.equal(new Set(inputs.map(q=>q.id)).size,inputs.length);
  assert.equal(third.flatMap(parts).length,130);
  for (const section of sections) {
    assert.equal(third.filter(q=>q.sectionId===section.id).flatMap(parts).length,section.officialCount);
  }
  assert.equal(sections.reduce((sum,section)=>sum+section.officialCount*section.pointsPerQuestion,0),200);
  for (const q of third) {
    assert(!previousTexts.has(normalized(questionContent(q))),q.id);
    assert(nextFormatQuestion(q,practice),q.id);
    for (const part of parts(q)) {
      assert(!previousWords.has(term(part)),q.id);
      if (part.type==='handwriting') assert(!questionContent(part).includes(part.answer),q.id);
      else assert.match(part.answer,/^[ぁ-ゖ]+$/u);
    }
  }
  assert.deepEqual(third.filter(q=>q.reviewKind==='国字').map(q=>q.answer),['畑','鰯']);
});

test('初期収録の一字対象と固定模試は読み書きを異なる独立例文で練習できる',()=>{
  const legacy=vocabularyBank.filter(q=>!q.practiceWord);
  const direct=new Set(['reading','sentence-writing','onkun','ateji','article-read','article-write']);
  const all=[...legacy,...mock,...full,...second,...third].filter(q=>direct.has(q.sectionId));
  const pairs=Map.groupBy(pairedCharacters,q=>q.practiceWord);
  assert.equal(pairs.size,122);
  for (const q of all) {
    const target=counterpartTarget(q);
    if (!target) continue;
    assert(pairs.has(target.character),q.id);
    assert(counterpartPractice(target,practice),q.id);
  }
  for (const pair of pairs.values()) {
    assert.equal(pair.length,2);
    assert.notEqual(normalized(questionContent(pair[0])),normalized(questionContent(pair[1])));
    assert.equal(counterpartPractice(counterpartTarget(pair[0]),practice),pair[1]);
    assert.equal(counterpartPractice(counterpartTarget(pair[1]),practice),pair[0]);
  }
});

test('1級固有語彙の各対は根拠を持ち、独立文脈から双方向に復習できる',()=>{
  const known = new Map(authored.map(row=>[row.id,row]));
  const pairs = Map.groupBy(specialistPractice,q=>q.lexicalPair);
  assert.equal(specialistPractice.length,124);
  assert.equal(pairs.size,62);
  const terms=new Set();
  for (const [id,[read,write,...extra]] of pairs) {
    const row=known.get(id);
    assert(row && !Object.hasOwn(holdWords,row.word),id);
    assert.equal(extra.length,0,id);
    assert.equal(read.target,write.answer,id);
    assert.equal(read.answer,write.reading,id);
    assert.equal(counterpartPractice(counterpartTarget(read),specialistPractice),write);
    assert.equal(counterpartPractice(counterpartTarget(write),specialistPractice),read);
    assert(!questionContent(write).includes(write.answer),id);
    assert.notEqual(read.before+read.after,write.before+write.after,id);
    const key=[row.word,row.kana,row.sense].join('/');
    assert(!terms.has(key),id);
    terms.add(key);
    assert.equal(dictionaryEvidence[id].jis.length,[...row.anchor].length,id);
    for (const char of row.anchor) {
      assert.equal(scopeEvidence[char].grade,'1級',id);
      assert.match(scopeEvidence[char].url,/^https:\/\/www\.kanjipedia\.jp\/kanji\//u);
    }
  }
  assert(specialistPractice.every(q=>q.set>=13));
  for (const word of Object.keys(holdWords)) assert(!specialistPractice.some(q=>q.practiceWord===word));
});

test('1級固有語彙の第2便は確認済みの語・読み・語義で双方向に復習できる',()=>{
  const pairs = Map.groupBy(specialistRound2Practice,q=>q.lexicalPair);
  const terms = new Set();
  assert.equal(pairs.size,104);
  assert.equal(new Set(round2Authored.map(row=>row.id)).size,Object.keys(round2Evidence).length);
  for (const row of round2Authored) {
    const evidence = round2Evidence[row.id];
    const pair = pairs.get('r2-'+row.id);
    if (evidence.hold) {
      assert.equal(pair,undefined,row.id);
      continue;
    }
    assert.match(evidence.entry,/^\d+$/u,row.id);
    assert(evidence.scope.some(([char,grade,url])=>
      row.word.includes(char) && grade==='1級' && url.startsWith('https://www.kanjipedia.jp/kanji/') &&
      evidence.jis.some(position=>position.startsWith(char+':1-'))),row.id);
    const key = [row.word,row.kana,row.sense].join('/');
    assert(!terms.has(key),key);
    terms.add(key);
    assert.equal(pair.length,2,row.id);
    const [read,write] = pair;
    assert(read.set>=20 && read.set===write.set,row.id);
    assert.equal(read.target,write.answer,row.id);
    assert.equal(read.answer,write.reading,row.id);
    assert.equal(counterpartPractice(counterpartTarget(read),practice),write,row.id);
    assert.equal(counterpartPractice(counterpartTarget(write),practice),read,row.id);
    assert(!questionContent(write).includes(write.answer),row.id);
    assert.notEqual(normalized(read.before+read.after),normalized(write.before+write.after),row.id);
  }
  const sameGlyph = specialistRound2Practice.filter(q=>q.sectionId==='reading' && q.target==='踵');
  assert.deepEqual(sameGlyph.map(q=>q.answer),['かかと','きびす']);
  const sameReading = specialistRound2Practice.filter(q=>q.sectionId==='reading' && q.target==='滔滔');
  assert.equal(new Set(sameReading.map(q=>q.specialistSense)).size,2);
});
test('1級固有語彙の第3便は根拠・語義・表記の区別を保ち別文脈で復習できる',()=>{
  const pairs=Map.groupBy(specialistRound3Practice,question=>question.lexicalPair);
  const revisionIds=new Set(round3Authored.map(row=>row.id));
  assert.equal(pairs.size,108);
  assert.equal(revisionIds.size,round3Authored.length);
  assert.equal(revisionIds.size,Object.keys(round3Evidence).length);
  const previous=[...mock,...full,...second,...third,...vocabularyBank.filter(q=>!q.lexicalPair?.startsWith('r3-'))];
  const readingKeys=new Set(previous.flatMap(parts).filter(p=>p.target && p.answer)
    .map(p=>p.target+'/'+p.answer));
  for(const row of round3Authored){
    const evidence=round3Evidence[row.id];
    const pair=pairs.get('r3-'+row.id);
    if(evidence.hold){
      assert.equal(pair,undefined,row.id);
      continue;
    }
    assert(!readingKeys.has(row.word+'/'+row.kana),row.id);
    assert(evidence.grade.some(([char,url,jis])=>row.word.includes(char) &&
      url.startsWith('https://www.kanjipedia.jp/kanji/') && jis.startsWith(char+':1-')),row.id);
    assert(evidence.jmdict || evidence.dictionary.startsWith('https://'),row.id);
    assert.equal(pair.length,2,row.id);
    const [read,write]=pair;
    assert(read.set>=31 && read.set===write.set,row.id);
    assert.equal(read.target,write.answer,row.id);
    assert.equal(read.answer,write.reading,row.id);
    assert.deepEqual(read.acceptedReadings,row.acceptedReadings,row.id);
    assert(!questionContent(write).includes(write.answer),row.id);
    assert.notEqual(normalized(read.before+read.after),normalized(write.before+write.after),row.id);
    assert.equal(counterpartPractice(counterpartTarget(read),practice),write,row.id);
    assert.equal(counterpartPractice(counterpartTarget(write),practice),read,row.id);
  }
  const jade=specialistRound3Practice.filter(q=>q.sectionId==='reading' && q.target==='翡翠');
  assert.deepEqual(jade.map(q=>q.answer),['ひすい','かわせみ']);
  assert.deepEqual(specialistRound3Practice.find(q=>q.target==='貪婪').acceptedReadings,['たんらん','とんらん']);
  assert.equal(specialistRound3Practice.find(q=>q.target==='惆悵').answer,'ちゅうちょう');
  assert.equal(specialistRound3Practice.find(q=>q.target==='晩餉').answer,'ばんしょう');
});
test('1級固有語彙の第4便は既出語を再出題せず、根拠付きの別文脈をつなぐ',()=>{
  const pairs=Map.groupBy(specialistRound4Practice,q=>q.lexicalPair);
  assert.equal(pairs.size,111);
  assert.equal(new Set(round4Authored.map(row=>row.id)).size,Object.keys(round4Evidence).length);
  const previous=[...mock,...full,...second,...third,...practice.filter(q=>!q.lexicalPair?.startsWith('r4-'))];
  const previousKeys=new Set(previous.flatMap(parts).filter(q=>q.target && q.answer).map(q=>q.target+'/'+q.answer));
  const newKeys=new Set();
  for(const row of round4Authored) {
    const evidence=round4Evidence[row.id];
    const pair=pairs.get('r4-'+row.id);
    if(evidence.hold) {
      assert.equal(pair,undefined,row.id);
      continue;
    }
    const key=row.word+'/'+row.kana;
    assert(!previousKeys.has(key) && !newKeys.has(key),row.id);
    newKeys.add(key);
    assert(evidence.grade.some(([char,url,jis])=>row.word.includes(char) &&
      url.startsWith('https://www.kanjipedia.jp/kanji/') && jis.startsWith(char+':1-')),row.id);
    assert(evidence.jmdict || evidence.dictionary.startsWith('https://'),row.id);
    assert.equal(pair.length,2,row.id);
    const [read,write]=pair;
    assert(read.set>=42 && read.set===write.set,row.id);
    assert.equal(read.answer,write.reading,row.id);
    assert.equal(read.target,write.answer,row.id);
    assert(!questionContent(write).includes(write.answer),row.id);
    assert.notEqual(normalized(read.before+read.after),normalized(write.before+write.after),row.id);
    assert.equal(counterpartPractice(counterpartTarget(read),practice),write,row.id);
    assert.equal(counterpartPractice(counterpartTarget(write),practice),read,row.id);
  }
  assert.deepEqual(specialistRound4Practice.filter(q=>q.target==='礫').map(q=>q.answer),['つぶて','こいし']);
  assert.deepEqual(specialistRound4Practice.filter(q=>q.target==='靫').map(q=>q.answer),['うつぼ','ゆぎ']);
  assert.deepEqual(specialistRound4Practice.find(q=>q.target==='蚰蜒').acceptedReadings,['げじげじ']);
  for(const word of ['鎹','襷','裄','褄','鞐','軈','錺']) assert(specialistRound4Practice.some(q=>q.target===word),word);
});
test('1級固有語彙の第5便は未出題の一字を優先して読みと書きの復習を結ぶ',()=>{
  const pairs=Map.groupBy(specialistRound5Practice,q=>q.lexicalPair);
  const earlier=vocabularyBank.filter(q=>!q.id.startsWith('k1-practice-review-') && q.set<54);
  const earlierTargets=new Set([...mock,...full,...second,...third,...earlier].flatMap(parts)
    .map(q=>q.type==='handwriting' ? q.answer : q.target).filter(value=>typeof value==='string'));
  assert.equal(pairs.size,95);
  assert.equal(new Set(round5Authored.map(row=>row.id)).size,Object.keys(round5Evidence).length);
  const newSingles=new Set();
  for(const row of round5Authored) {
    const evidence=round5Evidence[row.id];
    const pair=pairs.get('r5-'+row.id);
    if(evidence.hold) {
      assert.equal(pair,undefined,row.id);
      continue;
    }
    assert(!earlierTargets.has(row.word),row.id);
    if([...row.word].length===1) newSingles.add(row.word);
    assert(evidence.grade.some(([char,url,jis])=>row.word.includes(char) &&
      !earlierTargets.has(char) &&
      url.startsWith('https://www.kanjipedia.jp/kanji/') && jis.startsWith(char+':1-')),row.id);
    assert(evidence.jmdict || evidence.dictionary.startsWith('https://'),row.id);
    assert.equal(pair.length,2,row.id);
    const [read,write]=pair;
    assert(read.set>=54 && read.set===write.set,row.id);
    assert.equal(read.answer,write.reading,row.id);
    assert.equal(read.target,write.answer,row.id);
    assert(!questionContent(write).includes(write.answer),row.id);
    assert.notEqual(normalized(read.before+read.after),normalized(write.before+write.after),row.id);
    assert.equal(counterpartPractice(counterpartTarget(read),practice),write,row.id);
    assert.equal(counterpartPractice(counterpartTarget(write),practice),read,row.id);
  }
  assert.equal(newSingles.size,72);
  assert.deepEqual(specialistRound5Practice.find(q=>q.target==='蟶').acceptedReadings,['まてがい']);
  assert.deepEqual(specialistRound5Practice.find(q=>q.target==='嚥下').acceptedReadings,['えんか']);
});
test('1級固有語彙の第6便は未出の配当字を直接問い、読みごとに復習をつなぐ',()=>{
  const pairs=Map.groupBy(specialistRound6Practice,q=>q.lexicalPair);
  const earlier=vocabularyBank.filter(q=>!q.id.startsWith('k1-practice-review-') && q.set<64);
  const earlierTargets=new Set([...mock,...full,...second,...third,...earlier].flatMap(parts)
    .map(q=>q.type==='handwriting' ? q.answer : q.target).filter(value=>typeof value==='string'));
  assert.equal(pairs.size,89);
  assert.equal(new Set(round6Authored.map(row=>row.id)).size,Object.keys(round6Evidence).length);
  const newSingles=new Set();
  const newReadings=new Set();
  for(const row of round6Authored) {
    const evidence=round6Evidence[row.id];
    const pair=pairs.get('r6-'+row.id);
    if(evidence.hold) {
      assert.equal(pair,undefined,row.id);
      continue;
    }
    const key=row.word+'/'+row.kana;
    assert(!earlierTargets.has(row.word) && !newReadings.has(key),row.id);
    newReadings.add(key);
    if([...row.word].length===1) newSingles.add(row.word);
    assert(evidence.grade.some(([char,url,jis])=>row.word.includes(char) &&
      !earlierTargets.has(char) &&
      url.startsWith('https://www.kanjipedia.jp/kanji/') && jis.startsWith(char+':1-')),row.id);
    assert(evidence.jmdict || evidence.dictionary.startsWith('https://'),row.id);
    assert.equal(pair.length,2,row.id);
    const [read,write]=pair;
    assert(read.set>=64 && read.set===write.set,row.id);
    assert.equal(read.answer,write.reading,row.id);
    assert.equal(read.target,write.answer,row.id);
    assert(!questionContent(write).includes(write.answer),row.id);
    assert.notEqual(normalized(read.before+read.after),normalized(write.before+write.after),row.id);
    assert.equal(counterpartPractice(counterpartTarget(read),practice),write,row.id);
    assert.equal(counterpartPractice(counterpartTarget(write),practice),read,row.id);
  }
  assert.equal(newSingles.size,54);
  assert.deepEqual(specialistRound6Practice.filter(q=>q.target==='翳').map(q=>q.answer),['かげ','かざ']);
  assert.equal(specialistRound6Practice.find(q=>q.target==='冑').answer,'かぶと');
  assert.equal(specialistRound6Practice.find(q=>q.target==='胄').answer,'ちすじ');
  assert.equal(specialistRound6Practice.find(q=>q.target==='蟾蜍').answer,'せんじょ');
});
test('1級の練習と固定模試は同形式の別問へ分散する',()=>{
  for (const bank of [practice,full,second,third]) {
    for (const question of bank) {
      const next=nextFormatQuestion(question,practice);
      assert(next,question.id);
      assert.equal(reviewFormat(next),reviewFormat(question),question.id);
      assert.notEqual(next.id,question.id);
      assert.notEqual(normalized(questionContent(next)),normalized(questionContent(question)),question.id);
    }
  }
  for (const section of ['reading','sentence-writing']) {
    const sources=practice.filter(q=>q.sectionId===section && !q.reviewKind);
    const picks=Map.groupBy(sources,q=>nextFormatQuestion(q,practice).id);
    assert(picks.size>sources.length/2,section);
    assert(Math.max(...[...picks.values()].map(group=>group.length))<=sources.length*.02,section);
  }
  const mockCompletions=[...full,...second,...third].filter(q=>q.sectionId==='four-kanji');
  assert.equal(mockCompletions.length,30);
  const picks=mockCompletions.map(q=>nextFormatQuestion(q,practice));
  assert.equal(new Set(picks.map(q=>q.id)).size,10);
  for (const question of picks) {
    assert.equal(question.boxes,2);
    assert.equal(question.kanaBank.length,10);
    assert.equal(new Set(question.kanaBank).size,10);
    assert.equal(question.after,'');
  }
  const first=mockCompletions[0];
  assert.notEqual(nextFormatQuestion(first,practice,[picks[0].id]),picks[0]);
  assert.equal(nextFormatQuestion(first,practice.filter(q=>!q.kanaBank)),undefined);
});

test('1級の復習は履歴より同語・同読の別文脈を優先する',()=>{
  for (const id of ['k1-practice-specialist-r-r5-n024','k1-practice-specialist-w-r5-n024']) {
    const source=practice.find(q=>q.id===id);
    const same=nextFormatQuestion(source,practice);
    assert.equal(same.practiceWord,'鯰');
    assert.equal(same.type==='handwriting' ? same.reading : same.answer,'なまず');
    assert.equal(nextFormatQuestion(source,practice,[same.id]),same);
    const clone={...source,id:'cloned-context'};
    assert.equal(nextFormatQuestion(source,[clone]),undefined);
  }
  for (const [id,word,sound] of [
    ['k1-full2-p01','臍','ほぞ'],['k1-full2-p05','膾','なます'],
    ['k1-full2-p07','罔','くら'],['k1-full3-p04','兎','うさぎ'],
  ]) {
    const source=[...second,...third].find(question=>question.id===id);
    const target=counterpartTarget(source);
    const reading=counterpartPractice(target,practice);
    assert.equal(reading.target,word);
    assert.equal(reading.answer,sound);
    assert.match(reading.dictionary,/^https:\/\/www\.kanjipedia\.jp\//u);
    assert.equal(counterpartPractice(target,practice.filter(q=>q!==reading)),undefined);
  }
});


test('1級第7便は同字同読の逆技能を補い、新しい字を両技能で直接問う',()=>{
  const added = new Set(specialistRound7Practice);
  const earlier = new Set([...vocabularyBank.filter(q=>!added.has(q) && q.set<73),...mock,...full,...second,...third]
    .flatMap(parts).map(part=>part.type==='handwriting' ? part.answer : part.target));
  const pairs = Map.groupBy(specialistRound7Practice.filter(q=>q.lexicalPair),q=>q.lexicalPair);
  assert.equal(specialistRound7Practice.length,85);
  assert.equal(pairs.size,41);
  assert.equal([...pairs.values()].filter(([q])=>[...q.practiceWord].length===1).length,39);
  for (const [read,write] of pairs.values()) {
    assert(!earlier.has(read.practiceWord),read.id);
    assert.equal(read.target,write.answer);
    assert.equal(read.answer,write.reading);
    assert.equal(read.sources.length,new Set(read.target).size);
    assert(read.sources.every(url=>url.startsWith('https://www.kanjipedia.jp/kanji/')),read.id);
    assert(!questionContent(write).includes(write.answer),write.id);
    assert.notEqual(normalized(read.before+read.after),normalized(write.before+write.after));
    assert.equal(counterpartPractice(counterpartTarget(read),practice),write);
    assert.equal(counterpartPractice(counterpartTarget(write),practice),read);
  }
  for (const [id,word,sound] of [
    ['usagi','兎','うさぎ'],['kura','罔','くら'],['namasu','膾','なます'],
  ]) {
    const read=practice.find(q=>q.id==='k1-practice-review-'+id);
    const write=counterpartPractice(counterpartTarget(read),practice);
    assert.equal(write.id,'k1-practice-review-'+id+'-write');
    assert.equal(write.answer,word);
    assert.equal(write.reading,sound);
    assert.equal(write.boxes,1);
    assert(!questionContent(write).includes(write.answer));
    assert.equal(counterpartPractice(counterpartTarget(write),practice),read);
  }
  assert.deepEqual(specialistRound7Practice.find(q=>q.target==='箜篌').acceptedReadings,['こうこう','くだらごと']);
});


test('1級第8便は未収録の第二水準111字を独立した文脈で直接読み書きする',()=>{
  const added = new Set(specialistRound8Practice);
  const earlier = new Set([...vocabularyBank.filter(q=>!added.has(q) && q.set<78),...mock,...full,...second,...third]
    .flatMap(parts).map(part=>part.type==='handwriting' ? part.answer : part.target));
  const pairs = Map.groupBy(specialistRound8Practice,q=>q.lexicalPair);
  assert.equal(specialistRound8Practice.length,222);
  assert.equal(pairs.size,111);
  const words = new Set();
  const readContexts = new Set();
  const writeContexts = new Set();
  for (const [read,write] of pairs.values()) {
    assert(!earlier.has(read.target) && !words.has(read.target),read.id);
    words.add(read.target);
    assert.match(read.target,/^\p{Unified_Ideograph}$/u);
    assert.equal(read.target,write.answer);
    assert.equal(read.answer,write.reading);
    assert.equal(read.jis,write.jis);
    assert.match(read.jis,/^2-(?:[4-7][0-9]|8[0-4])-[0-9]{2}$/u);
    assert.match(read.sources[0],/^https:\/\/www\.kanjipedia\.jp\/kanji\/\d{10}$/u);
    assert(!questionContent(write).includes(write.answer),write.id);
    const reading = normalized(read.before+read.after);
    const writing = normalized(write.before+write.after);
    assert.notEqual(reading,writing,read.id);
    assert(!readContexts.has(reading) && !writeContexts.has(writing),read.id);
    readContexts.add(reading);
    writeContexts.add(writing);
    assert.equal(counterpartPractice(counterpartTarget(read),practice),write);
    assert.equal(counterpartPractice(counterpartTarget(write),practice),read);
  }
  assert.deepEqual(specialistRound8Practice.find(q=>q.target==='瞑').acceptedReadings,['つむ']);
  assert.deepEqual(specialistRound8Practice.find(q=>q.target==='蘆').acceptedReadings,['よし']);
});


for (const [round,bank,firstSet,count,alternate,answers,firstLevelCount=0] of [
  [9,specialistRound9Practice,90,115,'鮠',['はえ']],
  [10,specialistRound10Practice,102,103,'皹',['ひび']],
  [11,specialistRound11Practice,113,184,'渣',['かす']],
  [12,specialistRound12Practice,132,187,'孩',['ちのみご']],
  [13,specialistRound13Practice,151,195,'籬',['ませがき']],
  [14,specialistRound14Practice,171,192,'埃',['ちり']],
  [15,specialistRound15Practice,191,173,'朮',['うけら']],
  [16,specialistRound16Practice,209,253,'筧',['かけひ']],
  [17,specialistRound17Practice,235,198,'鵤',['いかるが']],
  [18,specialistRound18Practice,255,164,'齪',['せく']],
  [19,specialistRound19Practice,272,157,'檸',['どう']],
  [20,specialistRound20Practice,288,157,'髯',['ひげ']],
  [21,specialistRound21Practice,304,171,'贏',undefined],
  [22,specialistRound22Practice,322,162,'茄',['なすび'],101],
  [23,specialistRound23Practice,339,164,'攪',['こう'],119],
  [24,specialistRound24Practice,356,166,'渚',['みぎわ'],135],
  [25,specialistRound25Practice,373,164,'眦',undefined,146],
  [26,specialistRound26Practice,390,168,'巌',['いわ'],167],
  [27,specialistRound27Practice,407,170,'謌',undefined,169],
  [28,specialistRound28Practice,424,191,'犁',undefined,190],
  [29,specialistRound29Practice,444,191,'女',['にょ'],191],
  [30,specialistRound30Practice,464,153,'怠',['だい'],153],
  [31,specialistRound31Practice,480,163,'着',['じゃく'],163],
  [32,specialistRound32Practice,497,185,'衣',['い'],185],
  [33,specialistRound33Practice,516,191,'発',undefined,191],
  [34,specialistRound34Practice,536,200,'緒',['ちょ'],200],
  [35,specialistRound35Practice,556,200,'珠',['じゅ'],200],
  [36,specialistRound36Practice,576,207,'誰',['たれ'],207],
  [37,specialistRound37Practice,597,177,'腔',['くう'],177],
  [38,specialistRound38Practice,615,166,'汀',['みぎわ'],166],
  [39,specialistRound39Practice,632,58,'欝',undefined,21],
  [40,specialistRound40Practice,638,6,'狒',undefined,0],
]) {
  test('1級第'+round+'便の区点順が固定され、未出題'+count+'字を別文脈で読み書きする',()=>{
    const earlier = new Set([...vocabularyBank.filter(q=>q.set<firstSet),...mock,...full,...second,...third]
      .flatMap(parts).map(part=>part.type==='handwriting' ? part.answer : part.target));
    const pairs = Map.groupBy(bank,q=>q.lexicalPair);
    assert.equal(pairs.size,count);
    assert.equal(bank.length,count*2);
    assert.equal(bank.filter(question=>question.jis.startsWith("1-")).length,firstLevelCount*2);
    const words = new Set();
    const contexts = new Set();
    let lastJis = '';
    for (const [index,[read,write]] of [...pairs.values()].entries()) {
      assert(!earlier.has(read.target) && !words.has(read.target),read.id);
      words.add(read.target);
      assert.match(read.target,/^\p{Unified_Ideograph}$/u);
      assert.equal(read.target,write.answer);
      assert.equal(read.answer,write.reading);
      assert.equal(read.set,firstSet+Math.floor(index/10));
      assert(read.practiceInOrder && write.practiceInOrder);
      assert.equal(read.set,write.set);
      assert.equal(write.jis,read.jis);
      assert.match(read.jis,/^(?:1-(?:1[6-9]|[23][0-9]|4[0-7])|2-(?:4[89]|[5-7][0-9]|8[0-4]))-(?:0[1-9]|[1-8][0-9]|9[0-4])$/u);
      assert(read.jis>lastJis,read.id);
      lastJis=read.jis;
      assert.match(read.sources[0],/^https:\/\/(?:www\.kanjipedia\.jp\/kanji\/\d{10}|kanji\.jitenon\.jp\/kanji[a-z]*\/\d+)$/u);
      assert(!questionContent(write).includes(write.answer),write.id);
      for (const exercise of [read,write]) {
        const context=normalized(exercise.before+exercise.after);
        assert(!contexts.has(context),exercise.id);
        contexts.add(context);
      }
      assert.equal(counterpartPractice(counterpartTarget(read),practice),write);
      assert.equal(counterpartPractice(counterpartTarget(write),practice),read);
    }
    assert.deepEqual(bank.find(q=>q.target===alternate).acceptedReadings,answers);
  });
}

test('1級の練習は文中の読みと一字の音を区別し、訂正前の問題IDを保つ',()=>{
  const cases = [
    ['r21-9ea5','燕麥','ばく','麥芽'],
    ['r18-59b2','単独の音読み','だつ','妲己'],
    ['r18-9903','漢語読み','こう','餃子'],
    ['r24-5859','突き出た塙','はなわ',null],
    ['r24-51fd','函渠','かん','投函'],
    ['r25-55ab','喫茶店','きっ','喫茶'],
    ['r25-808b','肋骨','ろっ','肋骨'],
  ];
  for (const [pair,readingText,answer,writingText] of cases) {
    const reading = practice.find(q=>q.id==='k1-practice-specialist-r-'+pair);
    const writing = practice.find(q=>q.id==='k1-practice-specialist-w-'+pair);
    assert(questionContent(reading).includes(readingText),pair);
    assert.equal(reading.answer,answer,pair);
    assert.equal(writing.reading,answer,pair);
    if (writingText) {
      assert((writing.before+writing.answer+writing.after).includes(writingText),pair);
    }
    assert.equal(counterpartPractice(counterpartTarget(reading),practice),writing);
  }
});

for (const [round,bank,examples] of [
  [26,specialistRound26Practice,[['鉄','てっ'],['滑','かっ'],['箔','ぱく'],['胞','ぼう'],['冊','さっ']]],
  [27,specialistRound27Practice,[['匹','ひっ'],['即','そっ'],['却','きゃっ'],['搬','ぱん'],['杯','ぱい'],['咲','ざ'],['柄','がら']]],
  [28,specialistRound28Practice,[['舟','ぶね'],['迫','ぱく'],['脱','だっ'],['触','しょっ'],['怪','け'],['斤','きん'],['犁','す']]],
  [29,specialistRound29Practice,[['公','く'],['地','じ'],['女','にょう'],['行','あん'],['風','ぷう'],['弱','じゃっ'],['歩','あゆ']]],
  [30,specialistRound30Practice,[['声','しょう'],['究','く'],['血','けち'],['帆','ぱん'],['甲','かっ'],['客','かく'],['怠','たい']]],
  [31,specialistRound31Practice,[['打','ちょう'],['億','おっ'],['建','こん'],['調','ちょう'],['礼','らい'],['役','やく'],['飯','ぱん']]],
  [32,specialistRound32Practice,[['述','じゅっ'],['銅','ど'],['率','そつ'],['判','ほう'],['責','しゃく'],['衣','え'],['属','しょく']]],
  [33,specialistRound33Practice,[['発','ほつ'],['所','しょ'],['勤','ごん'],['除','じ'],['暮','ぼ'],['従','しょう'],['妹','いも']]],
  [34,specialistRound34Practice,[['喜','ぎ'],['供','ぐ'],['敬','ぎょう'],['降','こう'],['裂','れっ'],['還','げん'],['荘','しょう'],['逓','てい']]],
  [35,specialistRound35Practice,[['若','にゃ'],['納','なっ'],['珠','ず'],['沸','ふつ'],['唄','ばい'],['拭','しょく'],['巾','きん'],['餅','べい']]],
  [36,specialistRound36Practice,[['耳','じ'],['何','か'],['衆','しゅ'],['装','しょう'],['曹','ぞう'],['漬','づ'],['靴','か'],['拳','げん'],['頬','ほお'],['叱','しっ'],['剥','はく']]],
  [37,specialistRound37Practice,[['舛','せん'],['帖','じょう'],['桔','き'],['惹','じゃっ'],['秤','びん']]],
  [40,specialistRound40Practice,[['狒','ひ'],['莵','と'],['諞','へつら'],['逎','しゅう'],['鑒','かん'],['鴪','いつ']]],
  [39,specialistRound39Practice,[['詑','あざむ'],['蜘','ち'],['卻','きゃっ'],['榔','ろう'],['鸚','いん'],['幺','よう']]],
  [38,specialistRound38Practice,[['汀','てい'],['唖','あ'],['醗','はっ'],['卦','け'],['倶','とも'],['嵯','さ'],['柚','ゆ'],['蝋','ろう']]],
]) {
  test('1級第'+round+'便の語全体の読み、下線の読み、例文を出典台帳に照合する',async ()=>{
    const tsv = await readFile(new URL('../kanken1/round'+round+'-reading-review.tsv',import.meta.url),'utf8');
    const entries = tsv.trimEnd().split(/\r?\n/u).slice(1).map(line=>line.split('\t'));
    const set = Map.groupBy(bank,q=>q.specialistAnchor);
    assert.equal(entries.length,set.size);
    assert.equal(new Set(entries.map(([char])=>char)).size,set.size);
    for (const [char,word,full,prefix,answer,suffix,characterSource,wordSource,alternates] of entries) {
      const [read,write] = set.get(char);
      assert.equal(read.answer,answer,char);
      assert.equal(write.reading,answer,char);
      assert.equal(prefix+answer+suffix,full,char);
      assert((read.before+read.target+read.after).includes(word),char);
      assert((write.before+write.answer+write.after).includes(word),char);
      assert.equal(read.sources[0],characterSource,char);
      if (alternates) assert.deepEqual(read.acceptedReadings ?? [],alternates==='—' ? [] : alternates.split('、'),char);
      assert.match(wordSource,/^https:\/\/(?:www\.kanjipedia\.jp\/|kotobank\.jp\/|www\.quint-j\.co\.jp\/|www2\.ntj\.jac\.go\.jp\/dglib\/|(?:yoji|kokugo)\.jitenon\.jp\/|kanji\.jitenon\.jp\/kanji[a-z]*\/\d+$|ndlsearch\.ndl\.go\.jp\/books\/R|www\.jwrs\.org\/wqg\/wqgpdf\.pdf#page=12$|ethmed\.toyama-wakan\.net\/Search\/View\/15374$|rakurakukanken\.com\/sonotaf\/kansiF\/kansi16\.html$|bifidus-fund\.jp\/FAQ\/FAQ_13\.shtml$)/u,char);
    }
    for (const [char,answer] of examples) {
      assert.equal(set.get(char)[0].answer,answer,char);
    }
  });
}

test('異体字や慣用の読みを伴う既存練習のIDと読みを保持する',()=>{
  const meditation = practice.find(q=>q.id==='k1-practice-specialist-r-r29-4e09');
  assert.equal(meditation.answer,'さん');
  assert(questionContent(meditation).includes('説法'));
  assert(!questionContent(meditation).includes('読書三昧'));
  const meditationWriting = counterpartPractice(counterpartTarget(meditation),practice);
  assert.equal(meditationWriting.id,'k1-practice-specialist-w-r29-4e09');
  assert.equal(meditationWriting.reading,'さん');
  assert(questionContent(meditationWriting).includes('仏教'));
  const legacy = specialistRound18Practice.find(q=>q.type==='reading-choice' && q.target==='弑');
  assert.equal(legacy.answer,'しい');
  assert.deepEqual(legacy.acceptedReadings,['し']);
  const length = practice.find(q=>q.id==='k1-practice-specialist-r-r19-4eed');
  assert.equal(length.answer,'ひろ');
  assert(questionContent(length).includes('訓読み'));
  assert(!questionContent(length).includes('一仭'));
  assert.equal(counterpartPractice(counterpartTarget(length),practice).id,'k1-practice-specialist-w-r19-4eed');
  const oldWoman = practice.find(q=>q.id==='k1-practice-specialist-r-r23-59e5');
  assert.equal(oldWoman.answer,'うば');
  assert(questionContent(oldWoman).includes('「姥」'));
  assert(!questionContent(oldWoman).includes('山姥'));
  assert.equal(counterpartPractice(counterpartTarget(oldWoman),practice).id,'k1-practice-specialist-w-r23-59e5');
  const fathom = practice.find(q=>q.id==='k1-practice-specialist-r-r14-4ede');
  assert.equal(fathom.answer,'ひろ');
  assert(questionContent(fathom).includes('訓で読む'));
  assert(!questionContent(fathom).includes('百仞'));
  assert.equal(counterpartPractice(counterpartTarget(fathom),practice).id,'k1-practice-specialist-w-r14-4ede');
});

test('1級の熟字訓と故事の新セットは各10欄で、出典と模試との独立性を検証できる',async ()=>{
  const ledger = (await readFile(new URL('../kanken1/format-depth-review.tsv',import.meta.url),'utf8'))
    .trimEnd().split(/\r?\n/).slice(1).map(line=>line.split('\t'));
  const fixed = [...mock,...full,...second,...third].flatMap(parts);
  const fixedTerms = new Set(fixed.map(q=>q.type==='handwriting' ? q.answer : q.target).filter(Boolean));
  const fixedPrompts = new Set(fixed.map(q=>normalized(questionContent(q))));
  assert.equal(formatDepthPractice.length,60);
  assert.equal(ledger.length,60);
  assert.equal(new Set(ledger.map(([id])=>id)).size,60);
  for (const [section,questions] of Map.groupBy(formatDepthPractice,q=>q.sectionId)) {
    assert.deepEqual([...Map.groupBy(questions,q=>q.set)].map(([set,items])=>[set,items.length]),[[2,10],[3,10],[4,10]]);
    const seen = new Set(practice.filter(q=>q.sectionId===section && q.set===1)
      .map(q=>q.type==='handwriting' ? q.answer : q.target));
    for (const q of questions) {
      const [,label,set,name,target,kana,aliases,source]=ledger.find(([id])=>id===q.id);
      const written=q.type==='handwriting';
      assert(q.id.startsWith('k1-practice-format-depth-'+section+'-'),q.id);
      assert.equal(label,written?'故事・成語・諺':'熟字訓・当て字');
      assert.equal(Number(set),q.set);
      assert.equal(written?q.answer:q.target,target);
      assert(name.includes(target),q.id);
      assert.equal(written?q.reading:q.answer,kana);
      assert.deepEqual(q.acceptedReadings || [],aliases==='—'?[]:aliases.split('、'));
      assert.match(source,/^https:\/\/(?:www\.kanjipedia\.jp\/kotoba\/\d+|kotobank\.jp\/word\/|yoji\.jitenon\.jp\/yoji[a-z]*\/\d+)/);
      assert(!seen.has(target) && !fixedTerms.has(target),q.id);
      assert(!fixedPrompts.has(normalized(questionContent(q))),q.id);
      seen.add(target);
      if (written) {
        assert(!questionContent(q).includes(target),q.id);
        assert.equal(q.boxes,[...target].length,q.id);
      } else assert(q.requireHiragana,q.id);
    }
    const inMock = [...full,...second,...third].filter(q=>q.sectionId===section);
    assert.equal(inMock.length,30);
    const picked=new Set(inMock.map(q=>nextFormatQuestion(q,practice)?.id));
    assert(picked.size>15,section);
    assert(!picked.has(undefined),section);
  }
});


test('1級の語選択と四字熟語の部分読みは各5問×4セットで独立し、模試から形式を保って復習できる',async ()=>{
  const ledger=(await readFile(new URL('../kanken1/format-choice-review.tsv',import.meta.url),'utf8'))
    .trimEnd().split(/\r?\n/).slice(1).map(line=>line.split('\t'));
  const fixed=[...mock,...full,...second,...third].flatMap(parts);
  const fixedTerms=new Set(fixed.flatMap(q=>[q.idiomWord,q.type==='handwriting'?q.answer:q.target]).filter(Boolean));
  const fixedPrompts=new Set(fixed.map(q=>normalized(questionContent(q))));
  const terms=new Set(practice.filter(q=>['idiom-meaning','word-choice'].includes(q.sectionId) && q.set===1)
    .map(q=>q.idiomWord || q.answer));
  const prompts=new Set();
  assert.equal(formatChoicePractice.length,40);
  assert.equal(ledger.length,64);
  assert.equal(new Set(ledger.map(([id])=>id)).size,64);

  for (const [section,questions] of Map.groupBy(formatChoicePractice,q=>q.sectionId)) {
    const sets=Map.groupBy(questions,q=>q.set);
    assert.deepEqual([...sets].map(([set,rows])=>[set,rows.length]),[[2,5],[3,5],[4,5],[5,5]]);
    for (const rows of sets.values()) {
      const expectedBank=[];
      for (const q of rows) {
        const [,kind,set,term,reading,marked,answer,,source]=ledger.find(([id])=>id===q.id);
        assert.equal(kind,section);
        assert.equal(Number(set),q.set);
        assert.equal(q.answer,answer);
        assert.match(source,/^https:\/\/(?:www\.kanjipedia\.jp\/kotoba\/\d+|kotobank\.jp\/word\/|yoji\.jitenon\.jp\/yoji[a-z]*\/\d+)/);
        assert(!fixedTerms.has(term) && !terms.has(term),term);
        terms.add(term);
        const prompt=normalized(questionContent(q));
        assert(!fixedPrompts.has(prompt) && !prompts.has(prompt),q.id);
        prompts.add(prompt);
        if (section==='idiom-meaning') {
          assert.equal(q.idiomWord,term);
          assert(q.requireHiragana);
          assert.equal(marked.length,2);
          assert(reading.startsWith(answer) || reading.endsWith(answer),q.id);
          assert.match(q.instruction,/内だけをひらがな/);
          expectedBank.push(term.replace(marked,'〈'+marked+'〉'));
        } else {
          assert.equal(q.type,'handwriting');
          assert(q.blankWithoutReading);
          assert.equal(q.boxes,term.length);
          assert(!q.before.includes(term));
          expectedBank.push(reading);
        }
      }
      const extras=ledger.filter(([id,kind,set])=>id.startsWith('distractor-') && kind===section && Number(set)===rows[0].set);
      assert.equal(extras.length,3);
      const answers=new Set(rows.map(q=>q.answer));
      assert.equal(answers.size,5);
      for (const [, , ,term,reading,marked,answer,,source] of extras) {
        assert.match(source,/^https:\/\//);
        assert(!answers.has(answer),term);
        expectedBank.push(section==='idiom-meaning'?term.replace(marked,'〈'+marked+'〉'):reading);
      }
      assert.equal(new Set(expectedBank).size,8);
      expectedBank.sort();
      for (const q of rows) assert.deepEqual(q.kanaBank,expectedBank,q.id);
    }
    const fixedRows=[...full,...second,...third].filter(q=>q.sectionId===section);
    assert.equal(fixedRows.length,15);
    const reviews=fixedRows.map(q=>nextFormatQuestion(q,practice));
    assert(reviews.every(q=>q?.sectionId===section));
    assert(new Set(reviews.map(q=>q.id)).size>=8,section);
  }
});


test('1級の対義・類義と文章題は独立した本番量の3セットを追加し、模試と同形式で復習できる',async ()=>{
  const ledger=(await readFile(new URL('../kanken1/essay-relations-review.tsv',import.meta.url),'utf8'))
    .trimEnd().split(/\r?\n/).slice(1).map(line=>line.split('\t'));
  const fixed=[...mock,...full,...second,...third].flatMap(parts);
  const fixedPrompts=new Set(fixed.map(reviewPrompt));
  const terms=new Set(fixed.flatMap(q=>[q.type==='handwriting'?q.answer:q.target,q.word,q.before?.split('　')[0]].filter(Boolean)));
  assert.equal(essayRelationsPractice.length,90);
  assert.equal(new Set(ledger.map(([id])=>id)).size,90);
  for(const [section,questions] of Map.groupBy(essayRelationsPractice,q=>q.sectionId)){
    const sets=Map.groupBy(questions,q=>q.set);
    assert.deepEqual([...sets].map(([set,rows])=>[set,rows.length]),[[2,10],[3,10],[4,10]]);
    const prompts=new Set();
    for(const rows of sets.values()){
      const expectedBank=rows.map(q=>ledger.find(([id])=>id===q.id)[5]).sort();
      if(section==='relations'){
        assert.deepEqual([...Map.groupBy(rows,q=>q.reviewKind)].map(([kind,items])=>[kind,items.length]),
          [['対義語',5],['類義語',5]]);
        assert.equal(new Set(expectedBank).size,10);
      }else{
        assert.deepEqual([...Map.groupBy(rows,q=>q.passageId).values()].map(group=>group.length),[5,5]);
      }
      for(const q of rows){
        const [,kind,set,head,term,kana,note,headSource,answerSource]=ledger.find(([id])=>id===q.id);
        assert.equal(kind,section);
        assert.equal(Number(set),q.set);
        assert.match(answerSource,/^https:\/\/(?:www\.kanjipedia\.jp\/|kotobank\.jp\/)/);
        const prompt=reviewPrompt(q);
        assert(!fixedPrompts.has(prompt) && !prompts.has(prompt),q.id);
        prompts.add(prompt);
        assert(!terms.has(term),term);
        if(section==='relations'){
          assert(!terms.has(head),head);
          assert.match(headSource,/^https:\/\//);
          assert.equal(q.before.trim(),head);
          assert.equal(q.answer,term);
          assert(q.blankWithoutReading);
          assert.equal(q.boxes,2);
          assert.deepEqual(q.kanaBank,expectedBank);
        }else{
          const write=section==='article-write';
          assert.equal(write?q.answer:q.target,term);
          assert.equal(write?q.reading:q.answer,kana);
          assert(!/【|〔|undefined/.test(q.before+q.after),q.id);
          assert(q.before.startsWith(head+'\n'));
          if(write){
            assert(!(q.before+q.after).includes(term),q.id);
          }else{
            assert(q.requireHiragana);
            assert.deepEqual(q.acceptedReadings || [],note==='—'?[]:[note]);
          }
          assert(q.practiceInOrder);
        }
      }
    }
    const fixedRows=[...full,...second,...third].filter(q=>q.sectionId===section);
    assert.equal(fixedRows.length,30);
    const reviews=fixedRows.map(q=>nextFormatQuestion(q,practice));
    assert(reviews.every((q,i)=>q?.sectionId===section && reviewFormat(q)===reviewFormat(fixedRows[i])));
    assert(new Set(reviews.map(q=>q.id)).size>8,section);
  }
});
