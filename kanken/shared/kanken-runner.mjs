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
  const sections = [{...active[0],mockCount:22},...active.slice(1,3),{...ending,mockCount:4},...active.slice(3)];
  return sections.map((section,index) => ({...section,sectionNo:index + 1}));
}

export function mockQuestions(bank, random = Math.random, format) {
  const usedWriting = new Set();
  return examSections(bank,format).flatMap(section => {
    const pool = bank.questions.filter(q => q.sectionId === section.id && !q.practiceOnly && !q.retired && !q.examLegacy);
    const items = section.module === 'stroke-order' ? weightedStrokeSample(pool, random) : shuffle(pool, random);
    if (section.id === 'stroke-ending') return ['とめ','はね'].flatMap(label => items.filter(q => q.answer === label).slice(0,2));
    if (section.id === 'compound' && (bank.kankenGrade === 5 || bank.kankenGrade === 6)) {
      const groups = Map.groupBy(items.filter(q => q.examGroup),q => q.examGroup);
      if (groups.size) return shuffle([...groups.values()],random).slice(0,bank.kankenGrade === 6 ? 2 : 1).flat();
    }
    if (section.id === 'stroke-pair' && bank.kankenGrade === 7) {
      const used = new Set();
      return items.filter(q => {
        if (q.items.some(part => used.has(part.char))) return false;
        q.items.forEach(part => used.add(part.char));
        return true;
      }).slice(0,section.mockCount);
    }
    if (bank.kankenGrade < 10) {
      const sampleFrom = (candidates,count) => {
        const emphasis = candidates.filter(q => q.focusGrade === bank.schoolGrade);
        const other = candidates.filter(q => q.focusGrade !== bank.schoolGrade);
        const limit = Math.ceil(count * .8);
        return uniqueTargets([...emphasis.slice(0,limit),...other,...emphasis.slice(limit)]).slice(0,count);
      };
      if (section.id === 'sentence-writing' && bank.kankenGrade <= 6) {
        const single = sampleFrom(items.filter(q => q.boxes === 1),10);
        const triple = sampleFrom(items.filter(q => q.boxes === 3),bank.kankenGrade === 5 ? 1 : 0);
        const double = sampleFrom(items.filter(q => q.boxes === 2),10-triple.length);
        if (single.length+double.length+triple.length === section.mockCount) return shuffle([...single,...double,...triple],random);
      }
      const sample = section.id === 'relations' ? ['対義語','類義語'].flatMap(kind =>
        sampleFrom(items.filter(q => q.sampleGroup === kind),section.mockCount / 2)) :
        sampleFrom(items,section.mockCount);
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

export function practiceQuestions(pool, limit) {
  const items = shuffle(pool);
  if (!Number.isFinite(limit)) return items;
  const varied = uniqueTargets(items);
  const picked = new Set(varied);
  return [...varied, ...items.filter(q => !picked.has(q))].slice(0, limit);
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

