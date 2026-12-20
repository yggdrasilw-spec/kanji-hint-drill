import {practiceTargets} from './kanken-practice-content.mjs';
import {drawDedicatedSection} from './kanken-dedicated-sections.mjs';

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function uniqueTargets(items) {
  const seen = new Set();
  return items.filter(q => {
    const target = q.radical ? 'radical:' + q.radical :
      q.char || (q.type === 'handwriting' ? q.answer : q.target || q.id);
    if (seen.has(target)) return false;
    seen.add(target);
    return true;
  });
}

function weightedStrokeSample(items, random) {
  const grouped = uniqueTargets(shuffle(items, random));
  return grouped.map(item => ({item,key:random() ** (1 / (item.priority === 'high' ? 3 : 1))}))
    .sort((a,b) => b.key - a.key).map(row => row.item);
}

export function examSections(bank, format) {
  const active = bank.sections.filter(section => section.mockCount > 0);
  if (bank.kankenGrade !== 9 || format !== 'stroke-ending') return active;
  const ending = bank.sections.find(section => section.id === 'stroke-ending');
  const sections = [{...active[0],mockCount:22,examSizes:[2,3,3,3,4,3,4]},...active.slice(1,3),{...ending,mockCount:4},...active.slice(3)];
  return sections.map((section,index) => ({...section,sectionNo:index + 1}));
}

