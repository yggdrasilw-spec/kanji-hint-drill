// Broader scope than the 2026 first-session format. The supplemental items are
// printed with the same paper ID but are not part of the timed mock or its score.
const strokeInstructions = {
  '10':'かん字を よく みて、ぜんぶで なんかくか、すうじで かきましょう。',
  '9':'つぎの漢字は全部で何画か、数字で書きましょう。',
  '8':'次の漢字は全部で何画か、数字で書きましょう。',
};
const totals = {
  '10': ['木','田','雨','草','森'],
  '9': ['刀','門','春','海','雲'],
  '8': ['曲','坂','旅','橋','館'],
};
const radicalNames = {
  '8': [['拾','てへん'],['湖','さんずい'],['詩','ごんべん'],['運','しんにょう']],
  '7': [['積','のぎへん'],['銅','かねへん'],['橋','きへん'],['庭','まだれ']],
  '4': [['抵','てへん'],['沈','さんずい'],['訴','ごんべん'],['靴','かわへん']],
  '3': [['摂','てへん'],['漠','さんずい'],['諭','ごんべん'],['鎖','かねへん']],
  'pre2': [['漆','さんずい'],['紳','いとへん'],['酢','とりへん'],['弦','ゆみへん']],
  '2': [['虹','むしへん'],['闇','もんがまえ'],['冥','わかんむり'],['眉','め']],
};
const k7Ids = new Set(['k7-three-kanji-1','k7-three-kanji-2','k7-three-kanji-3','k7-three-kanji-4','k7-three-kanji-5']);
const k5Ids = new Set(['k5-correction-1','k5-correction-2','k5-correction-3','k5-correction-4','k5-correction-5']);
const k9EndingIds = new Set(['k9-stroke-ending-1','k9-stroke-ending-2','k9-stroke-ending-3','k9-stroke-ending-4','k9-stroke-ending-5','k9-stroke-ending-6','k9-stroke-ending-7','k9-stroke-ending-8']);
const read = ([target,answer,before,after,acceptedReadings]) => ({type:'reading-choice',target,answer,before,after,acceptedReadings});
const write = ([word,answer]) => ({type:'handwriting',word,answer,boxes:[...answer].length});
const classic = [
  ['庵','いおり','日暮れて行く人まれなり。童、傘を差して','に至る。',['いお']],
  ['簾','すだれ','楼閣の','を上げて、遠き山を見る。'],
  ['灯籠','とうろう','橋のたもとに','あり。行く人、火を頼りに往来す。'],
].map(read);
const alternate = [
  ['「鹽」を、今の常用漢字の字体で書きなさい。','塩'],
  ['「交叉」を、同じ意味の常用漢字だけで書きなさい。','交差'],
  ['「舊」を、今の常用漢字の字体で書きなさい。','旧'],
].map(write);

function nameItems(pairs) {
  return pairs.map(([word,answer],i)=>({type:'choice-generic',word,answer,choices:[...new Set(pairs.map(pair=>pair[1]))],id:'radical-name-'+i}));
}
export async function supplementaryMock(grade,bank,baseItems) {
  const outline = [], items = [];
  const add = (key,title,instruction,questions) => {
    if (!questions.length) throw Error('補足に設問がありません: '+key);
    const id = 'extra-'+key;
    outline.push({id,title,instruction,sectionNo:outline.length+1,supplement:true,
      mockCount:questions.length,parts:1,pointsPerQuestion:0});
    items.push(...questions.map((q,i)=>({...q,id:id+'-'+(q.id || i+1),sectionId:id})));
  };
  if (totals[grade]) {
    const picks = totals[grade].map(char=>bank.questions.find(q=>q.type==='stroke-order'&&q.subtype==='total-strokes'&&q.char===char));
    if (picks.some(q=>!q)) throw Error('総画数の設問が不足しています');
    add('total','総画数',strokeInstructions[grade],picks);
  }
  if (grade==='9' && !baseItems.some(q=>q.sectionId==='stroke-ending')) {
    const endings = bank.questions.filter(q=>k9EndingIds.has(q.id));
    add('ending','とめ・はね','丸のところに、線の終わりを書き足しましょう。',
      ['とめ','はね'].map(kind=>endings.find(q=>q.answer===kind)).filter(Boolean));
  }
  if (grade==='7') add('three-kanji','三字熟語','カタカナに当てはまる漢字一字を書きましょう。',bank.questions.filter(q=>k7Ids.has(q.id)));
  if (grade==='5') add('correction','誤字訂正','文中の誤った漢字と、正しい漢字を一字ずつ書きましょう。',bank.questions.filter(q=>k5Ids.has(q.id)));
  if (['pre2','2'].includes(grade)) {
    const practice = grade==='pre2' ? await import('../kanken-pre2/practice.mjs') : await import('../kanken2/practice.mjs');
    add('radical','部首の形','示された漢字の部首の形を選び、記号で答えましょう。',practice.practiceItems.filter(q=>q.sectionId==='radical-pair').slice(0,5));
  }
  if (radicalNames[grade]) add('radical-name','部首名','示された漢字の部首の名前を選び、記号で答えましょう。',nameItems(radicalNames[grade]));
  if (grade==='pre1') {
    const {practiceItems} = await import('../kanken-pre1/questions.mjs');
    add('jukujikun','熟字訓・当て字','傍線部の読みを、ひらがなで書きなさい。',practiceItems.filter(q=>q.sectionId==='jukujikun').slice(0,8));
    add('forms','別の表記・旧字体','示された指示に従って漢字で書きなさい。',alternate);
    add('classic','古典調の文章','教材用の短い古典調の例文です。傍線部の読みを、ひらがなで書きなさい。',classic);
  }
  return {sections:outline,items};
}
export function elementaryOnlineSupplement(grade,bank) {
  const sections = [], questions = [];
  const add = (key,title,instruction,rows) => {
    if (!rows.length) return;
    const id = 'assessment-'+key;
    sections.push({id,title,instruction,sectionNo:sections.length+1,mockCount:rows.length,parts:1,pointsPerQuestion:1});
    questions.push(...rows.map((q,index)=>({...q,sourceId:q.id,id:id+'-'+(q.id||index),sectionId:id,
      retired:false,examLegacy:false,examOnly:true})));
  };
  const active = bank.questions.filter(q=>!q.retired&&!q.examLegacy);
  if (totals[grade]) add('total','総画数',strokeInstructions[grade],totals[grade].map(char=>active.find(q=>
    q.type==='stroke-order'&&q.subtype==='total-strokes'&&q.char===char)).filter(Boolean));
  if (grade==='7') add('three-kanji','三字熟語','カタカナに当てはまる漢字一字を書きましょう。',active.filter(q=>k7Ids.has(q.id)));
  if (grade==='5') add('correction','誤字訂正','誤った字を選び、正しい漢字を一字書きましょう。',active.filter(q=>k5Ids.has(q.id)));
  if (['7','8'].includes(grade)) add('radical-name','部首名','示された漢字の部首名を選びましょう。',nameItems(radicalNames[grade]));
  return {sections,questions};
}
