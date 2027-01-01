import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import test from 'node:test';
import {grade3,grade3Scope,mockSections,practiceSections} from '../kanken3/format.mjs';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';
import {scoreRows} from '../kanken/shared/kanken-runner.mjs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';
import {normalizeReading} from '../reading.mjs';

const root = new URL('../',import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path,root)));
const curriculum = json('data/curriculum.json');
const labels = new Set(json('assets/labels.json'));
const references = Object.assign({},...['practice-coverage-paths','practice-expansion-paths','paths'].map(name=>json('kanken3/data/kanjivg-'+name+'.json')));
const allocation = json('kanken3/data/allocation.json');
const {added,characters} = grade3Scope(Object.keys(curriculum.glyphs),json('kanken/data/upper-allocation.json')['4'],allocation);
const exam = firstGrade3Paper.questions;
const parts = question => question.items || question.pair || [question];
const han = text => text.match(/\p{Unified_Ideograph}/gu) || [];
const normalize = value => normalizeReading(value ?? '').replace(/[\p{P}\p{S}\p{Z}\s]/gu,'');
const contextKey = question => normalize(question.before)+':'+normalize(question.after)+':'+normalize(question.before ? question.target : question.word);

test('3級は284字追加、模試は120問・200点・60分、大問ごとに1小問単位で採点', () => {
  assert.equal(added.length,284);
  assert.equal(characters.size,1623);
  assert.deepEqual(mockSections.map(({mockCount,pointsPerQuestion}) => [mockCount,pointsPerQuestion]),
    [[30,1],[15,2],[5,2],[10,2],[10,1],[10,2],[5,2],[10,2],[5,2],[20,2]]);
  assert.equal(grade3.paper.timeLimitMinutes,60);
  assert.equal(exam.flatMap(parts).length,120);
  let offset = 0;
  for (const section of mockSections) {
    const block = exam.filter(q=>q.sectionId===section.id);
    assert.equal(block.flatMap(parts).length,section.mockCount);
    assert.deepEqual(exam.slice(offset,offset+block.length),block);
    offset += block.length;
  }
  const rows = exam.map(q=>({sectionId:q.sectionId,marks:parts(q).map(()=>({status:'correct'}))}));
  const score = () => scoreRows(rows,{sections:mockSections},false).reduce((total,{points})=>total+points,0);
  assert.equal(score(),200);
  for (const id of ['okurigana','four-kanji','correction','sentence-writing']) {
    const index = exam.findIndex(q=>q.sectionId===id);
    assert.equal(rows[index].marks.length,1);
    rows[index].marks[0].status = 'wrong';
    assert.equal(score(),198);
    rows[index].marks[0].status = 'correct';
  }
});

test('解答・設問の配当範囲と手書きデータを確認', () => {
  const ids = new Set();
  for (const q of [...grade3Practice,...exam]) {
    assert.match(q.id,/^k3-(?:p1|m1)-/u);
    assert.ok(!ids.has(q.id),q.id);
    ids.add(q.id);
    for (const part of parts(q)) {
      const radical = q.sectionId === 'radical-pair';
      const texts = [part.target,part.before,part.after,part.word,part.idiomWord,
        ...(radical ? [] : [part.answer,...(part.choices || [])])];
      for (const char of han(texts.join(''))) assert.ok(characters.has(char),q.id+' 配当外 '+char);
      if (part.type === 'handwriting') {
        assert.equal(part.boxes,[...part.answer].length,q.id);
        for (const char of part.answer) {
          assert.ok((curriculum.glyphs[char]?.paths || references[char])?.length,q.id+' 筆順 '+char);
          assert.ok(labels.has(char),q.id+' 認識 '+char);
        }
      }
    }
  }
});

