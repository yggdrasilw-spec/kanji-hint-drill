import {structureOptions} from './grade4-mock-build.mjs?v=practice-formats-1';

const structure = `
救護|0|「救」と「護」は、どちらも困っている人を助け守ることを表します。
保護|0|「保」と「護」は、どちらも大切に守ることを表します。
多少|1|「多い」と「少ない」が、量の対になっています。
前後|1|「前」と「後」が、位置や順序の対になっています。
小川|2|「小」が「川」を説明し、小さな川を表しています。
名曲|2|「名」が「曲」を説明し、すぐれて名高い曲を表しています。
帰国|3|国に帰ることなので、「国」は帰る先を表します。
調味|3|味を調えることなので、「味」は「調」の目的語です。
無声|4|「無」が「声」を打ち消し、声がないことを表します。
未完|4|「未」が「完」を打ち消し、まだ完成していないことを表します。
調整|0|「調」と「整」は、どちらも状態を整えることを表します。
競争|0|「競」と「争」は、どちらも勝とうとして張り合うことを表します。
有無|1|有ることと無いことが、対になっています。
東西|1|東と西が、方角の対になっています。
細道|2|「細」が「道」を説明し、幅のせまい道を表します。
急用|2|「急」が「用」を説明し、急いで済ませる用事を表します。
作文|3|文を作ることなので、「文」は「作」の目的語です。
造園|3|庭園を造ることなので、「園」は「造」の目的語です。
不満|4|「不」が「満」を打ち消し、満ち足りていないことを表します。
未読|4|「未」が「読」を打ち消し、まだ読んでいないことを表します。
`;

const radicals = `
塔|土|32|合口艹|つちへん。左にある土が部首です。
峠|山|46|上下一|やまへん。左にある山が部首です。
寝|宀|40|冖爿又|うかんむり。上からおおう宀が部首です。
幅|巾|50|一田口|はばへん。左にある巾が部首です。
所|戸|63|斤尸一|と。左にある戸が部首です。
抱|扌|64|包勹己|てへん。左から手の動きを表します。
雲|雨|173|云二厶|あめかんむり。上にある雨が部首です。
沈|氵|85|冫儿冖|さんずい。左にある三画の形です。
踊|足|157|甬用口|あしへん。左にある足が部首です。
婚|女|38|氏日口|おんなへん。左にある女が部首です。
壁|土|32|辛士口|つち。下にある土が部首です。
峰|山|46|又一土|やまへん。左にある山が部首です。
宗|宀|40|示冖二|うかんむり。上に点が付く宀が部首です。
帽|巾|50|冒目日|はばへん。左にある巾が部首です。
殿|殳|79|尸又几|るまた。右にある殳が部首です。
押|扌|64|甲田丨|てへん。左にある扌が部首です。
恐|心|61|工凡几|こころ。下にある心が部首です。
汚|氵|85|冫于一|さんずい。左にある氵が部首です。
煮|灬|86|者日土|れっか。下の四つの点は火が変化した形です。
侵|亻|9|彐冖又|にんべん。左にある亻が部首です。
`;

const relations = `
黒字|□字|赤|あか|あかじ|収入が支出を上回ることと、下回ること。
有料|□料|無|む|むりょう|料金を払う必要があることと、料金がかからないこと。
共通|□別|個|こ|こべつ|いくつかに同じ条件が当てはまることと、一つずつ異なる扱いをすること。
前半|□半|後|こう|こうはん|二つに分けたとき、前に当たる部分と後ろに当たる部分。
最大|最□|小|しょう|さいしょう|最も大きいことと、最も小さいこと。
用心|□重|慎|しん|しんちょう|危険や失敗をさけるため、よく気をつけること。
絵図|図□|面|めん|ずめん|建物や場所の形などを図に示したものという点で意味が近い。
中断|中□|止|し|ちゅうし|行っている途中で止めるという使い方で意味が近い。
選定|選□|出|しゅつ|せんしゅつ|候補の中から人を選ぶという点で意味が近い。
手入れ|□備|整|せい|せいび|道具などがよい状態で使えるよう整えるという点で意味が近い。
形式|□質|実|じっ|じっしつ|表に現れる形や手続きと、その中身の実際。
有利|□利|不|ふ|ふり|条件が自分に都合よく働くことと、都合悪く働くこと。
下車|□車|乗|じょう|じょうしゃ|乗り物から降りることと、乗り物に乗ること。
高価|□価|安|あん|あんか|値段が高いことと、値段が安いこと。
入社|□社|退|たい|たいしゃ|会社に勤め始めることと、勤めていた会社を辞めること。
身なり|服□|装|そう|ふくそう|身に着けている服など、外から見える姿を表す点で意味が近い。
移転|転□|居|きょ|てんきょ|住まいを別の場所に移すという使い方で意味が近い。
責務|□務|義|ぎ|ぎむ|どちらも、責任をもって果たさなければならないこと。
補足|追□|加|か|ついか|説明などに必要なことを付け足すという点で意味が近い。
調理|□理|料|りょう|りょうり|食材を食べられるように作ることを表します。
`;

const rows = source => source.trim().split('\n').map(row=>row.split('|'));
const relationRows=rows(relations);
const relationBanks=[0,10].map(start=>
  relationRows.slice(start,start+10).map(row=>row[3]).sort((a,b)=>a.localeCompare(b,'ja')));

const practice = (sectionId,firstSet,items) => items.map((item,index)=>({
  id:`k4-practice-full-${sectionId}-${index+1}`,gradeId:'4',sectionId,
  set:firstSet+Math.floor(index/10),practiceOnly:true,practiceInOrder:true,...item,
}));

export const grade4PracticeFull = [
  ...practice('structure',4,rows(structure).map(([word,category,explanation])=>({
    type:'choice-generic',word,answer:structureOptions[Number(category)],choices:structureOptions,explanation,
  }))),
  ...practice('radical-pair',3,rows(radicals).map(([word,answer,radicalNumber,distractors,explanation])=>({
    type:'choice-generic',word,targetChar:word,answer,choices:[answer,...distractors],
    radicalAnswerForm:'shape',radicalNumber:Number(radicalNumber),explanation,
  }))),
  ...practice('relations',5,relationRows.map(([word,template,answer,reading,wordReading,meaning],index)=>{
    const [left,after]=template.split('□');
    const sampleGroup=index%10<5?'対義語':'類義語';
    const relatedWord=left+answer+after;
    return {
      type:'handwriting',word,relatedWord,wordReading,answer,reading,boxes:1,sampleGroup,
      before:word+' ― '+left,after,blankWithoutReading:true,kanaBank:relationBanks[Math.floor(index/10)],
      groupInstruction:sampleGroup+'を完成させる漢字を一字書きましょう。読みの候補はセット全体で一回ずつ使います。',
      explanation:`${word} ― ${relatedWord}（${wordReading}）。${meaning}`,
    };
  })),
];
