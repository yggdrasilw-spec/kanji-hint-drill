// Grade-owned authored supplement. Stable IDs carry the item kind and term.
import {expandGradeSixMockQuestions} from './kanken6-mock-questions.mjs';
import {reviseElementaryContextReadings} from './elementary-context-reading-revision.mjs';
import {reviseElementaryWriting} from './elementary-writing-revision.mjs';
import {revisedElementaryHomophones} from './elementary-homophone-revision.mjs?v=elementary-context-reading';

const sound = [
  ["沿道","えん・どう","音・音"],
  ["探検","たん・けん","音・音"],
  ["紅茶","こう・ちゃ","音・音"],
  ["権利","けん・り","音・音"],
  ["拡大","かく・だい","音・音"],
  ["窓辺","まど・べ","訓・訓"],
  ["砂場","すな・ば","訓・訓"],
  ["干潮","かん・ちょう","音・音"],
  ["両手","りょう・て","音・訓"],
  ["洋梨","よう・なし","音・訓"],
  ["熟語","じゅく・ご","音・音"],
  ["寒暖","かん・だん","音・音"],
  ["洗顔","せん・がん","音・音"],
  ["道草","みち・くさ","訓・訓"],
  ["指先","ゆび・さき","訓・訓"],
  ["手帳","て・ちょう","訓・音"],
  ["座席","ざ・せき","音・音"],
  ["糖分","とう・ぶん","音・音"],
  ["派手","は・で","音・訓"],
  ["楽屋","がく・や","音・訓"]
];

const opp5 = [
  ["入院","退院","退","たい"],
  ["放出（外へ出すこと）","吸収","収","しゅう"],
  ["乗車","下車","車","しゃ"],
  ["複雑","単純","純","じゅん"],
  ["老年","幼年","幼","よう"],
  ["開幕","閉幕","幕","まく"],
  ["入隊","除隊","除","じょ"],
  ["開戦","終戦","戦","せん"],
  ["表地","裏地","裏","うら"],
  ["善意","悪意","悪","あく"],
  ["上限","下限","下","か"],
  ["拡大","縮小","縮","しゅく"],
  ["難解","平易","易","い"],
  ["軽傷","重傷","重","じゅう"],
  ["出席","欠席","欠","けつ"],
  ["先発","後発","後","こう"],
  ["外出","在宅","宅","たく"],
  ["有事","平時","平","へい"],
  ["入港","出港","出","しゅっ"]
];

const syn5 = [
  ["秘密","内密","内","ない"],
  ["住居","住宅","宅","たく"],
  ["来訪","訪問","問","もん"],
  ["熟練","習熟","習","しゅう"],
  ["運転（乗り物を動かすこと）","操縦","操","そう"],
  ["見当（分からないことを根拠からおしはかること）","推測","推","すい"],
  ["疑問","疑義","義","ぎ"],
  ["集合（ばらばらの力を一か所に集めること）","結集","結","けっ"],
  ["用心","警戒","警","けい"],
  ["故郷","郷里","里","り"],
  ["尊敬","敬意","意","い"],
  ["死去","他界","界","かい"],
  ["天気","天候","候","こう"],
  ["議論（目的を決め、意見を出し合って話し合うこと）","討論","討","とう"],
  ["次の日","翌日","翌","よく"],
  ["受けこたえ（よびかけに応じること）","返答","答","とう"],
  ["手紙","書簡","簡","かん"],
  ["くり返し","反復","復","ふく"],
  ["破損","損傷","傷","しょう"]
];

const opp6 = [
  ["増量","減量","減","げん"],
  ["有効","無効","無","む"],
  ["利益","損失","損","そん"],
  ["故意（わざとすること）","過失","過","か"],
  ["複数","単数","単","たん"],
  ["内向","外向","外","がい"],
  ["続行","中止","止","し"],
  ["自動","手動","手","しゅ"],
  ["固定","可動","動","どう"],
  ["順風","逆風","逆","ぎゃく"],
  ["未完","完成","成","せい"],
  ["上流","下流","流","りゅう"],
  ["外面","内面","内","ない"],
  ["昼間","夜間","夜","や"],
  ["高温","低温","低","てい"],
  ["有形","無形","形","けい"],
  ["明色","暗色","暗","あん"]
];

