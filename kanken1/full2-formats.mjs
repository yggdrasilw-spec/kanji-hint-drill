import {ink,katakana,reading,writing} from '../kanken-pre2/items.mjs';
import {build} from './build.mjs';

const rows = text=>text.trim().split('\n').map(line=>line.split('|'));
const item = (sectionId,key,fields)=>({
  id:'k1-full2-'+sectionId+'-'+key,gradeId:'1',sectionId,...fields,
});
const explain = (word,kana,note)=>word+'（'+kana+'）。'+note;

const words = rows(`
kuko|枸杞|くこ|赤い小さな実を料理や薬用にするナス科の低木。|実は乾燥させて利用することが多い。
ken|菅笠|すげがさ|スゲの葉で編んだ、頭にかぶる笠。|日差しや雨をよける笠。
sho|抄本|しょうほん|文書の必要な箇所だけを抜き書きしたもの。|「抄」は一部を抜き出す意味。
sein|贅肉|ぜいにく|必要以上についた体の肉。転じて、組織などの無駄な部分。|「贅」は余分なものを表す。
raku|酪漿|らくしょう|牛や羊の乳、またはそれを材料とした飲食物を指す古い語。|「酪」は乳を加工したもの。
`);
const wordBank=words.map(row=>row[2]).sort();
const wordItems=words.map(([key,answer,kana,clue,note])=>item('word-choice',key,ink(answer,{
  before:clue+'　',after:'',blankWithoutReading:true,kanaBank:wordBank,
  instruction:'意味に合う語を読みの候補から選び、漢字で書きましょう。',
  explanation:explain(answer,kana,note),
})));

const fills=rows(`
ou|桜花|爛漫|らんまん|桜の花が明るく咲き乱れているさま。
totsu|咄咄|怪事|かいじ|驚きあきれるような、普通ではない出来事。
dou|同工|異曲|いきょく|手腕は同じくらいでも、作風や趣が異なること。
kyo|虚心|坦懐|たんかい|先入観なく、わだかまりのない心で向き合うこと。
jun|純情|可憐|かれん|心が純粋で愛らしいさま。
chou|長汀|曲浦|きょくほ|長く続く波打ち際と、入り組んだ浦。水辺の美しい景色。
shu|衆寡|不敵|ふてき|人数の少ない側は、多数の相手に対抗し難いこと。
ha|破顔|一笑|いっしょう|表情を和らげて、にっこりと笑うこと。
teki|適材|適所|てきしょ|能力や性質に合う場所や役割に人を配すること。
gen|言行|一致|いっち|口で言うことと実際に行うことが一致すること。
`);
const fillBank=fills.map(row=>row[3]).sort();
const fillItems=fills.map(([key,first,answer,kana,note])=>item('four-kanji',key,ink(answer,{
  before:first,after:'',blankWithoutReading:true,kanaBank:fillBank,idiomWord:first+answer,subtype:'completion',
  instruction:'候補から選んで、四字熟語の後半二字を漢字で書きましょう。',
  explanation:first+answer+'。'+note,
})));

const idioms=rows(`
so|桑弧蓬矢|桑弧|そうこ|昔の中国で、男児の誕生に際して天地四方へ射た弓と矢。転じて男子の志。
ro|老驥伏櫪|伏櫪|ふくれき|年老いても、なお大きな志を持つこと。
so2|宋襄之仁|宋襄|そうじょう|敵に情けをかけるなど、時や相手を考えない情けが不利を招くこと。
gi|疑心暗鬼|暗鬼|あんき|疑いがあると、何の変哲もないことにも恐ろしいものを想像すること。
ei|曳尾塗中|曳尾|えいび|高い地位にしばられるより、低い立場でも自由に生きることを選ぶたとえ。
`);
const idiomBank=idioms.map(([,word,part])=>word.replace(part,'〈'+part+'〉')).sort();
const idiomItems=idioms.map(([key,word,part,kana,clue])=>item('idiom-meaning',key,{
  type:'reading-choice',word:clue,answer:kana,requireHiragana:true,kanaBank:idiomBank,idiomWord:word,
  instruction:'意味に合う熟語を選び、〈 〉の内側だけをひらがなで答えましょう。',
  explanation:word+'の〈'+part+'〉は「'+kana+'」。'+clue,
}));

