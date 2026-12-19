const read = ['reading','漢字の読み','線のついた漢字の読みを、ひらがなで答えましょう。'];
const paired = ['reading-pair','同じ漢字の読み分け','二つの文の、線のついた漢字の読みを答えましょう。'];
const strokes = ['stroke-order','筆順','太い線は何画目ですか。'];
const counts = ['stroke-pair','筆順と画数','太い線が何画目かと、全部で何画あるかを答えましょう。'];
const radicals = ['radical-pair','部首と部首名','漢字の部首の形と、その名前をそれぞれ選びましょう。'];
const radicalWriting = ['radical-writing','同じ部首の漢字','部首と読みをヒントに、同じ部首の漢字を書きましょう。'];
const fill = ['kana-fill','ことばの読み','□にひらがなを一字入れて、読みを完成させましょう。'];
const choice = ['kanji-choice','漢字選び','文と読みを見て、そこに入る漢字を選びましょう。'];
const vocabulary = ['word-writing','ことばの書き取り','関係のあることばの□に、漢字を一字書きましょう。'];
const opposite = ['antonym','対義語','意味が反対になるように、□の漢字を書きましょう。'];
const relations = ['relations','対義語と類義語','意味が反対、または似ている語の□に漢字を書きましょう。'];
const homophone = ['homophone','同音・同訓異字','文の意味に合う漢字を書きましょう。'];
const okuri = ['okurigana','漢字と送り仮名','カタカナの部分を、漢字と送り仮名に直しましょう。'];
const onkun = ['onkun','音読み・訓読み','示された読みが音読みか、訓読みかを選びましょう。'];
const compounds = ['compound','熟語作り','指定の読みや意味に合うように漢字を選び、熟語を作りましょう。'];
const structure = ['structure','熟語の構成','二字の意味の関係を選びましょう。'];
const soundPair = ['sound-pair','熟語の音と訓','熟語の二字の読みが、音と訓のどの組み合わせかを選びましょう。'];
const triple = ['three-kanji','三字熟語','カタカナの位置に入る漢字を一字書きましょう。'];
const quad = ['four-kanji','四字熟語','カタカナの位置に入る漢字を一字書きましょう。'];
const write = ['sentence-writing','文の中の書き取り','示された読みに合う漢字を書きましょう。'];
const correction = ['correction','誤字訂正','まちがった漢字を選び、正しい漢字を書きましょう。'];
const total = ['total-strokes','総画数','この漢字は全部で何画ですか。'];
const ending = ['stroke-ending','とめ・はね','丸のところに、線の終わりを書き足しましょう。'];

const examSizes = {
  9:{reading:[2,3,3,3,4,3,4,4],'kana-fill':[1,2,2,2,1],'sentence-writing':[2,2,2,2,2,3,3,5,4]},
  8:{'radical-writing':[2,2,2,2,2],'sentence-writing':[2,2,2,2,2,2,2,2,2,2]},
  7:{'radical-writing':[3,3,4],'stroke-pair':[5,5]},
  6:{homophone:[2,2,2,3],compound:[3,3]}
};

const examInstructions = {
  9:{'radical-writing':'上の形を手がかりに、同じなかまの漢字を一字ずつ書きましょう。'},
  8:{'radical-writing':'部首の形と名前を見て、二つのことばに入る漢字を一字ずつ書きましょう。'},
  7:{antonym:'共通のひらがなを一回ずつ使い、反対の意味になる漢字を書きましょう。',
    compound:'基準の漢字の前と後ろに一字ずつ選び、二つの熟語を作りましょう。'},
  6:{relations:'共通のひらがなを一回ずつ使い、対義語・類義語になる漢字を書きましょう。',
    compound:'示された読みに合う漢字を共通の候補から選び、三つの熟語を作りましょう。'},
  5:{relations:'共通のひらがなを一回ずつ使い、対義語・類義語になる漢字を書きましょう。'}
};

const schedule = {
  9: [[read,26,1],[strokes,10,1],[fill,8,1],[paired,5,1,2],[choice,6,1],[radicalWriting,5,2,2],[vocabulary,10,2],[write,25,2],[ending,0,1],[total,0,1]],
  8: [[read,30,1],[strokes,10,1],[opposite,5,2],[radicalWriting,10,2],[homophone,5,2,2],[okuri,5,2],[paired,5,1,2],[write,20,2],[total,0,1]],
  7: [[read,20,1],[paired,5,1,2],[choice,10,2],[counts,5,1,2],[onkun,10,2],[opposite,5,2],
    [okuri,7,2],[radicalWriting,10,2],[homophone,4,2,2],[compounds,5,2,2],[write,20,2],[triple,0,2]],
  6: [[read,20,1],[okuri,5,2],[['radical-pair','部首名と部首','二字に共通する部首名を選び、部首の形を書きましょう。'],5,1,2],[counts,5,1,2],[structure,10,2],[triple,10,2],
    [relations,10,2],[compounds,6,2],[soundPair,10,2],[homophone,9,2],[write,20,2]],
  5: [[read,20,1],[radicals,5,1,2],[counts,5,1,2],[okuri,5,2],[soundPair,10,2],[quad,10,2],
    [relations,10,2],[compounds,5,2],[structure,10,2],[homophone,5,2,2],[write,20,2],[correction,0,2]]
};
export const gradeFormats = Object.fromEntries(Object.entries(schedule).map(([kyu,rows]) => {
  const kankenGrade = Number(kyu);
  const schoolGrade = 11 - kankenGrade;
  const sections = rows.map(([[id,title,instruction],mockCount,pointsPerQuestion,parts = 1],index) => ({
    id,sectionNo:index + 1,title:kankenGrade === 9 && id === 'radical-writing' ? '同じなかまの漢字' : title,
    instruction:examInstructions[kyu]?.[id] || instruction,
    mockCount,pointsPerQuestion,parts,...(examSizes[kyu]?.[id] ? {examSizes:examSizes[kyu][id]} : {})
  }));
  return [kyu,{version:1,kankenGrade,schoolGrade,title:'漢検' + kyu + '級対策',
    targetCount:[0,80,240,440,642,835,1026][schoolGrade],maxScore:kankenGrade >= 8 ? 150 : 200,
    passScore:kankenGrade >= 8 ? 120 : 140,timeLimitMinutes:kankenGrade >= 8 ? 40 : 60,
    digitMax:23,defaultKanaMode:'auto',sections}];
}));
