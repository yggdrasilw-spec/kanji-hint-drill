import {practiceTargets} from './kanken-practice-content.mjs';

// Each member was matched to the association's radical index and to the
// catalog's positioned KanjiVG form. Use the catalog art after scoring only.
export const radicalEvidence = [
  ["tree","木","きへん","株模","https://www.kanjipedia.jp/sakuin/bushu/detail/4/75"],
  ["water","氵","さんずい","洗潮","https://www.kanjipedia.jp/sakuin/bushu/detail/4/85"],
  ["hand","扌","てへん","探操","https://www.kanjipedia.jp/sakuin/bushu/detail/4/64"],
  ["thread","糸","いとへん","純縮","https://www.kanjipedia.jp/sakuin/bushu/detail/6/120"],
  ["person","亻","にんべん","値優","https://www.kanjipedia.jp/sakuin/bushu/detail/2/9"],
  ["walk","⻌","しんにょう","退","https://www.kanjipedia.jp/sakuin/bushu/detail/7/162"],
  ["roof","宀","うかんむり","宇宝","https://www.kanjipedia.jp/sakuin/bushu/detail/3/39"],
  ["mound","阝","こざとへん","降障","https://www.kanjipedia.jp/sakuin/bushu/detail/8/170"],
  ["speech","言","ごんべん","誤討","https://www.kanjipedia.jp/sakuin/bushu/detail/7/149"],
  ["heart-bottom","心","こころ","忠忘","https://www.kanjipedia.jp/sakuin/bushu/detail/4/61"],
  ["gold","金","かねへん","針鋼","https://www.kanjipedia.jp/sakuin/bushu/detail/8/167"],
  ["knife","刂","りっとう","割劇","https://www.kanjipedia.jp/sakuin/bushu/detail/2/18"],
  ["bamboo","竹","たけかんむり","筋策","https://www.kanjipedia.jp/sakuin/bushu/detail/6/118"]
];

const writingContexts = [
  ['日がのぼると 東の空が [明]るくなり、鳥の声が [聞]こえた。','あか','き'],
  ['たん生日に [友]だちから [手]がみが とどいた。','とも','て'],
  ['[泳]いだあとで、水を [飲]んで 休んだ。','およ','の'],
  ['[寒]い朝は、あたたかいお湯で [顔]を あらう。','さむ','かお'],
  ['[朝]早く 起きて、[畑]に 水を やった。','あさ','はたけ'],
  ['池で [氷]がとけ、水が [流]れ出した。','こおり','なが'],
  ['近くの [港]から [船]に 乗った。','みなと','ふね'],
  ['林で [落]ちた [葉]を ひろう。','お','は'],
  ['来月の [旅]のために [地]図を 用意した。','たび','ち'],
  ['[短]い文を、声に出して [読]んだ。','みじか','よ'],
  ['赤い [実]を 小さな [箱]に 入れる。','み','はこ'],
  ['水たまりに [太]い 木のえだが [落]ちた。','ふと','お'],
  ['[坂]の上で [息]を ととのえた。','さか','いき'],
  ['[銀]色の [丸]い ボタンを えらぶ。','ぎん','まる'],
  ['[神]社の前で、祭りの [笛]が ひびいた。','じん','ふえ'],
  ['雨がやみ、外で [遊]ぶ [子]どもが ふえた。','あそ','こ'],
  ['[歯]をみがいたあとで、口の中を [水]ですすぐ。','は','みず'],
  ['二人で [荷]物を [運]んだ。','に','はこ'],
  ['[暑]い日は、木のかげで [休]もう。','あつ','やす'],
  ['[植]木ばちに [土]を 入れた。','うえ','つち'],
  ['[鉄]で作られた [橋]を わたった。','てつ','はし'],
  ['[黒]い鳥が [横]に とんだ。','くろ','よこ'],
  ['遠くの [山]から [炭]を 運ぶ。','やま','すみ'],
  ['[祭]りの日に、広場で [太]こを たたく。','まつ','たい']
];

const lowerSound = [
  ['身分','み・ぶん','訓・音'],['本音','ほん・ね','音・訓'],
  ['手順','て・じゅん','訓・音'],['目安','め・やす','訓・訓'],
  ['夕立','ゆう・だち','訓・訓'],['見事','み・ごと','訓・訓'],
  ['悪寒','お・かん','音・音'],['役目','やく・め','音・訓']
];
const lowerHomophone = [
  ['かん','観','人によって人生□は異なる。','感','強い光で目の□覚が変わる。'],
  ['し','史','昔の役所の記録を□料として読む。','使','部屋を□用する前に予約した。'],
  ['せい','精','測定の□度を上げる。','制','新しい□度をもうける。'],
  ['しょう','象','その地いきの印□を話す。','賞','入選者に□状をわたす。'],
  ['き','規','会場の□模を調べる。','季','□節ごとに花の種類が変わる。'],
  ['ほう','放','試合を生□送で見る。','法','別の方□で解く。'],
  ['けん','県','まず□内の交通を調べる。','研','水のよごれを□究する。'],
  ['えい','営','家族で店の□業時間を決めた。','英','□語で日記を書く。'],
  ['か','科','好きな□目について話す。','家','一か月の□計を見直す。'],
  ['たい','対','暑さへの□策を立てる。','体','朝に□温をはかる。'],
  ['ぶ','部','外れた□品をつけ直す。','武','□道の試合を見に行く。']
];

