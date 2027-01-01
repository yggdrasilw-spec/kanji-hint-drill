const common = `
池湖|さんずい|氵|河|1,2,3
住休|にんべん|亻|仮|1,2
打投|てへん|扌|技|1,2,3
紙線|いとへん|糸|経|1,2,3,4,5,6
列利|りっとう|刂|制|7,8
階陽|こざとへん|阝|陸|1,2,3
神社|しめすへん|礻|祖|1,2,3,4
家安|うかんむり|宀|容|1,2,3
花茶|くさかんむり|艹|草|1,2,3
放教|のぶん|攵|故|6,7,8,9
熱点|れっか|灬|然|9,10,11,12
林板|きへん|木|検|1,2,3,4
明時|ひへん|日|晴|1,2,3,4
費買|かい|貝|買|6,7,8,9,10,11,12
軽輪|くるまへん|車|転|1,2,3,4,5,6,7
笛管|たけかんむり|竹|筆|1,2,3,4,5,6
快慣|りっしんべん|忄|情|1,2,3
店庫|まだれ|广|庭|1,2,3
待後|ぎょうにんべん|彳|役|1,2,3
確破|いしへん|石|研|1,2,3,4,5
`;

const grade7 = `
木|松|まつ|公園で拾った□ぼっくりを、工作に使った。
木|板|いた|つくえにする木の□を、紙やすりでみがいた。
木|植|う|春に向けて、花だんに球根を□えた。
木|橋|はし|川にかかる□の上から、魚が見えた。
氵|海|うみ|夏休みに□へ行き、貝がらを拾った。
氵|泳|およ|水よう日にはプールで三百メートル□いだ。
氵|波|なみ|すなのお城が、高い□にくずされた。
氵|浅|あさ|ひざまでしか水につからない□い所を歩いた。
扌|打|う|まつりで大きなたいこを□った。
扌|拾|ひろ|帰り道で□った手ぶくろを、交番へとどけた。
扌|持|も|重いにもつを二人で□って運んだ。
扌|指|ゆび|切ったばかりの草が、手の□にくっついた。
扌|折|お|大切な手紙を□らずにふうとうへ入れた。
糸|紙|かみ|白い□に、町で見つけた花をかいた。
糸|組|く|短い木のぼうを□み合わせて、わくを作った。
糸|線|せん|入口から教室まで、地図に赤い□を引いた。
糸|緑|みどり|雨の後は、庭の草の□があざやかに見えた。
日|晴|は|空が□れたら、校庭で遊ぼう。
日|時|じ|夕方の五□に家に帰った。
日|明|あか|本をよく読めるよう、へやを□るくした。
亻|住|す|いとこは駅のそばに□んでいる。
亻|体|からだ|走る前に、じゅんび運動で□をほぐした。
亻|作|つく|朝、家族と食べるおにぎりを□った。
亻|信|しん|うわさをすぐに□じず、本人に話を聞いた。
⻌|送|おく|遠くにいる友だちへ、たん生日のカードを□った。
⻌|近|ちか|暗くなったので、公園の出口に□づいた。
⻌|速|はや|追い風を受けて、自転車が□く進んだ。
⻌|連|つ|兄が妹を□れて、図書館へ行った。
`;