test('模試の選択・複数欄に矛盾や解答の露出がない', () => {
  const section = id => exam.filter(q=>q.sectionId===id);
  const gradeVocabulary = new Set(Object.values(curriculum.glyphs).flatMap(glyph=>(glyph.words || []).map(entry=>entry.word)));
  const homophoneForms = [
    [['貫通','かんつう'],['勘','かん'],['換気','かんき']],
    [['硬度','こうど'],['拘束','こうそく'],['抗議文','こうぎぶん']],
    [['開催','かいさい'],['負債','ふさい'],['決裁','けっさい']],
    [['就く','つく'],['着いた','ついた'],['突いた','ついた']],
    [['捕らえる','とらえる'],['撮った','とった'],['執った','とった']],
  ];
  for (const [index,group] of section('homophone').entries()) {
    for (const [slot,part] of group.items.entries()) {
      const [word,kana] = homophoneForms[index][slot];
      assert.ok((part.before+part.answer+part.after).includes(word),group.id+' '+word);
      assert.equal(part.reading,/^[\u3040-\u309f]/u.test(word.slice(-1)) ?
        kana.slice(0,part.reading.length) : (word.startsWith(part.answer) ? kana.slice(0,part.reading.length) : kana.slice(-part.reading.length)),
        group.id+' '+word);
    }
    assert.equal(group.items.length,3);
    assert.equal(new Set(group.items.map(p=>p.reading)).size,1);
    assert.equal(new Set(group.items.map(p=>p.answer)).size,3);
    for (const item of group.items) assert.equal(item.choices.length,5);
  }
  const relations = section('relations');
  const relationKana = new Set(relations.map(q=>q.reading));
  assert.equal(relationKana.size,10);
  assert.equal(relations.filter(q=>q.sampleGroup==='対義語').length,5);
  for (const q of relations) {
    assert.deepEqual(new Set(q.sharedKanaBank),relationKana);
    assert.ok(q.groupInstruction.includes(q.sampleGroup),q.id);
  }
  for (const q of section('kanji-identification')) {
    assert.equal(q.choices.length,10);
    assert.equal(q.words.length,3);
    assert.ok(q.words.every(term=>term.includes('□') && term.split('□').length===2));
    for (const option of q.choices.filter(option=>option!==q.answer)) {
      assert.ok(!q.words.every(term=>gradeVocabulary.has(term.replace('□',option))),q.id+' '+option);
    }
  }
  for (const q of section('structure')) assert.equal(q.choices.length,5);
  for (const q of section('radical-pair')) assert.equal(q.choices.length,4);
  for (const q of [...exam,...grade3Practice]) {
    for (const p of parts(q)) {
      const prompt = normalize([p.before,p.after,p.target].join(''));
      if (p.choices) {
        assert.equal(new Set(p.choices).size,p.choices.length,q.id);
        assert.ok(p.choices.includes(p.answer),q.id);
      }
      if (p.boxes || q.sectionId === 'homophone') assert.ok(!prompt.includes(p.answer),q.id);
      if (q.examOnly) assert.ok(!p.cue && !p.givenKanji && !p.choices?.some(choice=>!choice),q.id);
    }
  }
  for (const q of section('okurigana')) assert.ok(q.boxes===1 && q.kanaTail && q.reading.endsWith(q.kanaTail));
  for (const q of section('correction')) {
    assert.deepEqual(q.boxLabels,['誤字','正字']);
    assert.equal(q.word.split(q.answer[0]).length,2,q.id);
    assert.ok(!q.word.includes(q.answer[1]),q.id);
  }
  for (const q of [...section('four-kanji'),...grade3Practice.filter(q=>q.sectionId==='four-kanji')]) {
    assert.equal(q.boxes,2,q.id);
    assert.equal(q.slotIndices.map(index=>q.idiomWord[index]).join(''),q.answer,q.id);
  }
});

test('授業用プールの字別カバーを計測でき、読みと書きを別の文で練習できる', () => {
  const rows = lessonCoverage();
  assert.equal(grade3Practice.length,180);
  assert.equal(rows.length,288);
  const newGroup = rows.filter(row=>row.newCharacter && row.readingContexts);
  assert.equal(newGroup.length,35);
  assert.ok(newGroup.every(row=>row.both && row.readingContexts>=2 && row.writingContexts>=2));
  assert.ok(newGroup.filter(row=>row.distinctReadings>=2).length>=30);
  for (const section of practiceSections.slice(0,2)) {
    const pool = grade3Practice.filter(q=>q.sectionId===section.id);
    assert.deepEqual([1,2,3,4,5].map(set=>pool.filter(q=>q.set===set).length),[16,16,16,16,16]);
    assert.ok(pool.every(q=>q.targetChar && (section.id==='reading' ? q.target : q.answer).includes(q.targetChar)));
    assert.ok(pool.every(q=>q.lessonWord.includes(q.targetChar)));
  }
});

