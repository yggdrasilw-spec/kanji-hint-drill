import {ink,katakana,reading,writing} from '../kanken-pre2/items.mjs';
import {build} from './build.mjs';

const rows = text=>text.trim().split('\n').map(line=>line.split('|'));
const item = (sectionId,key,fields)=>({
  id:'k1-full1-'+sectionId+'-'+key,gradeId:'1',sectionId,...fields,
});
const explain = (word,kana,note)=>word+'（'+kana+'）。'+note;

const words = rows(`
kashi|樫|かし|堅い木材が道具の柄にも使われる、ブナ科の常緑高木の総称。|この解答例は木へんに堅と書く。
eiiki|塋域|えいいき|墓所として区切られた土地。|「塋」は墓を指す。
kyoko|脚絆|きゃはん|旅や作業のとき、すねに巻いて保護する布。|旅装にも用いられた。「脚半」も辞書に見られる表記。
enzo|塩竈|しおがま|海水を煮詰めて塩を作るためのかまど。|塩作り用のかまど。「塩釜」とも書く。掲示は解答例。
takemi|手斧|ちょうな|柄に対して刃を横に付け、大工が木材の面を削る道具。|普通の斧と刃の向きが異なる。
`);
const wordBank=words.map(row=>row[2]).sort();
const wordItems=words.map(([key,answer,kana,clue,note])=>item('word-choice',key,ink(answer,{
  before:clue+'　',after:'',blankWithoutReading:true,kanaBank:wordBank,sharedKanaBank:wordBank,
  instruction:'意味に合う語を読みの候補から選び、漢字で書きましょう。',
  explanation:explain(answer,kana,note),
})));

const fills=rows(`
syo|不撓|不屈|ふくつ|困難に直面しても意志を曲げないこと。
yo|有為|転変|てんぺん|生じたものが次々に姿を変えること。
dan|独断|専行|せんこう|他者に相談せず、自分だけの判断で実行すること。
zensei|前程|万里|ばんり|これから先の道のりが長いこと。将来に大きな可能性があることにもいう。
kensu|懸頭|刺股|しこ|眠気を振り払って苦学すること。
sain|再三|再四|さいし|同じことを繰り返すさま。
en|円転|滑脱|かつだつ|受け答えや処理がなめらかで、とどこおらないさま。
chou|朝秦|暮楚|ぼそ|情勢に応じて所属や主張をたびたび変えること。
sai|千載|一遇|いちぐう|めったに巡り合わない機会。
sui|尸位|素餐|そさん|役目を果たさず、地位に付随する報酬を受けること。
`);
const fillBank=fills.map(row=>row[3]).sort();
const fillItems=fills.map(([key,first,answer,kana,note])=>item('four-kanji',key,ink(answer,{
  before:first,after:'',blankWithoutReading:true,kanaBank:fillBank,sharedKanaBank:fillBank,
  idiomWord:first+answer,subtype:'completion',
  instruction:'候補から選んで、四字熟語の後半二字を漢字で書きましょう。',
  explanation:first+answer+'。'+note,
})));

const idioms=rows(`
kan|汗牛充棟|充棟|じゅうとう|運べば牛が汗をかき、積めば棟に届くほど、蔵書が多いこと。
en|遠交近攻|近攻|きんこう|遠くの国と関係を結び、近くの国を攻める外交の策。
ko|黄粱一炊|黄粱|こうりょう|一生の栄華も、食事が炊き上がるまでの夢ほどにはかないというたとえ。
kyu|曲学阿世|阿世|あせい|真理を曲げてまで世間に迎合すること。
kyo|狂瀾怒濤|狂瀾|きょうらん|荒れ狂う波のように、情勢が大きく乱れているさま。
`);
const idiomBank=idioms.map(([,word,part])=>word.replace(part,'〈'+part+'〉')).sort();
const idiomItems=idioms.map(([key,word,part,kana,clue])=>item('idiom-meaning',key,{
  type:'reading-choice',word:clue,answer:kana,requireHiragana:true,kanaBank:idiomBank,
  idiomWord:word,instruction:'意味に合う熟語を選び、〈 〉の内側だけをひらがなで答えましょう。',
  explanation:word+'の〈'+part+'〉は「'+kana+'」。'+clue,
}));