const grade8 = `
艹|葉|は|秋になると、木の□が赤や黄色にかわる。
艹|茶|ちゃ|つめたいむぎ□をコップにそそいだ。
艹|草|くさ|庭に生えた□を、みんなでぬいた。
⻌|送|おく|父が駅まで車で□ってくれた。
⻌|近|ちか|ほうそうの声が聞こえたので、スピーカーに□づいた。
⻌|速|はや|きょうは向かい風で、いつもほど□く走れなかった。
木|柱|はしら|家の□に、せいがのびた高さのしるしをつけた。
木|板|いた|細い□を二まいならべて、たなを作った。
木|橋|はし|小さな川にかかる□をわたった。
宀|宿|やど|山の□で、あたたかい食事を食べた。
宀|定|さだ|みんなの話を聞いて、集まる時こくを□めた。
宀|客|きゃく|店に来たお□さんに、おじぎをした。
扌|持|も|図書館にかりた本を□って行った。
扌|指|ゆび|両手の□を広げて、十まで数えた。
車|転|ころ|ボールが坂の下まで□がった。
車|軽|かる|空の水とうは、水が入っているときより□くなった。
⻖|階|かい|走らないで、□だんを一だんずつ下りた。
⻖|陽|よう|春の□気で、外で遊ぶ子がふえた。
糸|線|せん|紙のまん中に、まっすぐな□を引いた。
糸|組|くみ|赤いぼうしと白いぼうしの二□に分かれた。
糸|緑|みどり|赤や□の色えんぴつで絵をかいた。
日|晴|は|雨が止んで、午後には空が□れた。
日|時|じ|朝の七□に家を出た。
日|明|あか|戸を開けると、ろう下が□るくなった。
氵|泳|およ|金魚が水そうの中を□いでいる。
氵|波|なみ|小さな□が、すなはまに何度もよせた。
氵|海|うみ|船の上から、広い□を見わたした。
氵|洋|よう|たん生日には、お気に入りの□服を着た。
`;

const radicalNames = {
  木:'きへん',氵:'さんずい',扌:'てへん',糸:'いとへん',日:'ひへん',亻:'にんべん',
  '⻌':'しんにょう',艹:'くさかんむり',宀:'うかんむり',車:'くるまへん','⻖':'こざとへん',
};
const rows = text=>text.trim().split('\n').map(line=>line.split('|'));

function commonRadicalPractice() {
  const records = rows(common);
  return records.flatMap(([pair,name,shape,char,strokeOrder],index)=>{
    // The mock labels 貝 as かいへん because it is on the left; the review pair has 貝 underneath.
    const sourceName = name === 'かい' ? 'かいへん' : name;
    const namedPair = [...pair].join('・');
    const answerExplanation = '「'+namedPair+'」の部首は「'+shape+'」（'+name+'）です。'+(name==='かい' ? '字の左に付くと「かいへん」と呼びます。' : '');
    const fields = {gradeId:'6',sectionId:'radical-pair',practiceOnly:true,explanation:answerExplanation};
    const choices = Array.from({length:3},(_,offset)=>records[(index+1+offset*5)%records.length][1]);
    return [{
      ...fields,id:'k6-review-radical-name-'+sourceName,slotReviewKey:'name/'+sourceName,
      type:'choice-generic',word:namedPair,answer:name,choices:[name,...choices],
      groupInstruction:'二つの漢字に共通する部首の名前を選びましょう。',
    },{
      ...fields,id:'k6-review-radical-shape-'+sourceName,slotReviewKey:'shape/'+sourceName,
      type:'exam-ink',inkKind:'radical',word:namedPair,answer:shape,char,
      indices:strokeOrder.split(',').map(Number),
      groupInstruction:'二つの漢字に共通する部首の形を書きましょう。',
    }];
  });
}

function radicalWritingPractice(grade) {
  return rows(grade === 7 ? grade7 : grade8).map(([radical,answer,reading,sentence])=>{
    const [before,after] = sentence.split('□');
    const name = radicalNames[radical];
    return {
      id:'k'+grade+'-review-radical-writing-'+answer.codePointAt(0).toString(16),
      gradeId:String(grade),sectionId:'radical-writing',practiceOnly:true,
      slotReviewKey:'write/'+radical+'/'+answer,radical,radicalName:name,
      type:'handwriting',answer,reading,before,after,boxes:1,
      groupInstruction:'部首と読みを手がかりに、ことばに入る漢字を一字書きましょう。',
      explanation:'「'+before+answer+after+'」　「'+answer+'」の部首は「'+radical+'」（'+name+'）です。',
    };
  });
}

export function elementaryRadicalReview(grade) {
  return grade === 6 ? commonRadicalPractice() : radicalWritingPractice(grade);
}
