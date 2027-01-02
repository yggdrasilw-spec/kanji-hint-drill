import {ink,katakana,reading,writing} from '../kanken-pre2/items.mjs';

const rows = table=>table.trim().split('\n').map(line=>line.split('|'));
const question = (sectionId,key,fields) => ({
  id:'k1-practice-format-'+sectionId+'-'+key,gradeId:'1',sectionId,set:1,...fields,
});
const explain = (word,kana,note)=>word+'（'+kana+'）。'+note;
const hiragana = '下線部の読みを、現代仮名遣いのひらがなで答えましょう。';

const meanings = rows(`
doba|駑馬|どば|足が遅い、または能力の劣る馬。|駿馬の対。人の能力を控えめに言う比喩にも使う。
shofu|樵夫|しょうふ|山や林で木を切ることを仕事とする人。|「樵」は木こりのこと。
zeiyu|贅疣|ぜいゆう|体にできたいぼ。転じて、なくてもよい余計なもの。|「疣」がいぼを表す。
kashi|瑕疵|かし|本来備えているべき品質や性能が欠けたところ。|「瑕」「疵」は、いずれもきずを表す。
rappa|喇叭|らっぱ|息を吹き込み、先の広がった管から音を出す楽器の一種。|「ラッパ」の漢字表記。喇と叭はここでは音を写す。
`);
const meaningPractice = meanings.map(([key,word,kana,clue,note])=>question('word-choice',key,ink(word,{
  before:clue+'　',after:'',kanaBank:meanings.map(row=>row[2]).sort(),blankWithoutReading:true,
  instruction:'意味に合う語の読みを候補から選び、漢字で書きましょう。',
  explanation:explain(word,kana,note),
})));

const onkun = rows(`
kan|諫言|かんげん|諫|いさ|臣下が君主の軽率な判断を□めた。|「諫」は目上の人の誤りを正すために意見すること。
hon|翻弄|ほんろう|弄|もてあそ|彼は人の希望を□ぶような約束を繰り返した。|「弄」は物や人を意のままに扱うこと。
kitsu|詰問|きつもん|詰|なじ|帳簿の誤りを理由に、取引相手を激しく□った。|この文の「詰る」は人の落ち度を取り上げて責める意味。
hi|誹謗|ひぼう|誹|そし|事情を調べず、陰で隣人を□ってはいけない。|「誹る」は人の悪口を言う意味。
saku|鑿井|さくせい|鑿|うが|大工は柱に細い穴を□った。|「鑿井」は井戸などの穴を掘ること。「鑿つ」は穴をあける訓。
`).map(([key,word,kana,char,kun,sentence,note])=>question('onkun',key,{
  instruction:'熟語は音読み、一字は文に合う訓読みを答えましょう。送り仮名は記入しません。',
  explanation:explain(word,kana,note),
  items:[
    reading([word,kana,'音　□']),
    reading([char,kun,'訓　'+sentence],{explanation:'下線の「'+char+'」は「'+kun+'」と読みます。'}),
  ],
}));

const idioms = rows(`
ko|曠日持久|曠日|こうじつ|決着をつけず、時間ばかりかけて長引くこと。|「曠日」は日をむなしく過ごすこと。
ken|乾坤一擲|一擲|いってき|運を天に任せて、勝敗を決める一度の大勝負をすること。|「一擲」は一度投げること。
ihen|韋編三絶|韋編|いへん|同じ書物を幾度も精読し、熱心に学ぶこと。|「韋編」は竹簡を束ねるなめし革のひも。孔子が繰り返し読んでひもが何度も切れたという故事による。
ho|捧腹絶倒|捧腹|ほうふく|腹を抱えて転げ回るほど、大いに笑うこと。|「捧腹」は腹を抱えること。
fukai|牽強付会|付会|ふかい|都合のよい結論に合わせて、筋の通らない説明を無理につなげること。|「付会」は関係の薄いものを無理に結び付けること。
`);
const idiomBank = idioms.map(([,word,part])=>word.replace(part,'〈'+part+'〉')).sort();
const idiomPractice = idioms.map(([key,word,part,kana,clue,note])=>question('idiom-meaning',key,{
  type:'reading-choice',word:clue,answer:kana,requireHiragana:true,kanaBank:idiomBank,idiomWord:word,
  instruction:'説明に合う熟語を選び、〈 〉内だけをひらがなで答えましょう。',
  explanation:word+'の〈'+part+'〉は「'+kana+'」。'+note,
}));