function writingBank(curriculum) {
  return writingContexts.flatMap(([template,...readings],i) => {
    const fields = template.split(/\[([^\]]+)\]/u);
    const chars = [...new Set(fields.join('').match(/\p{Unified_Ideograph}/gu))];
    if (chars.some(char=>!(curriculum.glyphs[char]?.grade<=3))) return [];
    return [{
      id:'k8-mock-expansion-writing-'+(i+1),sectionId:'sentence-writing',targetChars:chars,type:'group',examOnly:true,
      contextKind:'writing',context:fields.map((text,i)=>i%2 ? {slot:(i-1)/2} : text),
      items:readings.map((reading,i)=>({type:'handwriting',answer:fields[2*i+1],reading,before:'',after:'',boxes:1}))
    }];
  });
}

function radicalBank() {
  return radicalEvidence.flatMap(([form,shape,label,chars],i) => {
    const alternatives = [...radicalEvidence.slice(i+1),...radicalEvidence.slice(0,i)].slice(0,5);
    return [...chars].map(char=>({
      id:'k5-mock-expansion-radical-'+char,sectionId:'radical-pair',targetChars:[char],type:'group',target:char,
      radicalAnswerForm:form,practiceDedicated:true,
      items:[
        {type:'choice-generic',word:char+' の部首',answer:shape,choices:[shape,...alternatives.map(row=>row[1])]},
        {type:'choice-generic',word:char+' の部首名',answer:label,choices:[label,...alternatives.map(row=>row[2])]}
      ]
    }));
  });
}

export function dedicatedPracticePool(pool) {
  return pool.some(q=>q.practiceDedicated) ? pool.filter(q=>q.practiceDedicated || q.ownerGrade) : pool;
}

const gradeSixHomophoneParts = [
  {answer:'製',before:'手',after:'のクッキーを友だちに分けた。'},
  {answer:'静',before:'台の上で物体がしばらく',after:'止している。'},
  {answer:'清',before:'山あいの',after:'流でアユが泳ぐ。'}
].map(part=>({...part,type:'handwriting',reading:'セイ',boxes:1}));
const gradeSixHomophoneTriple = {
  id:'k6-mock-expansion-homophone-sei',sectionId:'homophone',type:'group',examOnly:true,
  groupKey:'せい',focusGrade:5,items:gradeSixHomophoneParts,
  targetChars:[...new Set(gradeSixHomophoneParts.flatMap(
    ({before,answer,after})=> (before+answer+after).match(/\p{Unified_Ideograph}/gu)
  ))]
};

export function expandMockBank(bank,curriculum) {
  if (bank.kankenGrade === 6) return {...bank,questions:[...bank.questions,gradeSixHomophoneTriple]};
  if (bank.kankenGrade === 8) {
    const questions = [...bank.questions,...writingBank(curriculum)].map(q=>{
      if (q.sectionId!=='sentence-writing' || !q.examOnly) return q;
      const answers=q.items.map(p=>p.answer);
      return {...q,mockFocus:answers.filter(c=>curriculum.glyphs[c]?.grade===3).length/answers.length};
    });
    return {...bank,questions};
  }
  if (bank.kankenGrade !== 5) return bank;

  const additions = bank.questions.filter(q=>q.practiceExtension && ['sound-pair','homophone'].includes(q.sectionId)).map(q=>{
    const question = {...q,id:q.id.replace('practice-expansion','mock-expansion'),practiceOnly:false,examOnly:true,mockDedicated:true};
    if (question.sectionId === 'sound-pair') {
      const [word,reading] = q.word.slice(0,-1).split('（');
      question.word = word;
      question.referenceReading = reading;
    }
    return question;
  });
  const scope = text=>[...(text.match(/\p{Unified_Ideograph}/gu)||[])].every(c=>curriculum.glyphs[c]?.grade<=6);
  for (const [word,reading,answer] of lowerSound) {
    if (!scope(word) || additions.some(q=>q.word===word)) continue;
    additions.push({id:'k5-mock-expansion-sound-'+word,sectionId:'sound-pair',type:'choice-generic',
      word,referenceReading:reading,answer,choices:['音・音','音・訓','訓・音','訓・訓'],
      targetChars:[...word],practiceDedicated:true,mockDedicated:true});
  }
  for (const [reading,a,first,b,second] of lowerHomophone) {
    if (!scope(a+first+b+second)) continue;
    const items = [[a,first],[b,second]].map(([answer,template])=>{
      const [before,after] = template.split('□');
      return {type:'handwriting',answer,reading,before,after,boxes:1};
    });
    additions.push({id:'k5-mock-expansion-homophone-'+a+b,sectionId:'homophone',type:'group',
      items,targetChars:[...new Set((a+first+b+second).match(/\p{Unified_Ideograph}/gu))],practiceDedicated:true,mockDedicated:true});
  }
  const questions = [...bank.questions,...radicalBank(),...additions].map(question=>{
    const targets = practiceTargets(question);
    const hits = targets.filter(char=>curriculum.glyphs[char]?.grade===bank.schoolGrade).length;
    const reviewedPractice = question.practiceExtension && ['sound-pair','homophone'].includes(question.sectionId);
    return {...question,mockFocus:targets.length ? hits/targets.length : 0,
      practiceDedicated:question.practiceDedicated || reviewedPractice};
  });
  return {...bank,questions};
}