const syn6 = [
  ["資産","財産","財","ざい"],
  ["技能（身につけた作業の力）","技術","術","じゅつ"],
  ["調査（いつもとちがう点がないか調べること）","検査","検","けん"],
  ["以前（今より前）","過去","過","か"],
  ["復旧（こわれた設備が前のように使えること）","回復","回","かい"],
  ["速度","速力","力","りょく"],
  ["全体","全部","部","ぶ"],
  ["選定（候補の中から決めること）","決定","決","けっ"],
  ["様式（ものごとの決まったかたち）","形式","形","けい"],
  ["注意（ある物に気を向けること）","注目","目","もく"],
  ["動機（行動を起こすわけ）","理由","理","り"],
  ["出発（乗り物が動き始めること）","発進","進","しん"],
  ["開始（仕事を始めること）","着手","着","ちゃく"],
  ["停止（作業をいったん止めること）","中断","断","だん"],
  ["正解（問題を正しく解いたときの結果）","正答","答","とう"],
  ["予測（事実や数字をもとに先を考えること）","予想","想","そう"],
  ["希望","願望","願","がん"],
  ["見学（授業のようすを見に行くこと）","参観","参","さん"]
];

const homo8 = [
  ["い","意","みんなの前で自分の□見を言った。","医","かぜをひいたので、□者にみてもらった。"],
  ["せい","整","机の上にある物を□理した。","正","学校の表の入り口である□門で、先生と会った。"],
  ["そう","送","市の運動会のようすを放□する。","走","野球で、前の□者が次のるいに進んだ。"],
  ["たい","体","長く走れるように、□力をつける。","対","□話を重ねて、おたがいの考えを知った。"],
  ["とう","等","ケーキを四□分にする。","豆","□ふを入れたみそしるを作る。"],
  ["と","都","人口の多い□市を地図で調べる。","図","□書室で本を借りる。"],
  ["か","化","むかしの貝の□石を見た。","科","学校で学ぶ教□の中では、算数が好きだ。"],
  ["きゅう","急","□行の電車でとなり町へ行く。","球","秋に花の□根を庭にうえた。"],
  ["き","期","一学□の目標を紙に書く。","起","先生の合図で全員が□立した。"],
  ["し","詩","短い言葉で気もちを表した□を読む。","紙","プリントの□面を二つに分ける。"],
  ["しん","真","聞いた話が□実かどうかをたしかめる。","新","朝、□聞で天気を調べる。"],
  ["てい","定","明日の予□を手帳に書く。","庭","校□のすみで花を育てる。"],
  ["はん","反","その意見に□対したわけを話した。","半","大きな紙を□分に折る。"],
  ["しょう","消","火事がおき、□火するために水を使った。","商","むかしの□業について本で調べる。"],
  ["ほう","放","休日は校庭を開□している。","方","地図を見て進む□角を決める。"],
  ["じ","事","橋の工□が来週始まる。","字","小さな文□までよく見える。"],
  ["よう","洋","青い□服をえらんだ。","用","帰り道に□事をすませる。"],
  ["どう","童","むかしの□話を読み聞かせてもらった。","動","手の□作で合図を出す。"],
  ["しゅ","首","日本の□都を地図でさがす。","手","好きな歌□の歌を聞く。"],
  ["こう","港","空□で飛行機を見た。","幸","家族の□福をねがう。"],
  ["さん","山","登□の前に水を用意する。","算","□数の時間に長さをはかる。"],
  ["かん","館","旅□の食事を楽しみにする。","寒","北から強い□気が流れこむ。"],
  ["じゅう","重","月に一回、体□をはかる。","住","□所を聞いて、おたよりを出す。"],
  ["だい","代","この道具が使われた時□を調べる。","題","新しい遊びが話□になった。"]
];