export function mockQuestions(bank, random = Math.random, format) {
  const writingSection = bank.kankenGrade === 10 ? bank.sections.find(section => section.id === 'sec7-sentence-write') : null;
  // Both writing sections must preserve distinct answers in a grade-ten test.
  const gradeTenWriting = writingSection?.examSizes &&
    selectWritingContexts(shuffle(bank.questions.filter(q => q.sectionId === writingSection.id && q.examOnly),random),writingSection.examSizes);
  const usedWriting = new Set((gradeTenWriting || []).flatMap(q => q.items.map(part => part.answer)));
  return examSections(bank,format).flatMap(section => {
    if (section === writingSection && gradeTenWriting) return gradeTenWriting;
    const pool = bank.questions.filter(q => q.sectionId === section.id && !q.practiceOnly && !q.retired && !q.examLegacy);
    const dedicated = pool.filter(q => q.dedicatedSection);
    if (dedicated.length) {
      const paper = drawDedicatedSection(shuffle(dedicated,random),section,bank.schoolGrade);
      if (paper.length !== section.mockCount) throw Error('もぎテストの もんだいが たりません。');
      return paper;
    }
    const items = section.module === 'stroke-order' ? weightedStrokeSample(pool, random) : shuffle(pool, random);
    if (bank.kankenGrade === 8 && section.id === 'sentence-writing' &&
        pool.some(q=>q.id.startsWith('k8-mock-expansion-writing-'))) {
      const weighted = items.filter(q=>q.examOnly).map(q=>({
        q,rank:random() ** (1 / (1+2*(q.mockFocus || 0)))
      })).sort((a,b)=>b.rank-a.rank).map(({q})=>q);
      return selectWritingContexts(weighted,section.examSizes);
    }
    if (bank.kankenGrade === 6 && section.id === 'sound-pair' && items.some(q => q.mockDedicated)) {
      // Include all four combinations before filling the remaining slots.
      const combinations = new Map();
      for (const question of items) {
        if (!combinations.has(question.answer)) combinations.set(question.answer, question);
      }
      const first = [...combinations.values()];
      const picked = new Set(first);
      return shuffle([...first,...items.filter(q => !picked.has(q))].slice(0,section.mockCount),random);
    }
    if (section.examSizes) {
      const used = new Set();
      const selected = [];
      // Reserve the scarce triple's reading before filling the displayed pair slots.
      const triple = bank.kankenGrade === 6 && section.id === 'homophone' ?
        items.find(q => q.examOnly && q.items?.length === 3) : null;
      for (const size of section.examSizes) {
        const q = triple && size === 3 ? triple :
          items.find(item => (item.examOnly || item.radical) && item.items?.length === size &&
          (!triple || item.groupKey !== triple.groupKey) &&
          !used.has(item.radical || item.groupKey || item.id) &&
          (section.id !== 'stroke-pair' || (item.items[0].subtype === (selected.length ? 'total-strokes' : 'which-stroke') &&
            item.items.every(part => !used.has(part.char)))));
        if (!q) throw Error('もぎテストの もんだいが たりません。');
        used.add(q.radical || q.groupKey || q.id);
        if (section.id === 'stroke-pair') q.items.forEach(part=>used.add(part.char));
        selected.push(q);
      }
      return selected;
    }
    if (section.id === 'stroke-ending') return ['とめ','はね'].flatMap(label => items.filter(q => q.answer === label).slice(0,2));
    if (section.id === 'compound' && bank.kankenGrade === 5) {
      const groups = Map.groupBy(items.filter(q => q.examGroup),q => q.examGroup);
      if (groups.size) return shuffle([...groups.values()],random)
        .map(group=>({group, rank: random() ** (1 / (1+4*group.reduce((sum,q)=>sum+(q.mockFocus || 0),0)))}))
        .sort((a,b)=>b.rank-a.rank)[0].group;
    }
    if (section.id === 'radical-pair') {
      const seen = new Set();
      const ordered = bank.kankenGrade === 5 && items.some(q=>q.mockFocus !== undefined) ?
        favor(items,4,q=>q.items[1].answer) : items;
      return ordered.filter(q => {
        const name = q.items[bank.kankenGrade === 5 ? 1 : 0].answer;
        if (seen.has(name)) return false;
        seen.add(name);
        return true;
      }).slice(0,section.mockCount);
    }
    if (section.id === 'relations' || (section.id === 'antonym' && bank.kankenGrade === 7)) {
      const kinds = section.id === 'relations' ? ['対義語','類義語'] : ['反対のことば'];
      return kinds.flatMap(kind => {
        const seen = new Set();
        const source = bank.kankenGrade === 5 && items.some(q=>q.mockFocus !== undefined) ? favor(items,3,q=>q.sampleGroup+'/'+q.reading,kind) : items;
        const candidates = source.filter(q => {
          if (q.sampleGroup !== kind || (q.before+q.answer+q.after).length !== 2 ||
              seen.has(q.reading)) return false;
          seen.add(q.reading);
          return true;
        });
        if (candidates.length < 5) throw Error('対義語・類義語の候補がたりません。');
        return candidates.slice(0,5);
      });
    }
    if (bank.kankenGrade === 5 && items.some(q=>q.mockFocus !== undefined)) {
      const dedicated = items.filter(q=>q.mockDedicated);
      if (section.id === 'sound-pair' && dedicated.length) {
        if (dedicated.length < section.mockCount) throw Error('5級の音訓問題が不足しています。');
        return shuffle(favor(dedicated,7).slice(0,section.mockCount),random);
      }
      if (section.id === 'homophone' && dedicated.length) {
        const used = new Set();
        const unique = favor(dedicated,4,q=>String(q.items[0].reading).normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)))
          .filter(q=>{
            const answers = q.items.map(part=>part.answer);
            if (answers.some(answer=>used.has(answer))) return false;
            answers.forEach(answer=>used.add(answer));
            return true;
          });
        if (unique.length < section.mockCount) throw Error('5級の同音異字問題が不足しています。');
        return shuffle(unique.slice(0,section.mockCount),random);
      }
    }
    if (bank.kankenGrade < 10) {
      const sampleFrom = (candidates,count) => {
        const emphasis = candidates.filter(q => q.mockFocus === undefined ? q.focusGrade === bank.schoolGrade : q.mockFocus > 0);
        const other = candidates.filter(q => q.mockFocus === undefined ? q.focusGrade !== bank.schoolGrade : q.mockFocus === 0);
        const limit = Math.ceil(count * .8);
        return uniqueTargets([...emphasis.slice(0,limit),...other,...emphasis.slice(limit)]).slice(0,count);
      };
      if (section.id === 'sentence-writing' && bank.kankenGrade <= 6) {
        const single = sampleFrom(items.filter(q => q.boxes === 1),10);
        const triple = sampleFrom(items.filter(q => q.boxes === 3),bank.kankenGrade === 5 ? 1 : 0);
        const double = sampleFrom(items.filter(q => q.boxes === 2),10-triple.length);
        if (single.length+double.length+triple.length === section.mockCount) return shuffle([...single,...double,...triple],random);
      }
      const sample = sampleFrom(items,section.mockCount);
      if (sample.length !== section.mockCount) throw Error('もぎテストの もんだいが たりません。');
      return sample;
    }
    const candidates = uniqueTargets(items).filter(q => q.type !== 'handwriting' || ![...q.answer].some(char => usedWriting.has(char)));
    const sample = [];
    for (const q of candidates) {
      if (q.type === 'handwriting' && [...q.answer].some(char => usedWriting.has(char))) continue;
      sample.push(q);
      if (q.type === 'handwriting') for (const char of q.answer) usedWriting.add(char);
      if (sample.length === section.mockCount) break;
    }
    if (sample.length !== section.mockCount) throw Error('もぎテストの もんだいが たりません。');
    return sample;
  });
}