function lessonCoverage() {
  const byChar = Map.groupBy(grade3Practice.filter(q=>q.targetChar),q=>q.targetChar);
  const newChars = new Set(added);
  return [...new Set([...added,...byChar.keys()])].map(char => {
    const pool = byChar.get(char) || [];
    const contexts = section => new Set(pool.filter(q=>q.sectionId===section).map(contextKey)).size;
    const readingContexts = contexts('reading');
    const writingContexts = contexts('sentence-writing');
    return {char,newCharacter:newChars.has(char),readingContexts,writingContexts,
      both:Boolean(readingContexts && writingContexts),distinctReadings:new Set(pool.map(q=>q.focusReading)).size};
  });
}

function near(a,b) {
  const limit = Math.floor(.22*Math.max(a.length,b.length));
  if (Math.min(a.length,b.length)<10 || Math.abs(a.length-b.length)>limit) return false;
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

test('設問の同文・近似を既公開教材と照合する', async () => {
  const lower = [];
  for (const filename of readdirSync(new URL('kanken4/',root))) {
    if (!/^grade4-(?:questions|practice-sets-\d+-\d+|mock-questions|mock-paper\d+)\.mjs$/u.test(filename)) continue;
    for (const exported of Object.values(await import(new URL('kanken4/'+filename,root)))) {
      lower.push(...(exported.questions || exported));
    }
  }
  for (let grade=5; grade<=10; grade++) {
    const folder = `kanken${grade}/data/`;
    const raw = json(folder+(grade===10 ? 'kanken10-questions.json' : 'questions.json'));
    const whole = grade>=7 ? json(folder+'whole-practice.json') : [];
    const unit = json(folder+'unit-practice.json');
    const original = addPracticeContent({...raw,questions:[...raw.questions,...whole,...unit]},curriculum);
    const mock = expandMockBank(original,curriculum);
    const pool = expandWritingPools(expandGradePools(mock,curriculum),curriculum);
    const bank = expandDedicatedSections(expandFinalQuestions(pool,curriculum),curriculum);
    lower.push(...bank.questions);
  }
  const lowerParts = lower.flatMap(parts);
  const masked = q => normalize(q.before)+'□'+normalize(q.after);
  const lowerContexts = new Set(lowerParts.filter(q=>q.before || q.after).map(masked));
  const compared = new Map(lowerParts.filter(q=>q.before || q.after || q.sectionId==='correction').map(q=>[
    q.before || q.after ? masked(q) : normalize(q.word),q.id,
  ]));
  const byLength = Map.groupBy(compared.keys(),text=>text.length);
  const close=[];
  // A word can recur across grades when it is tested in a different context.
  const contexts = new Set();
  for (const q of [...grade3Practice,...exam].flatMap(parts)) {
    const context = contextKey(q);
    if (q.before || q.after) assert.ok(!lowerContexts.has(masked(q)),q.id+' 既存の文');
    assert.ok(!contexts.has(context),q.id+' 同文');
    contexts.add(context);
    if (q.before || q.after || q.sectionId==='correction') {
      const text=q.before || q.after ? masked(q) : normalize(q.word);
      for (let len=Math.ceil(.78*text.length);len<=Math.floor(text.length/.78);len++) {
        for (const previous of byLength.get(len) || []) {
          if (text===previous || near(text,previous)) close.push([q.id,compared.get(previous),text,previous]);
        }
      }
      compared.set(text,q.id);
      if (!byLength.has(text.length)) byLength.set(text.length,[]);
      byLength.get(text.length).push(text);
    }
  }
  assert.deepEqual(close,[]);
});

if (process.env.GRADE3_COVERAGE) {
  console.log('字,3級新出,読みの文脈,書きの文脈,両形式,異なる読み');
  for (const row of lessonCoverage()) console.log(Object.values(row).join(','));
}

test('3級の本番形式練習は同音・同訓異字を15小問で3回、ほか3分野を各5小問で2回解ける',async()=>{
  const [{grade3PracticeExamDepth:fresh},{grade3PracticeFormats},{grade3PracticeExtra},
    {grade3PracticeCoverage},{grade3PracticeExpansion},{secondGrade3Paper},{thirdGrade3Paper},
    {exposureIndex,questionFingerprints}]=await Promise.all([
    import('../kanken3/practice-exam-depth.mjs'),import('../kanken3/practice-formats.mjs'),
    import('../kanken3/practice-extra.mjs'),import('../kanken3/practice-coverage.mjs'),
    import('../kanken3/practice-expansion.mjs'),import('../kanken3/paper2.mjs'),import('../kanken3/paper3.mjs'),
    import('../kanken/shared/kanken-unseen.mjs'),
  ]);
  const older=[...grade3Practice,...grade3PracticeFormats,...grade3PracticeExtra,...grade3PracticeCoverage,
    ...grade3PracticeExpansion,...[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions)];
  const known=exposureIndex(older.map(q=>[q.id,questionFingerprints(q)]));
  const sections=Map.groupBy(fresh,q=>q.sectionId);
  assert.equal(fresh.flatMap(parts).length,75);
  for(const [section,groups] of sections){
    const sets=Map.groupBy(groups,q=>q.set);
    const expected=mockSections.find(x=>x.id===section).mockCount;
    assert.equal(sets.size,section==='homophone'?3:2);
    for(const [set,questions] of sets){
      assert.equal(questions.flatMap(parts).length,expected);
      assert.ok(!older.some(q=>q.practiceOnly&&q.sectionId===section&&q.set===set));
    }
  }
  for(const q of fresh){
    const fp=questionFingerprints(q);
    assert.ok(q.practiceOnly&&q.practiceInOrder&&fp.length&&!known.has(q.id,fp),q.id);
    known.add(q.id,fp);
    for(const p of parts(q)){
      assert.ok(han([p.word,p.before,p.after,p.answer,...(p.choices||[])].filter(Boolean).join(''))
        .every(c=>characters.has(c)),q.id+' 配当');
      if(p.type==='handwriting')assert.ok([...p.answer].every(c=>labels.has(c)&&
        (curriculum.glyphs[c]?.paths?.length||references[c]?.length)),q.id+' 筆順見本');
    }
    if(q.sectionId==='homophone'){
      const [first]=q.items;
      assert.ok(q.sameChoices&&first.choices.length===5&&new Set(first.choices).size===5);
      assert.equal(q.items.length,3);
      assert.equal(new Set(q.items.map(p=>p.answer)).size,3);
      for(const p of q.items){
        assert.deepEqual(p.choices,first.choices);
        assert.equal(normalizeReading(p.target),p.reading);
        assert.equal(p.reading,first.reading);
        assert.ok(p.choices.includes(p.answer)&&p.word.includes(p.answer)&&p.wordReading.includes(p.reading));
        assert.ok(!(p.before+p.after).includes(p.word));
      }
    }else if(q.sectionId==='okurigana'){
      assert.ok(q.boxes===1&&q.requireHiragana&&q.requireWholeAnswer&&q.reading.endsWith(q.kanaTail));
      assert.ok(!(q.before+q.after).includes(q.answer));
    }else if(q.sectionId==='correction'){
      const [wrong,right]=q.answer;
      assert.notEqual(wrong,right);
      assert.equal(q.boxes,2);
      assert.deepEqual(q.boxLabels,['誤字','正字']);
      const faulty=q.correctionWord.replace(right,wrong);
      assert.equal(q.word.split(faulty).length,2);
      assert.equal(q.word.split(wrong).length,2);
      assert.ok(q.correctionReading.includes(q.correctionSound));
    }else if(q.sectionId==='kanji-identification'){
      assert.equal(q.words.length,3);
      assert.ok(q.words.every(w=>w.split('□').length===2));
      assert.equal(new Set(q.choices).size,5);
    }
  }
});

test('6・7級の追加熟語は一字記入で配当内に収まり、模試の候補に入らない',()=>{
  const targets = {
    6:{relations:'欠席 消火 旧式 地下 説明 永遠 晴天 給付',
      'three-kanji':'酸化物 手数料 輸送船 現住所 有効性 過不足 反比例 再利用 逆効果 新幹線'},
    7:{antonym:'弱気 左側 夜間 好転 高学年 帰り 真冬 小文字','three-kanji':'学芸会 道案内 工芸品 機関車 熱気球 信号機 印刷機 改札口 英会話 加熱器'},
  };
  for(const grade of [6,7]){
    const raw=json('kanken'+grade+'/data/questions.json');
    const whole=grade===7?json('kanken7/data/whole-practice.json'):[];
    const unit=json('kanken'+grade+'/data/unit-practice.json');
    let bank=addPracticeContent({...raw,questions:[...raw.questions,...whole,...unit]},curriculum);
    for(const expand of [expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]){
      bank=expand(bank,curriculum);
    }
    const word=q=>q.before+q.answer+q.after;
    const examWords=new Set(bank.questions.filter(q=>!q.practiceOnly&&!q.retired&&!q.examLegacy&&q.before!==undefined).map(word));
    for(const [section,words] of Object.entries(targets[grade])){
      for(const spelling of words.split(' ')){
        const out=bank.questions.filter(q=>q.sectionId===section&&(q.id.startsWith('k'+grade+'-practice-expansion-')||q.id.startsWith('k7-practice-idiom-antonym-'))&&word(q)===spelling);
        assert.equal(out.length,1,spelling);
        const [q]=out;
        assert.ok(q.practiceOnly&&q.type==='handwriting'&&q.boxes===1,spelling);
        assert.ok(q.targetChars.every(c=>curriculum.glyphs[c]?.grade<=raw.schoolGrade),spelling);
        assert.ok(!examWords.has(spelling),spelling+' 模試と重複');
      }
    }
  }
});

test('3級の二字補充と部首は各10小問の独立セットを3回分追加する',async()=>{
  const [{grade3PracticeIdiomRadical:fresh},{grade3PracticeExtra},{secondGrade3Paper},{thirdGrade3Paper},
    {exposureIndex,questionFingerprints}]=await Promise.all([
    import('../kanken3/practice-idiom-radical.mjs'),import('../kanken3/practice-extra.mjs'),
    import('../kanken3/paper2.mjs'),import('../kanken3/paper3.mjs'),
    import('../kanken/shared/kanken-unseen.mjs'),
  ]);
  const previous=[...grade3Practice,...grade3PracticeExtra,
    ...[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions)];
  const priorIds=new Set(previous.map(q=>q.id));
  const known=exposureIndex(previous.map(q=>[q.id,questionFingerprints(q)]));
  const usedIdioms=new Set(previous.map(q=>q.idiomWord).filter(Boolean));
  const usedRadicalTargets=new Set(previous.filter(q=>q.sectionId==='radical-pair').map(q=>q.word));
  for(const [section,sets] of Map.groupBy(fresh,q=>q.sectionId)){
    const expected=mockSections.find(x=>x.id===section).mockCount;
    const bySet=Map.groupBy(sets,q=>q.set);
    assert.equal(bySet.size,3);
    for(const [set,questions] of bySet){
      assert.equal(questions.flatMap(parts).length,expected);
      assert.ok(!previous.some(q=>q.practiceOnly&&q.sectionId===section&&q.set===set),section+'/'+set);
    }
  }
  assert.equal(fresh.length,60);
  for(const q of fresh){
    assert.ok(q.practiceOnly&&q.practiceInOrder&&!q.examOnly&&!priorIds.has(q.id),q.id);
    const fp=questionFingerprints(q);
    assert.ok(fp.length&&!known.has(q.id,fp),q.id+' 類似');
    known.add(q.id,fp);
    if(q.sectionId==='four-kanji'){
      assert.equal(q.boxes,2);
      assert.equal(q.type,'handwriting');
      assert.equal(q.idiomWord.length,4);
      assert.ok(!usedIdioms.has(q.idiomWord),q.idiomWord);
      usedIdioms.add(q.idiomWord);
      const [start,end]=q.slotIndices;
      assert.ok(start===0||start===2);
      assert.equal(end,start+1);
      assert.equal(q.answer,q.idiomWord.slice(start,end+1));
      assert.ok(q.idiomReading.includes(q.reading)&&normalizeReading(q.target)===q.reading);
      assert.ok((q.before+q.answer+q.after).includes(q.idiomWord));
      assert.ok(!(q.before+q.after).includes(q.answer));
      assert.ok(han(q.idiomWord+q.before+q.after).every(c=>characters.has(c)),q.id+' 配当');
      assert.ok([...q.answer].every(c=>labels.has(c)&&(curriculum.glyphs[c]?.paths?.length||references[c]?.length)),q.id);
    }else{
      assert.equal(q.sectionId,'radical-pair');
      assert.equal(q.type,'choice-generic');
      assert.ok(characters.has(q.targetChar)&&q.word===q.targetChar&&!usedRadicalTargets.has(q.word),q.id);
      usedRadicalTargets.add(q.word);
      assert.equal(new Set(q.choices).size,4);
      assert.ok(q.choices.every(c=>[...c].length===1)&&q.choices.includes(q.answer));
      assert.ok(q.radicalNumber>=1&&q.radicalNumber<=214&&q.explanation);
    }
  }
});

test('6・7級の追加熟語は序盤単元から練習でき、模試の出題候補には入らない',async()=>{
  const [{dedicatedPracticePool},{questionsThrough,unitsFor}]=await Promise.all([
    import('../kanken/shared/kanken-mock-content.mjs'),import('../kanken/shared/unit-filter.mjs'),
  ]);
  const expected={
    6:{relations:{full:53,early:27,added:12}},
    7:{antonym:{full:69,early:28,added:8},'three-kanji':{full:49,early:30,added:12}},
  };
  const priorRelations=new Set('現実 複数 絶対 長期 個人 夢想 実物 真相 全員 明細 複写 相談'.split(' '));
  const newTriples=new Set('楽器店 倉庫番 感覚器 失業者 例文集 案内板 変声期 変化球 伝言板 地下鉄 分度器 花時計'.split(' '));
  const newAntonyms=new Set('続行 内面 南下 後方 入国 出力 高温 入庫'.split(' '));
  const complete=q=>q.before+q.answer+q.after;
  for(const grade of [6,7]){
    const raw=json('kanken'+grade+'/data/questions.json');
    const whole=grade===7?json('kanken7/data/whole-practice.json'):[];
    const unit=json('kanken'+grade+'/data/unit-practice.json');
    let bank=addPracticeContent({...raw,questions:[...raw.questions,...whole,...unit]},curriculum);
    for(const expand of [expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections])bank=expand(bank,curriculum);
    for(const [section,{full,early,added:count}] of Object.entries(expected[grade])){
      const candidates=bank.questions.filter(q=>q.sectionId===section&&!q.retired&&!q.examLegacy);
      const pool=dedicatedPracticePool(candidates.filter(q=>!q.examOnly));
      const additions=pool.filter(q=>section==='relations'?priorRelations.has(complete(q)):
        section==='antonym'?newAntonyms.has(complete(q)):newTriples.has(complete(q)));
      const examWords=new Set(candidates.filter(q=>!q.practiceOnly).map(complete));
      assert.ok(pool.length>=full);
      assert.ok(questionsThrough(pool,curriculum,bank.schoolGrade,unitsFor(curriculum,bank.schoolGrade)[0].id).length>=early);
      assert.equal(additions.length,count);
      for(const q of additions){
        assert.ok(q.practiceOnly&&q.type==='handwriting'&&q.boxes===1,q.id);
        assert.ok(q.targetChars.every(c=>curriculum.glyphs[c]?.grade<=raw.schoolGrade),q.id);
        assert.ok(!examWords.has(complete(q))&&!(q.cue||'').includes(q.answer),q.id);
      }
    }
  }
});

test('3級の熟語構成と対義語・類義語は本番と同じ10小問の練習を各3セット用意する',async()=>{
  const [{grade3PracticeWordRelations:fresh},{grade3PracticeFormats},{grade3PracticeExtra},
    {secondGrade3Paper},{thirdGrade3Paper},{structureOptions},{exposureIndex,questionFingerprints}]=await Promise.all([
    import('../kanken3/practice-word-relations.mjs'),import('../kanken3/practice-formats.mjs'),
    import('../kanken3/practice-extra.mjs'),import('../kanken3/paper2.mjs'),import('../kanken3/paper3.mjs'),
    import('../kanken3/questions.mjs'),import('../kanken/shared/kanken-unseen.mjs'),
  ]);
  const older=[...grade3PracticeFormats,...grade3PracticeExtra,
    ...[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions)];
  const known=exposureIndex(older.map(q=>[q.id,questionFingerprints(q)]));
  const oldStructures=new Set(older.filter(q=>q.sectionId==='structure').map(q=>q.word));
  const oldRelations=new Set(older.filter(q=>q.sectionId==='relations')
    .flatMap(q=>[q.word,(q.before+q.answer+q.after).split(' ― ').at(-1)]));
  assert.equal(fresh.length,60);
  for(const [section,sections] of Map.groupBy(fresh,q=>q.sectionId)){
    const sets=Map.groupBy(sections,q=>q.set);
    assert.equal(sets.size,3);
    for(const [set,questions] of sets){
      assert.equal(questions.length,mockSections.find(s=>s.id===section).mockCount);
      assert.ok(!older.some(q=>q.practiceOnly&&q.sectionId===section&&q.set===set));
      if(section==='structure'){
        assert.deepEqual(structureOptions.map(opt=>questions.filter(q=>q.answer===opt).length),[2,2,2,2,2]);
        for(const q of questions){
          assert.deepEqual(q.choices,structureOptions);
          assert.ok(!oldStructures.has(q.word),q.word);
          oldStructures.add(q.word);
        }
      }else{
        assert.equal(section,'relations');
        assert.deepEqual(questions.map(q=>q.sampleGroup),[
          ...Array(5).fill('対義語'),...Array(5).fill('類義語'),
        ]);
        const readings=new Set(questions.map(q=>q.reading));
        assert.equal(readings.size,10);
        for(const q of questions){
          assert.deepEqual(new Set(q.kanaBank),readings);
          assert.equal(q.kanaBank.length,10);
          assert.ok(q.blankWithoutReading&&q.boxes===1&&q.type==='handwriting');
          assert.equal(q.relatedWord,(q.before+q.answer+q.after).split(' ― ').at(-1));
          assert.ok(!(q.before+q.after).includes(q.answer)&&q.wordReading.includes(q.reading));
          assert.ok(!oldRelations.has(q.word)&&!oldRelations.has(q.relatedWord),q.word+' / '+q.relatedWord);
          oldRelations.add(q.word);
          oldRelations.add(q.relatedWord);
          assert.ok(labels.has(q.answer)&&(curriculum.glyphs[q.answer]?.paths?.length||references[q.answer]?.length));
        }
      }
    }
  }
  for(const q of fresh){
    const fp=questionFingerprints(q);
    assert.ok(q.practiceOnly&&q.practiceInOrder&&!q.examOnly&&fp.length&&!known.has(q.id,fp),q.id);
    known.add(q.id,fp);
    assert.ok(han([q.word,q.relatedWord,q.before,q.after].filter(Boolean).join(''))
      .every(c=>characters.has(c)),q.id+' 配当');
  }
});

test('6・7級の追加熟語は序盤の実練習候補を増やし模試と重複しない',async()=>{
  const [{dedicatedPracticePool},{questionsThrough,unitsFor}]=await Promise.all([
    import('../kanken/shared/kanken-mock-content.mjs'),import('../kanken/shared/unit-filter.mjs'),
  ]);
  const expected={
    6:{relations:[61,32,'未定 共同 減益 不要 現在 多数 想像 表情']},
    7:{antonym:[75,30,'借りる 冬服 部分 長文 低地 出口'],
      'three-kanji':[61,34,'借用書 求心力 録音室 努力家 天然水 分類表 文法書 料金表 受話器 集音器 教科書 読書会']},
  };
  const word=q=>q.before+q.answer+q.after;
  for(const grade of [6,7]){
    const raw=json('kanken'+grade+'/data/questions.json');
    const whole=grade===7?json('kanken7/data/whole-practice.json'):[];
    const unit=json('kanken'+grade+'/data/unit-practice.json');
    let bank=addPracticeContent({...raw,questions:[...raw.questions,...whole,...unit]},curriculum);
    for(const expand of [expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections])bank=expand(bank,curriculum);
    for(const [section,[full,early,words]] of Object.entries(expected[grade])){
      const candidates=bank.questions.filter(q=>q.sectionId===section&&!q.retired&&!q.examLegacy);
      const pool=dedicatedPracticePool(candidates.filter(q=>!q.examOnly));
      assert.equal(pool.length,full);
      assert.equal(questionsThrough(pool,curriculum,bank.schoolGrade,unitsFor(curriculum,bank.schoolGrade)[0].id).length,early);
      for(const expectedWord of words.split(' ')){
        const [q,...duplicates]=pool.filter(item=>word(item)===expectedWord);
        assert.ok(q&&q.practiceOnly&&q.boxes===1&&q.type==='handwriting'&&!duplicates.length,expectedWord);
        assert.ok(q.targetChars.every(c=>curriculum.glyphs[c]?.grade<=bank.schoolGrade),q.id+' 配当');
        assert.ok(!(q.cue||'').includes(q.answer)&&!candidates.some(item=>!item.practiceOnly&&word(item)===expectedWord),q.id);
      }
    }
  }
});