const kana9 = [
  ["今週","こ_しゅう","ん"],
  ["台風","た_ふう","い"],
  ["気分","きぶ_","ん"],
  ["公園","こ_えん","う"],
  ["森林","し_りん","ん"],
  ["野原","の_ら","は"]
];

const kana10 = [
  ["玉入れ","たまい_","れ"],
  ["雨水","あまみ_","ず"],
  ["中火","ちゅ_び","う"],
  ["白玉","しら_ま","た"],
  ["青竹","あおた_","け"],
  ["草木","くさ_","き"],
  ["夕日","ゆ_ひ","う"],
  ["大雨","おおあ_","め"],
  ["足音","あしお_","と"],
  ["手本","てほ_","ん"],
  ["早口","はやく_","ち"],
  ["月見","つき_","み"]
];

const choice9 = [
  ["近道","近","ちか","返"],
  ["親子","親","おや","新"],
  ["本店","店","てん","点"],
  ["青い","青","あお","春"],
  ["南風","南","みなみ","東"],
  ["昼前","昼","ひる","夜"],
  ["分ける","分","わ","刀"],
  ["黄色","黄","き","光"],
  ["毎朝","毎","まい","海"],
  ["広場","広","ひろ","原"],
  ["夜道","夜","よ","夕"],
  ["赤字","赤","あか","白"],
  ["話し声","話","はな","語"],
  ["古本","古","ふる","台"],
  ["冬空","冬","ふゆ","夏"],
  ["合計","合","ごう","会"]
];

const stroke9 = [
  ["子","2","はね"],
  ["村","6","はね"]
];

const chars = text => [...new Set(text.match(/\p{Unified_Ideograph}/gu) || [])];
const scope = (text,bank,curriculum) => chars(text).every(c=>curriculum.glyphs[c]?.grade<=bank.schoolGrade);
const targetFocus = (text,bank,curriculum) => chars(text).filter(c=>curriculum.glyphs[c]?.grade===bank.schoolGrade).length;
const foundWord = (q,section) => section==='sound-pair' ? q.word?.split('（')[0] : q.word;

function soundQuestions(bank,curriculum) {
  const old = new Set(bank.questions.filter(q=>q.sectionId==='sound-pair' && !q.retired).map(q=>foundWord(q,'sound-pair')));
  return sound.flatMap(([word,referenceReading,answer])=>{
    if(old.has(word)||!scope(word,bank,curriculum)) return [];
    const hits=targetFocus(word,bank,curriculum);
    return [{id:'k5-final-sound-'+word,sectionId:'sound-pair',type:'choice-generic',word,referenceReading,answer,
      choices:['音・音','音・訓','訓・音','訓・訓'],targetChars:chars(word),
      examOnly:true,mockDedicated:true,mockFocus:hits/chars(word).length,
      focusGrade:Math.max(...chars(word).map(c=>curriculum.glyphs[c].grade))}];
  });
}

function relationQuestions(bank,curriculum) {
  const grade=bank.kankenGrade;
  return [['対義語',grade===5 ? opp5 : opp6,'opp'],['類義語',grade===5 ? syn5 : syn6,'syn']].flatMap(([sampleGroup,rows,tag])=>
    rows.flatMap(([cue,word,answer,reading])=>{
      const index=word.indexOf(answer);
      if(index<0||index!==word.lastIndexOf(answer)||(sampleGroup+cue).includes(answer)||!scope(cue+word,bank,curriculum)) return [];
      return [{id:'k'+grade+'-final-relation-'+tag+'-'+word,sectionId:'relations',type:'handwriting',
        cue:sampleGroup+'　'+cue,before:word.slice(0,index),after:word.slice(index+answer.length),answer,reading,boxes:1,
        sampleGroup,targetChars:chars(cue+word),examOnly:true,
        mockFocus:targetFocus(answer,bank,curriculum),focusGrade:curriculum.glyphs[answer].grade}];
    }));
}