const pairs=rows(`
ketsu|訣別|けつべつ|訣|わか|二人は港で永久に□れ、再び行き会うことはなかった。|「訣」は別れを告げる意味。
aku|斡旋|あっせん|斡|めぐ|ろくろの軸が滑らかに□るように油を差した。|「斡」は回る意味。
ko|胯下|こか|胯|また|古い鎧は腰から□の辺りまでを覆っている。|「胯」は左右の脚の付け根の間。
ga|牙城|がじょう|牙|きば|獣が□をむいたので、柵から一歩下がった。|「牙」は動物の鋭い歯。牙城は勢力の本拠地。
shou|椒房|しょうぼう|椒|はじかみ|古い薬草帳には、舌を刺激する□としてサンショウが挙げられている。|「椒」はサンショウなど、辛味のある植物を表す。
`);
const pairItems=pairs.map(([key,word,kana,char,kun,clue,note])=>item('onkun',key,{
  instruction:'熟語は音読み、一字は文に合う訓読みを答えましょう。送り仮名は書きません。',
  explanation:explain(word,kana,note),
  items:[reading([word,kana,'音　□']),reading([char,kun,'訓　'+clue],{explanation:note})],
}));

const relations=rows(`
at1|温厚|苛烈|かれつ|対義語|人への接し方が穏やかなことと、厳しく激しいことの対比。
at2|豊穣|飢饉|ききん|対義語|農作物が豊かに実ることと、深刻な食料不足の対比。
at3|寥落|殷賑|いんしん|対義語|寂れて人通りがないことと、栄えてにぎやかなこと。
at4|卑屈|毅然|きぜん|対義語|卑下して自分を低く扱う態度と、意志をしっかり保つ態度。
at5|曝露|隠蔽|いんぺい|対義語|隠れていた事を外にさらすことと、見えないように隠すこと。
si1|排斥|擯斥|ひんせき|類義語|相手を押しのけ、しりぞける意味が共通する。
si2|縷述|詳述|しょうじゅつ|類義語|ことの次第を細部まで述べる意味が共通する。
si3|耽溺|沈湎|ちんめん|類義語|ここでは酒におぼれる意味が共通する。「耽溺」は酒以外にも使う。
si4|流寓|僑居|きょうきょ|類義語|故郷を離れ、よその土地に住む意味が共通する。
si5|詮議|吟味|ぎんみ|類義語|この組では事情を詳しく調べることが共通する。
`);
const relationBank=relations.map(row=>row[3]).sort();
const relationItems=relations.map(([key,word,answer,kana,kind,note])=>item('relations',key,ink(answer,{
  word,before:word+'　',after:'',blankWithoutReading:true,sharedKanaBank:relationBank,
  reviewKind:kind,instruction:'「'+word+'」の'+kind+'を候補から選び、漢字で書きましょう。',
  explanation:word+'と'+explain(answer,kana,note),
})));

const proverbs=build('full2','proverbs',`
p01|臍|ほぞ|機会を逃した後でひどく悔やむことを「□を噛む」ともいう。|自分で自分のへそを噛めないように、後から取り返せない意。
p02|徙薪|ししん|災いを未然に除く「曲突□」は、煙突を曲げ、たきぎを遠ざけて火事を防ぐ故事による。|たきぎを移すこと。
p03|鴻鵠|こうこく|小人物には大人物の志が分からないことを「燕雀いずくんぞ□の志を知らんや」という。|「鴻鵠」は大きな鳥。大きな志を持つ人物のたとえ。
p04|刎頸|ふんけい|命を捨てても悔いないほど親しい間柄を、□の交わりという。|相手のためなら首をはねられても悔いないほどの親交。
p05|膾|なます|痛い経験に懲りて似た状況まで恐れることを「羹に懲りて□を吹く」という。|熱い汁物で懲り、冷たい料理にまで息を吹くたとえ。
p06|瓦全|がぜん|節義を守って身を捨てることを玉砕といい、それに対し、節義を曲げて身を保つことを□という。|ここでは、瓦のまま形を保つこと。
p07|罔|くら|学ぶだけで考えない弊害を「学んで思わざれば則ち□し」という。|『論語』の成句。道理が明らかにならず、理解が深まらないという意。
p08|狗盗|くとう|鼠のようにこっそり物を盗むことに、犬の姿で忍び込んで盗む故事を重ねた表現が「鼠窃□」だ。|「狗」は犬。「鼠窃狗盗」はこそ泥のたとえ。
p09|狡兎|こうと|逃げ道をいくつも用意して身を守る知恵を「□三窟」にたとえる。|すばしこいウサギが危険に備えて隠れ穴をいくつも持つ故事。
p10|熨斗|のし|いらない物をむしろ進んで差し出すとき、「□を付けて返す」という。|贈り物に添える飾りに由来する表現。
`);