function favor(items,count,key = q=>q.id,kind) {
  const seen = new Set();
  const distinct = candidates => candidates.filter(q=>{
    const id = key(q);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const eligible = kind ? items.filter(q=>q.sampleGroup===kind && (q.before+q.answer+q.after).length===2) : items;
  const focus = distinct(eligible.filter(q=>q.mockFocus>0));
  return [...focus.slice(0,count),...distinct(eligible.filter(q=>!(q.mockFocus>0))),...focus.slice(count)];
}

function selectWritingContexts(items,sizes) {
  const choose = (index,used) => {
    if (index === sizes.length) return [];
    for (const item of items) {
      if (item.items.length !== sizes[index]) continue;
      const answers = item.items.map(part => part.answer);
      if (answers.some(answer => used.has(answer)) || new Set(answers).size !== answers.length) continue;
      const rest = choose(index+1,new Set([...used,...answers]));
      if (rest) return [item,...rest];
    }
    return null;
  };
  const selected = choose(0,new Set());
  if (!selected) throw Error('重複しない書き取りの組がたりません。');
  return selected;
}

export function sharedExamChoices(items, bank, random = Math.random) {
  const grade = bank.kankenGrade;
  const shared = new Map();
  const shelf = (parts,pool) => shuffle([...new Set([...parts.map(part => part.answer),...pool])].slice(0,10),random);
  const radicals = items.filter(q => q.sectionId === 'radical-pair');
  if (radicals.length) {
    const available = bank.questions.filter(q => q.sectionId === 'radical-pair' && !q.examLegacy && !q.retired);
    const partCount = grade === 5 ? 2 : 1;
    const options = Array.from({length:partCount},(_,index) => {
      const parts = radicals.map(q => q.items[index]);
      return shelf(parts,available.map(q => q.items[index].answer));
    });
    for (const q of radicals) shared.set(q.id,options);
  }
  if (grade === 6) {
    const compounds = items.filter(q => q.sectionId === 'compound' && q.sharedReading);
    if (compounds.length) {
      const options = shelf(compounds.flatMap(q => q.items),compounds.flatMap(q => q.distractors));
      for (const q of compounds) shared.set(q.id,q.items.map(() => options));
    }
  }
  return shared;
}

export function practiceQuestions(pool, limit, bank, curriculum, unitId, random = Math.random) {
  const items = shuffle(pool,random);
  if (!Number.isFinite(limit)) return items;
  if (!bank || !curriculum || bank.schoolGrade === 1 || unitId) {
    const varied = uniqueTargets(items);
    const picked = new Set(varied);
    return [...varied,...items.filter(q=>!picked.has(q))].slice(0,limit);
  }

  const entries = items.map(question => {
    const chars = practiceTargets(question);
    return {
      question,
      chars,
      key:[...new Set(chars)].sort().join('') || question.id
    };
  }).filter(({chars}) => chars.length && chars.every(char=>curriculum.glyphs[char]?.grade <= bank.schoolGrade));
  const currentGrade = ({chars}) => chars.some(char=>curriculum.glyphs[char].grade === bank.schoolGrade);
  const contextualWriting = ['reading','sentence-writing'].includes(pool[0]?.sectionId);
  const extension = contextualWriting && random() < .25 ?
    entries.find(({question})=>question.practiceExtension) : undefined;
  const extensionFirst = (a,b) => Number(b===extension) - Number(a===extension);
  const current = entries.filter(currentGrade);
  if (contextualWriting) {
    current.sort((a,b) => extensionFirst(a,b) || density(b) - density(a));
  }
  function density({chars}) {
    return chars.filter(char=>curriculum.glyphs[char].grade===bank.schoolGrade).length / chars.length;
  }
  const previous = entries.filter(entry=>!currentGrade(entry));
  // Give older kanji meaningful contexts in the two main drill types.
  const contextual = ({question:q,chars}) => {
    if (q.practiceExtension || chars.length > 1) return true;
    return [q.before?.match(/\p{Unified_Ideograph}$/u)?.[0],q.after?.match(/^\p{Unified_Ideograph}/u)?.[0]]
      .some(char => char && char !== chars[0]);
  };
  const requiresContext = contextualWriting;
  const preferred = requiresContext ? previous.filter(contextual) : previous;
  if (requiresContext) preferred.sort((a,b) => extensionFirst(a,b) || Number(a.chars.length > 1) - Number(b.chars.length > 1));
  const remaining = requiresContext ? previous.filter(entry=>!contextual(entry)) : [];

  const expectation = limit * .7;
  const target = Math.floor(expectation) + Number(random() < expectation % 1);
  const selected = new Set();
  const keys = new Set();
  function take(candidates, upTo, distinct = true) {
    for (const entry of candidates) {
      if (selected.size >= upTo) break;
      if (selected.has(entry) || (distinct && keys.has(entry.key))) continue;
      keys.add(entry.key);
      selected.add(entry);
    }
  }
  take(current,target);
  take([...preferred,...remaining],limit);
  take(current,limit);
  take(entries,limit,false);
  return shuffle([...selected].map(entry=>entry.question),random);
}

export function scoreRows(rows, bank, mock = true) {
  return bank.sections.map(section => {
    const matches = rows.filter(row => row.sectionId === section.id);
    const points = matches.reduce((sum,row) => sum + row.marks.filter(mark =>
      mark.manual ?? (mark.status === 'correct' || (mock && mark.status === 'review'))
    ).length * section.pointsPerQuestion, 0);
    const possible = matches.reduce((sum,row) => sum + row.marks.length * section.pointsPerQuestion, 0);
    return {id:section.id,title:section.title,points,possible};
  });
}

export function secondsLeft(session, now = Date.now()) {
  return Math.max(0, Math.ceil((session.deadline === null ? session.remaining : session.deadline - now) / 1000));
}