const relations = rows(`
kan|冗漫|簡潔|かんけつ|対義語|余分な説明が長く続くことと、無駄を省いて短く要点を述べることを対比する。
men|罷免|任命|にんめい|対義語|職を解くことと、役目を正式に与えることの対比。
zui|追随|先導|せんどう|対義語|後に付いて行く立場と、前に立って導く立場の対比。
cho|凋落|隆盛|りゅうせい|対義語|勢力が衰えることと、勢いが盛んなことの対比。
ko|昂揚|沈鬱|ちんうつ|対義語|この組では気分が高まることと沈み込むことを対比する。
shitsu|譴責|叱責|しっせき|類義語|落ち度をとがめて叱る意味が共通する。「譴責」は処分の名称にも使われる。
kanp|閑却|放置|ほうち|類義語|本来対処すべき事をそのままにする意味が共通する。
teicho|慇懃|丁重|ていちょう|類義語|礼儀正しく、扱いが丁寧であるという意味が共通する。
hak|拮抗|伯仲|はくちゅう|類義語|二者の力に大きな開きがないという意味が共通する。
ogo|庇護|擁護|ようご|類義語|外からの害や非難に対して守るという意味が共通する。
`);
const relationBank = relations.map(row=>row[3]).sort();
const relationPractice = relations.map(([key,word,answer,kana,kind,note])=>question('relations',key,ink(answer,{
  before:word+'　',after:'',blankWithoutReading:true,kanaBank:relationBank,reviewKind:kind,
  instruction:'「'+word+'」の'+kind+'を候補から選び、漢字二字で書きましょう。',
  explanation:word+'と'+explain(answer,kana,note),
})));

const passages = [
  {
    id:'valley',title:'谷の炭焼き小屋',
    text:'霜の朝、谷へ下りると、〔柴扉〕の向こうで老人が起き出したところであった。戸口の杭はすでに【朽】ち、石段には【苔】が厚くついていた。老人は【鋤】を手に〔澗〕へ下り、水の流れを堰き止めた枝を除けた。後を追った私は岩場と浅瀬を〔跋渉〕してようやく追いついた。昼には川辺を〔逍遥〕し、夕暮れに【薪】を拾って戻った。橋のたもとに【篝火】が一つ灯ると、山の〔寂寥〕はいっそう深まるように思われた。',
    write:`
kuchi|朽|く|「朽ちる」の「く」。長く風雨にさらされて腐り、崩れること。
koke|苔|こけ|湿った石の上などに生える小さな植物。字形は解答例を参照。
suki|鋤|すき|土を起こす農具。この文では土や枝を動かすために持っている。
maki|薪|まき|火を燃やすために使う木。
kagaribi|篝火|かがりび|屋外で明かりや目印にする火。
`,
    read:`
saihi|柴扉|さいひ|小枝などで作った簡素な戸。
tani|澗|たに|この文では水が流れる谷。音読みは「けん」。
basho|跋渉|ばっしょう|山道を歩き、川を渡ること。
shoyo|逍遥|しょうよう|あてもなく、気の向くままに歩くこと。
sekiryo|寂寥|せきりょう|ひっそりして寂しいこと。
`,
  },
  {
    id:'smith',title:'夜の鍛冶場',
    text:'日の暮れぬうちに、私は〔茅葺〕の鍛冶場へたどり着いた。【庇】の下には、〔清冽〕な谷水を張った桶が置いてある。主人は【鞴】を踏んで炉に風を送り、火花の飛ぶたびに着物の【袂】を引いた。弟子は失敗した刃を見て〔悄然〕としていたが、主人は何も言わず、打ち直すための鉄を炉へ戻した。やがて【梟】が〔簷〕近くで鳴き、音もなく〔翩然〕と飛び去った。帰り際に振り返れば、窓の内で炭がまだ【燻】っていた。',
    write:`
hisashi|庇|ひさし|戸口や窓の上から張り出し、日や雨をよけるもの。
fuigo|鞴|ふいご|炉の火を強めるために空気を送る道具。
tamoto|袂|たもと|和服の袖の下に垂れる部分。
fukuro|梟|ふくろう|夜に活動する猛禽。この文は和名の表記を問う。
kusubu|燻|くすぶ|「燻る」の「くすぶ」。煙が出る一方で炎が上がらないさま。
`,
    read:`
kayabuki|茅葺|かやぶき|茅を使って屋根をふくこと。また、その屋根。
seiretsu|清冽|せいれつ|水などが清らかで冷たいさま。
shozen|悄然|しょうぜん|気を落として、しょんぼりするさま。
noki|簷|のき|屋根が建物の外側へ出ている部分。この文の訓読み。
henzen|翩然|へんぜん|ひらりと身軽に動くさま。
`,
  },
];

const articlePractice = passages.flatMap(({id,title,text,read,write})=>{
  const readRows = rows(read);
  const writeRows = rows(write);
  const substitutions = new Map(writeRows.map(([,word,kana])=>[word,katakana(kana)]));
  const context = target => title+'\n'+text.replace(/【([^】]+)】|〔([^〕]+)〕/gu,(_,written,shown)=>{
    const term = written || shown;
    return term===target ? '□' : written ? substitutions.get(written) : shown;
  });
  return [
    ...writeRows.map(([key,word,kana,note])=>question('article-write',id+'-'+key,{
      ...writing([word,kana,context(word)]),passageId:id,practiceInOrder:true,
      explanation:explain(word,kana,note),
      instruction:'文章を読み、カタカナの部分を漢字で書きましょう。',
    })),
    ...readRows.map(([key,word,kana,note])=>question('article-read',id+'-'+key,{
      ...reading([word,kana,context(word)]),passageId:id,practiceInOrder:true,
      explanation:explain(word,kana,note),instruction:hiragana,
    })),
  ];
});

export const formatPractice = [...meaningPractice,...onkun,...idiomPractice,...relationPractice,...articlePractice];