const pairs=rows(`
sen|剪定|せんてい|剪|き|庭師は枝の先を□って、樹形を整えた。|「剪」ははさみなどで切る意味。
kin|矜恤|きょうじゅつ|恤|あわれ|為政者は国を追われた人々を□んで、居住地を与えた。|「恤」は気の毒に思い、手を差し伸べる意味。
cho|嘲笑|ちょうしょう|嘲|あざわら|失敗を聞いた者の中には、事情も知らず人を□う者がいた。|相手を軽く見て笑う意味。
shu|収斂|しゅうれん|斂|おさ|旧い村では物納の税を□めて倉に運んだ。|「斂」は集めて収める意味。
kei|傾注|けいちゅう|注|そそ|全力を新しい橋の設計に□いだ。|「注ぐ」は力をあるものに集中させる意味。
`);
const pairItems=pairs.map(([key,word,kana,char,kun,clue,note])=>item('onkun',key,{
  instruction:'熟語は音読み、一字は文に合う訓読みを答えましょう。送り仮名は記入しません。',
  explanation:explain(word,kana,note),
  items:[reading([word,kana,'音　□']),reading([char,kun,'訓　'+clue],{explanation:note})],
}));

const relations=rows(`
ln|勤倹|奢侈|しゃし|対義語|まじめに働き倹約する態度と、ぜいたくをする態度。
aw|栄達|零落|れいらく|対義語|高い地位に進むことと、身分や暮らしが落ちぶれること。
ar|冒瀆|崇敬|すうけい|対義語|尊厳を傷つけることと、深くうやまうこと。
au|頑迷|柔軟|じゅうなん|対義語|ここでは考えを変えにくい性質と、状況に応じて考え直せる性質。
av|悠長|性急|せいきゅう|対義語|せかせかしない態度と、性急に事を進めたがる態度。
sr|謹慎|自粛|じしゅく|類義語|ここでは自分の行動を慎み、差し控える意味が共通する。
sw|揶揄|嘲弄|ちょうろう|類義語|相手をからかい、あざける意味が共通する。
sx|隠遁|隠棲|いんせい|類義語|世間を離れ、ひっそりと暮らす意味が共通する。
sy|欣喜|歓喜|かんき|類義語|心から喜ぶ意味が共通する。
sz|鞭撻|督励|とくれい|類義語|励まして努力を促す意味が共通する。
`);
const relationBank=relations.map(row=>row[3]).sort();
const relationItems=relations.map(([key,word,answer,kana,kind,note])=>item('relations',key,ink(answer,{
  word,before:word+'　',after:'',blankWithoutReading:true,sharedKanaBank:relationBank,
  reviewKind:kind,instruction:'「'+word+'」の'+kind+'を候補から選び、漢字で書きましょう。',
  explanation:word+'と'+explain(answer,kana,note),
})));

const proverbs=build('full1','proverbs',`
p1|綸言|りんげん|君主が一度口にした言葉は取り消せないことを、□汗のごとしという。|汗が体内へ戻らないことにたとえる。
p2|蟷螂|とうろう|力量の差を顧みず強い相手に立ち向かうことを、□の斧にたとえる。|カマキリが前脚を掲げて車を止めようとしたという故事。
p3|鶏肋|けいろく|捨てるには惜しいが大して役に立たないものを□とたとえる。|鶏のあばらは食べる所が少ないが捨てがたいという故事。
p4|奇貨|きか|将来大きな利益につながる機会として確保することを、□居くべしという。|珍しい品を手元に置く、という意から。
p5|涸轍|こてつ|差し迫った苦境にある人を「□の鮒」にたとえる。|水が干上がった車輪の跡に取り残された鮒の故事。
p6|尾生|びせい|約束をかたく守るあまり融通がきかないことを「□の信」という。|橋の下で待ち合わせ、増水しても去らなかった人の故事。
p7|桑田|そうでん|青い海が畑になるほど世が変わることを、滄海変じて□となるという。|大きな時代の変化のたとえ。
p8|牛刀|ぎゅうとう|大きな力を小さな事に使う必要はないことを「鶏を割くに焉んぞ□を用いん」という。|牛をさばく大きな刀で鶏を処理する必要はないというたとえ。
p9|連理|れんり|別々の木の枝がつながるイメージで、夫婦の強い結びつきを□の枝と呼ぶ。|互いの枝がつながったことを表す。
p10|膏肓|こうこう|病が薬の届かぬほど深くなることを「病□に入る」という。|膏肓は心臓の下と横隔膜の上を指すとされた。
`);

