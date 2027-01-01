import {normalizeReading} from '../../reading.mjs';

const newSentences=new Map([
  ['k5-homophone-19',['片付けは','時間ですんだ。']],
  ['k6-homophone-34',['係は','時間で説明を終えた。']],
  ['k6-homophone-pair-単短',['もうすぐ雨がふりそうなので、','時間で支度をした。']],
  ['k7-homophone-14',['必要な物は、','時間でそろった。']],
]);

export function revisedElementaryHomophones(bank,curriculum) {
  if (![5,6,7].includes(bank.kankenGrade)) return bank;
  const questions=bank.questions.flatMap(q=>{
    const sentence=newSentences.get(q.id);
    if (!sentence) return [q];
    const parts=q.items || [q];
    const index=parts.findIndex(p=>p.answer==='短' &&
      normalizeReading(p.reading)==='たん' && p.after?.startsWith('い時間'));
    if (!(index>=0)) return [q];
    const [before,after]=sentence;
    const items=parts.map((part,i)=>i===index ? {...part,before,after} : part);
    const targetChars=[...new Set(items.flatMap(p=>(p.before+p.answer+p.after).match(/\p{Unified_Ideograph}/gu)||[]))];
    const editedChars=(before+parts[index].answer+after).match(/\p{Unified_Ideograph}/gu)||[];
    if (editedChars.some(char=>!(curriculum.glyphs[char]?.grade<=bank.schoolGrade))) return [q];
    const id=q.id+'-r2';
    return [
      {...q,examLegacy:true,practiceOnly:true,supersededBy:id,
        archiveNote:'訂正前の記録です。「短い時間」の「短」は「みじか」です。訂正版は「短時間（たんじかん）」を問います。'},
      {...(q.items ? {...q,items} : items[0]),id,targetChars,supersedes:q.id,revisedPart:index},
    ];
  });
  return {...bank,questions};
}

// The unaffected sibling still belongs to the same slot and retains its work.
export function migrateElementaryHomophones(session,byId) {
  let migrated=false;
  session.choices ??= {};
  session.ids=session.ids.map(id=>{
    const replacement=byId.get(byId.get(id)?.supersededBy);
    if (replacement?.supersedes!==id || !Number.isInteger(replacement.revisedPart)) return id;
    const index=replacement.revisedPart;
    for (const field of ['choices','answers','kanaInk','rows']) {
      const table=session[field];
      if (!table || !Object.hasOwn(table,id)) continue;
      const previous=table[id];
      delete table[id];
      if (field==='rows') continue;
      if (Array.isArray(previous) && replacement.items) {
        const next=previous.slice();
        next[index]=null;
        table[replacement.id]=next;
      }
    }
    session.choices[replacement.id] ??= (replacement.items || [replacement]).map(()=>null);
    migrated=true;
    return replacement.id;
  });
  if (migrated && session.assessmentMode==='unseen') session.assessmentMode='retry';
  return migrated;
}