const passages=[
  {
    title:'織町の夕暮れ',
    text:'霧晴れて、町の東に〔屹立〕する見張り台が見えた。私は蔵から【繭】を運び出す娘に従い、【機】を織る小屋に入った。職工たちは早朝から〔黙々〕と糸を選び、壁に【紡錘】を掛けて次の衣の支度をした。見習いが〔一瞥〕の後に差し出した【杼】は、先端にひびが入っている。師匠はそれを使わず【鑢】で別の道具を整えた。日暮れには仕事を終え、長く〔逼塞〕していた隣町の織り手を〔招聘〕した由を聞いた。',
    written:`
a1|繭|まゆ|蚕などの幼虫がさなぎになる前に糸で作る包み。
a2|機|はた|布を織る仕掛け。「機を織る」の機は織機を指す。
a3|紡錘|ぼうすい|繊維によりをかけて糸を紡ぐ道具。
a4|杼|ひ|織機で縦糸の間に横糸を通す道具。
a5|鑢|やすり|物の表面をこすり削る道具。
`,
    heard:`
a6|屹立|きつりつ|周囲から高くそびえ立つこと。
a7|黙々|もくもく|口をきかず、たんたんと続けるさま。
a8|一瞥|いちべつ|ちらりとひと目見ること。
a9|逼塞|ひっそく|息を潜め、引きこもること。
a10|招聘|しょうへい|礼を尽くして人を招くこと。
`,
  },
  {
    title:'峠の旅帳',
    text:'木に残る【鋸】の痕を見て伐り出しの道と知り、〔暁闇〕の中を進んだ。峠では岩に開いた【窪】みに水がたまり、〔蜿蜒〕と延びる道に霧が掛かっていた。案内役は、沢を越えたら荷の【紐】を結び直せという。川の〔瀬音〕にまじり、山の鳥が【啼】くのを聞いた。道の〔嶮しさ〕を記すと、宿の老人は笑って【褞袍】を貸してくれた。その晩、日ごろの〔煩擾〕をしばし忘れた。',
    written:`
b1|鋸|のこぎり|歯の付いた刃を引くなどして木材を切る道具。
b2|窪|くぼ|「窪み」の「くぼ」。周囲より低くへこんだ所。
b3|紐|ひも|物を結んだり、結び付けたりする細いひも。
b4|啼|な|「啼く」の語幹。鳥獣などが声を出す。
b5|褞袍|どてら|寒さをしのぐために着る、中に綿の入った長い衣。
`,
    heard:`
b6|暁闇|ぎょうあん|夜明け前のほの暗い時間。「あかつきやみ」とも読む。
b7|蜿蜒|えんえん|道や川が曲がりくねって長く続くさま。
b8|瀬音|せおと|瀬を流れる水の音。
b9|嶮しさ|けわしさ|「嶮しい」は勾配が急で通りにくいこと。
b10|煩擾|はんじょう| うるさくわずらわしいこと。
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
      ...reading([word,kana,context(word),word==='暁闇' ? ['あかつきやみ'] : undefined]),instruction:'文章を読み、下線部の読みをひらがなで答えましょう。',
      explanation:explain(word,kana,note),passageId:title,
    })),
  ];
});

export const formats = [...wordItems,...fillItems,...idiomItems,...pairItems,...relationItems,...proverbs,...articleItems];
