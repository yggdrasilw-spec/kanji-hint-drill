import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createPracticeLoader} from '../kanken1/practice-loader.mjs';
import {questions} from '../kanken1/practice-bank.mjs';
import {questions as full} from '../kanken1/full-bank.mjs';
import {questions as second} from '../kanken1/full2-bank.mjs';
import {questions as third} from '../kanken1/full3-bank.mjs';
import {counterpartPractice,counterpartTarget,nextFormatQuestion} from '../kanken1/practice-review.mjs';

const fetchIndex=async url=>JSON.parse(await readFile(url,'utf8'));
const source=url=>import(url.href);
const parts=q=>q.items?.length ?? q.pair?.length ?? 1;
const eligible=q=>!q.retired && !q.examLegacy && !q.examOnly;

test('1級の全セットの表示数・出題順・問題内容が元バンクと一致する',async ()=>{
  const practice=createPracticeLoader({fetchIndex});
  for (const [section,rows] of Map.groupBy(questions.filter(eligible),q=>q.sectionId)) {
    const groups=Map.groupBy(rows,q=>q.set);
    assert.deepEqual(practice.sets(section),[...groups.keys()]);
    assert.equal(practice.total(section),rows.reduce((n,q)=>n+parts(q),0));
    for (const [set,expected] of groups) {
      assert.equal(practice.count(section,set),expected.reduce((n,q)=>n+parts(q),0));
      assert.deepEqual(await practice.selection(section,set),expected);
    }
  }
});

test('保存済みの全IDを復元でき、別問は読み込み済みの範囲に偏らない',async ()=>{
  const practice=createPracticeLoader({fetchIndex});
  const ids=questions.map(q=>q.id);
  assert.deepEqual(await practice.records(ids),questions);
  const oldest=ids[0],latest=ids.at(-1);
  assert.deepEqual(await practice.weakEntries({[latest]:2,[oldest]:2,'missing':4}),[oldest,latest]);
  const samples=[...full,...second,...third,...Map.groupBy(questions,q=>q.sectionId).values().map(rows=>rows.at(-1))];
  const fresh=createPracticeLoader({fetchIndex});
  for (const question of samples) {
    const first=nextFormatQuestion(question,questions);
    const recent=first ? [first.id] : [];
    assert.equal((await fresh.followup(question,recent))?.id,nextFormatQuestion(question,questions,recent)?.id,question.id);
    const target=counterpartTarget(question);
    if (target) assert.equal((await fresh.counterpart(target))?.id,counterpartPractice(target,questions)?.id,question.id);
  }
});

test('専門セットの失敗は基本セットと目録に波及せず、同じ選択で再試行できる',async ()=>{
  const latest=questions.findLast(q=>q.sectionId==='reading');
  const sourceName='specialist-round'+latest.lexicalPair.match(/^r(\d+)-/)[1]+'-practice.mjs';
  const imports=[];
  let block=true;
  const practice=createPracticeLoader({fetchIndex,importSource:url=>{
    imports.push(url);
    if (block && url.pathname.endsWith(sourceName)) throw Error('offline');
    return source(url);
  }});
  assert.equal(imports.length,0);
  assert.equal(practice.count('reading',latest.set),questions.filter(q=>q.sectionId==='reading' && q.set===latest.set).length);
  const failures=await Promise.allSettled([practice.selection('reading',latest.set),practice.selection('reading',latest.set)]);
  assert(failures.every(task=>task.status==='rejected'));
  assert.equal(imports.length,1);
  assert.equal((await practice.selection('four-kanji',1)).length,6);
  const target=counterpartTarget(latest);
  await assert.rejects(practice.counterpart(target),/offline/);
  block=false;
  assert((await practice.selection('reading',latest.set)).some(q=>q.id===latest.id));
  assert.equal((await practice.counterpart(target)).id,counterpartPractice(target,questions).id);
  assert.equal(imports.at(-1).searchParams.get('retry'),'2');
});