const passages=[
  {
    title:'島の渡し守',
    text:'春の〔朔日〕、島へ渡らんとして浜に着けば、沖に〔白波〕の立つことおびただし。渡し守は舟を【係留】し、砂の上に落ちし【櫂】を拾ひながら、今日は〔徒然〕に過ごすほかなしといふ。やがて潮が引き、【岩礁】の先に小舟の影が見えた。守は〔袈裟〕姿の客を乗せ、潮の【澪】だけは見失ふまじと、目を凝らして漕ぎ出す。私は【帆桁】を見上げ、海の色が〔紺碧〕に戻るのを待った。',
    written:`
a1|係留|けいりゅう|舟が流れないよう、岸などにつなぎとめる。
a2|櫂|かい|小舟をこぐ棒状の道具。
a3|岩礁|がんしょう|海中や海面近くにある岩の集まり。
a4|澪|みお|浅い水域で舟が通れる、周囲より深い筋。
a5|帆桁|ほげた|帆を横に張って取り付ける棒。
`,
    heard:`
a6|朔日|ついたち|月の初めの日。「さくじつ」とも読む。
a7|白波|しらなみ|泡立って白く見える波。
a8|徒然|つれづれ|することがなく手持ちぶさたなさま。
a9|袈裟|けさ|僧が身にまとう法衣。
a10|紺碧|こんぺき|深く鮮やかな青色。
`,
  },
  {
    title:'寺の書庫',
    text:'長雨が上がり、〔払暁〕の庭に立つと、苔むした【礎】のあたりまで木漏れ日が差していた。老僧は書庫の錠を開け、【箪笥】の奥から巻物を取り出した。紙の〔脆弱〕さを案じ、私は【硯】を脇へ寄せて両手で受け取る。外では若い僧が濡れた【簾】を巻き、鳥の声が〔静寂〕を破った。巻物の末尾に〔題跋〕があり、毎年の洪水の損害を【戒】めとして記すといふ。古い村の声が〔髣髴〕として聞こえる心地がした。',
    written:`
b1|礎|いしずえ|建物の柱などを支える石。
b2|箪笥|たんす|引き出しなどを備えた収納家具。
b3|硯|すずり|墨をする道具。
b4|簾|すだれ|細竹などを並べて編んだ、日よけや仕切り。
b5|戒|いまし|教訓として心に留める。「戒め」の漢字部分。
`,
    heard:`
b6|払暁|ふつぎょう|夜が明けるころ。
b7|脆弱|ぜいじゃく|もろく弱いこと。
b8|静寂|せいじゃく|物音がなく静まりかえっていること。
b9|題跋|だいばつ|書画や書物などに添えられる評や識語。
b10|髣髴|ほうふつ|よく似た様子が目に浮かぶほどであること。彷彿・髣彿とも書く。
`,
  },
];
const articleItems=passages.flatMap(({title,text,written,heard})=>{
  const writes=rows(written);
  const substitutions=new Map(writes.map(([,word,kana])=>[word,katakana(kana)]));
  const context=target=>title+'\n'+text.replace(/【([^】]+)】|〔([^〕]+)〕/gu,(_,writtenWord,readWord)=>{
    const word=writtenWord || readWord;
    return word===target ? '□' : readWord || substitutions.get(word);
  });
  return [
    ...writes.map(([key,word,kana,note])=>item('article-write',key,{
      ...writing([word,kana,context(word)]),instruction:'文章を読み、カタカナ部分を漢字で書きましょう。',
      explanation:explain(word,kana,note),passageId:title,
    })),
    ...rows(heard).map(([key,word,kana,note])=>item('article-read',key,{
      ...reading([word,kana,context(word),word==='朔日'?['さくじつ']:undefined]),
      instruction:'文章を読み、下線部の読みをひらがなで答えましょう。',
      explanation:explain(word,kana,note),passageId:title,
    })),
  ];
});

export const formats = [...wordItems,...fillItems,...idiomItems,...pairItems,...relationItems,...proverbs,...articleItems];