function homophoneQuestions(bank,curriculum) {
  return homo8.flatMap(([reading,a,first,b,second])=>{
    if(!scope(a+first+b+second,bank,curriculum) || [first,second].some(s=>s.includes(a)||s.includes(b))) return [];
    const items=[[a,first],[b,second]].map(([answer,template])=>{
      const [before,after]=template.split('□');
      return {type:'handwriting',answer,reading,before,after,boxes:1};
    });
    return [{id:'k8-final-homophone-'+a+b,sectionId:'homophone',type:'group',items,targetChars:chars(a+first+b+second),
      examOnly:true,focusGrade:Math.max(curriculum.glyphs[a].grade,curriculum.glyphs[b].grade)}];
  });
}

function kanaQuestions(bank,curriculum) {
  const grade=bank.kankenGrade;
  const sectionId=grade===9?'kana-fill':'sec5-fill';
  const existing=new Set(bank.questions.filter(q=>q.sectionId===sectionId&&q.examOnly).map(q=>q.word));
  return (grade===9 ? kana9 : kana10).flatMap(([word,template,answer])=>{
    if(existing.has(word)||!scope(word,bank,curriculum)) return [];
    const [before,after]=template.split('_');
    return [{id:'k'+grade+'-final-kana-'+word,sectionId,type:'group',examOnly:true,contextKind:'kana',
      word,context:[before,{slot:0},after],items:[{type:'reading-choice',subtype:'single-kana',answer}],targetChars:chars(word)}];
  });
}

function choiceQuestions(bank,curriculum) {
  return choice9.flatMap(([word,answer,target,distractor])=>{
    const index=word.indexOf(answer);
    if(index<0||index!==word.lastIndexOf(answer)||!scope(word+distractor,bank,curriculum)) return [];
    const before=word.slice(0,index),after=word.slice(index+answer.length);
    return [{id:'k9-final-choice-'+word,sectionId:'kanji-choice',type:'choice-generic',target,answer,
      before,after,choices:[answer,distractor],choiceContext:{before,after},
      examOnly:true,targetChars:chars(word+distractor),focusGrade:curriculum.glyphs[answer].grade}];
  });
}

function endingQuestions(bank,curriculum) {
  return stroke9.filter(([char,stroke])=>scope(char,bank,curriculum)&&curriculum.glyphs[char].paths[Number(stroke)-1])
    .map(([char,stroke,answer])=>({id:'k9-final-ending-'+char+'-'+stroke,sectionId:'stroke-ending',
      type:'exam-ink',inkKind:'ending',char,stroke:Number(stroke),answer,examOnly:true,
      targetChars:[char],focusGrade:curriculum.glyphs[char].grade}));
}

export function expandFinalQuestions(bank,curriculum) {
  const grade=bank.kankenGrade;
  const relations=grade===5||grade===6 ? relationQuestions(bank,curriculum) : [];
  const homophones=grade===8 ? homophoneQuestions(bank,curriculum) : [];
  const additions = [...relations,...homophones];
  if(grade===5) additions.push(...soundQuestions(bank,curriculum));
  if(grade===9||grade===10) additions.push(...kanaQuestions(bank,curriculum));
  if(grade===9) additions.push(...choiceQuestions(bank,curriculum),...endingQuestions(bank,curriculum));
  // Keep every old ID addressable by saved papers and review. New mocks use
  // the grade-owned relation or homophone list once it has full depth.
  const retireFromDraw = new Set();
  if (['対義語','類義語'].every(kind=>new Set(relations.filter(q=>q.sampleGroup===kind).map(q=>q.reading)).size>=15)) {
    retireFromDraw.add('relations');
  }
  if (homophones.length>=15) retireFromDraw.add('homophone');
  const questions = bank.questions.map(q=>retireFromDraw.has(q.sectionId) ? {...q,practiceOnly:true} : q);
  return reviseElementaryContextReadings(reviseElementaryWriting(revisedElementaryHomophones(
    expandGradeSixMockQuestions({...bank,questions:[...questions,...additions]},curriculum),curriculum)));
}
