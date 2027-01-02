import {ink,katakana,reading,writing} from '../kanken-pre2/items.mjs';
import {build} from './build.mjs';

const rows = text=>text.trim().split('\n').map(line=>line.split('|'));
const item = (sectionId,key,fields)=>({
  id:'k1-full3-'+sectionId+'-'+key,gradeId:'1',sectionId,...fields,
});
const explain = (word,kana,note)=>word+'（'+kana+'）。'+note;

const choiceRows=rows(`
cho|跳梁|ちょうりょう|悪い者がのさばって、勝手に活動すること。|元来ははね回る意。
seki|脊梁|せきりょう| ずっと連なる山地の中心の尾根。元来は背骨。|山脈にもたとえて用いる。
sai|骰子|さいころ|転がし、上に出た面で数を決める小さな道具。|六面体が広く使われる。
ri|柳絮|りゅうじょ|綿毛を付けた柳の種が雪のように飛ぶもの。|白い綿毛とともに風に散る。
taku|卓犖|たくらく|才能や力量が人並みをはるかに超えていること。|ぬきんでてすぐれているさま。
`);
const choiceBank=choiceRows.map(row=>row[2]).sort();
const choiceItems=choiceRows.map(([key,answer,kana,clue,note])=>item('word-choice',key,ink(answer,{
  before:clue+'　',after:'',blankWithoutReading:true,kanaBank:choiceBank,
  instruction:'意味に合う語を読みの候補から選び、漢字で書きましょう。',explanation:explain(answer,kana,note),
})));

const fillRows=rows(`
bi|美辞|麗句|れいく|飾り立てた美しい言葉。
so|粗衣|粗食|そしょく|そまつな衣服と食事。質素な生活。
sen|千辛|万苦|ばんく|多くの苦難を経験すること。
sho|唱導|先進|せんしん|先に考えを述べ、人を導くこと。
ha|吐哺|握髪|あくはつ|一刻も惜しんで優れた人物を迎えること。
kyo|曲肱|之楽|のたのしみ|質素な生活の中の楽しみ。
seki|積羽|沈舟|ちんしゅう|軽い物でも積み重なれば大きな影響を及ぼすこと。
re|冷嘲|熱罵|ねつば|冷たく嘲り、激しくののしること。
ken|権謀|術数|じゅっすう|相手を出し抜くためのさまざまな策略。
kin|金科|玉条|ぎょくじょう|大切にしてかたく守るべき規則や教え。
`.replace('sho|唱導|先進|せんしん|先に考えを述べ、人を導くこと。','sho|秋霜|烈日|れつじつ|刑罰の執行や権威が極めて厳しいこと。').replace('kyo|曲肱|之楽|のたのしみ|質素な生活の中の楽しみ。','kyo|錦衣|玉食|ぎょくしょく|立派な衣服とぜいたくな食事。暮らしの豊かさ。'));
const fillBank=fillRows.map(row=>row[3]).sort();
const fillItems=fillRows.map(([key,first,answer,kana,note])=>item('four-kanji',key,ink(answer,{
  before:first,after:'',blankWithoutReading:true,kanaBank:fillBank,idiomWord:first+answer,subtype:'completion',
  instruction:'候補から選んで、四字熟語の後半二字を漢字で書きましょう。',explanation:first+answer+'。'+note,
})));

const idioms=rows(`
so|蒼蠅驥尾|蒼蠅|そうよう|つまらない者が優れた人物に付いていき、自分も功を立てるたとえ。
ha|鴉雀無声|鴉雀|あじゃく|大勢がいても、物音が全くなく静まり返っていること。
ren|連袂辞職|連袂|れんべい|複数人が行動を共にして職を辞すること。
ho|鳳鳴朝陽|朝陽|ちょうよう|才徳のある者が時を得て世に現れること。
ge|鯨飲馬食|鯨飲|げいいん|酒を多量に飲み、盛んに食べること。
`.replace('ren|連袂辞職|連袂|れんべい|複数人が行動を共にして職を辞すること。','ren|渇驥奔泉|渇驥|かっき|のどの渇いた名馬が泉に走るような勢いのある筆運び。'));
const idiomBank=idioms.map(([,word,part])=>word.replace(part,'〈'+part+'〉')).sort();
const idiomItems=idioms.map(([key,word,part,kana,clue])=>item('idiom-meaning',key,{
  type:'reading-choice',word:clue,answer:kana,requireHiragana:true,kanaBank:idiomBank,idiomWord:word,
  instruction:'意味に合う熟語を選び、〈 〉の内側だけをひらがなで答えましょう。',explanation:word+'の〈'+part+'〉は「'+kana+'」。'+clue,
}));

const pairRows=rows(`
s|瞻仰|せんぎょう|瞻|み|人々は一斉に頭上の峰を仰ぎ□た。|「瞻る」は仰ぎ見る。
k|恍惚|こうこつ|惚|ほ|青年は旅先で出会った人にすっかり□れ込んだ。|「惚れる」は強く心を引かれる意味。
r|濫用|らんよう|濫|みだ|決めごとを口実に、権限を□りに使うことは許されない。|「濫りに」の漢字部分。むやみなこと。
sh|逍遙|しょうよう|遙|はる|湾内を見下ろす丘から、□か遠方に船が見えた。|「遙か」の漢字部分。遠いさま。
g|啓沃|けいよく|沃|そそ|師は教え子の心田に知識を□いで育てた。|「沃ぐ」は水などを注ぎうるおす。
`.replace('sh|逍遙|しょうよう|遙|はる|湾内を見下ろす丘から、□か遠方に船が見えた。|「遙か」の漢字部分。遠いさま。','sh|嘱望|しょくぼう|嘱|たの|高齢になった主人は、子に家の行く末を□んだ。|「嘱む」の漢字部分。物事を頼み託す。').replace('g|啓沃|けいよく|沃|そそ|師は教え子の心田に知識を□いで育てた。|「沃ぐ」は水などを注ぎうるおす。','g|紆曲|うきょく|紆|ま|道を右に□げて、山の裾を回り込ませることにした。|「紆げる」は曲げること。'));
const pairItems=pairRows.map(([key,word,kana,char,kun,clue,note])=>item('onkun',key,{
  instruction:'熟語は音読み、一字は文に合う訓読みを答えましょう。送り仮名は書きません。',explanation:explain(word,kana,note),
  items:[reading([word,kana,'音　□']),reading([char,kun,'訓　'+clue],{explanation:note})],
}));

const relations=rows(`
at1|慵懶|勤勉|きんべん|対義語|気だるく怠けがちなさまと、まじめに励むさま。
at2|豪奢|質朴|しつぼく|対義語|非常にぜいたくなことと、飾り気がないさま。
at3|暫定|恒久|こうきゅう|対義語|ここでは仮に適用する措置と、長く続ける措置を対比する。
at4|潤沢|枯渇|こかつ|対義語|資金や資源に十分な余裕がある状態と、尽きてしまった状態を対比する。
at5|蜂起|鎮定|ちんてい|対義語|ここでは一斉に決起することと、騒ぎを平らげることを対比する。
si1|忿懣|憤慨|ふんがい|類義語|不満や怒りを強く抱く意味が共通する。
si2|拝跪|跪拝|きはい|類義語|ひざまずいて拝する意味が共通する。
si3|衰頽|衰微|すいび|類義語|勢いや力が失われていく意味が共通する。
si4|愉悦|欣悦|きんえつ|類義語|うれしく思う意味が共通する。
si5|放擲|投棄|とうき|類義語|ここでは物を投げ捨てる意味が共通する。
`.replace('si2|拝跪|跪拝|きはい|類義語|ひざまずいて拝する意味が共通する。','si2|懇請|切願|せつがん|類義語|切実に願い求める意味が共通する。'));
const relationBank=relations.map(row=>row[3]).sort();
const relationItems=relations.map(([key,word,answer,kana,kind,note])=>item('relations',key,ink(answer,{
  word,before:word+'　',after:'',blankWithoutReading:true,sharedKanaBank:relationBank,reviewKind:kind,
  instruction:'「'+word+'」の'+kind+'を候補から選び、漢字で書きましょう。',explanation:word+'と'+explain(answer,kana,note),
})));

const proverbs=build('full3','proverbs',`
p01|青眼|せいがん|人を好意のある目で迎えることを「□をもって遇する」という。|黒目を向けて相手をまともに見る意。「白眼」の対。
p02|瑠璃|るり|「□も玻璃も照らせば光る」は、優れたものは機会を得れば長所を現すというたとえだ。|瑠璃と玻璃は、光を受けて美しく輝く宝物とされる。
p03|荊妻|けいさい|自分の妻をへりくだって呼ぶとき、古い表現では「□」という。|妻の質素なかんざしを荊で作ったとする表現。
p04|兎|うさぎ|昔の待ちぼうけの教訓で、偶然の利益をもう一度当てにすることを「株を守りて□を待つ」とたとえる。|切り株に兎が当たった偶然が繰り返されると待ち続けた故事。
p05|駟馬|しば|一度口に出した言葉は取り返せないことを「一言既に出ずれば□も追い難し」という。|駟馬は一台の車を引く四頭の馬。
p06|蝸角|かかく|ごく小さな利害をめぐる争いを「□の争い」という。|カタツムリの触角に住む者同士が争う故事。
p07|醍醐|だいご|深い味わいや面白さを「□味」という。|乳を精製した最高のものに由来する。
p08|矍鑠|かくしゃく|老いても元気なさまを「老いてますます壮なるべし」といい、姿を「□としている」と表す。|年をとっても元気なさま。
p09|鶴|つる|大勢の議論を一言で決める発言には、「□の一声」と呼ばれるものがある。|大勢の意見を制する有力者の一言。
p10|薹|とう|時季が過ぎることを「□が立つ」とも表す。|野菜の花茎が伸びて食べ頃を過ぎることから。
`.replace('p03|荊妻|けいさい|自分の妻をへりくだって呼ぶとき、古い表現では「□」という。|妻の質素なかんざしを荊で作ったとする表現。','p03|郢書|えいしょ|誤りを無理に理由づけることを「□燕説」とたとえる。|手紙に誤って混じった指示を、読み手が無理に解釈した故事。')
  .replace('p07|醍醐|だいご|深い味わいや面白さを「□味」という。|乳を精製した最高のものに由来する。','p07|寸陰|すんいん|わずかな時間も大事にせよという「一寸の光陰軽んずべからず」の光陰を縮めて、□を惜しむとも言う。|「寸陰」はごくわずかな時間。')
  .replace('p08|矍鑠|かくしゃく|老いても元気なさまを「老いてますます壮なるべし」といい、姿を「□としている」と表す。|年をとっても元気なさま。','p08|尺蠖|しゃっかく|次に伸びるためいったん身をかがめることを「□の屈するは以て伸びんことを求むるなり」とたとえる。|シャクトリムシが体を曲げてから伸ばすことによる。'));

const passages=[
  {
    title:'雪代の水門',
    text:'〔鶏鳴〕、雪解けの水が里の【堰】に押し寄せた。番人は【蓑】を着け、〔頑丈〕な綱を引いて水門を少し開いた。土手に打った【杭】は激しく揺れたが、水は畑へあふれず、川の〔瀬〕へ戻った。水門の奥では大きな石の〔崩落〕があったらしい。銅の【鉦】を鳴らして家々に知らせ、外れた板を【楔】で留めると、水音は次第に〔幽咽〕と聞こえるほど小さくなった。',
    w:`
a1|堰|せき|水をせき止めたり、流れを別方向へ導いたりする施設。
a2|蓑|みの|わらなどを編んだ昔の雨具。
a3|杭|くい|地面に打ち込んで境や支えにする棒。
a4|鉦|かね|打って鳴らす金属製の楽器。この場面では警報に用いる。
a5|楔|くさび|すき間に打ち込んで物を固定するもの。
`,
    r:`
a6|鶏鳴|けいめい|鶏が鳴く明け方。鶏の鳴き声のことも指す。
a7|頑丈|がんじょう|丈夫で壊れにくいこと。
a8|瀬|せ|川が浅くなり、水の流れが目立つ所。
a9|崩落|ほうらく|崩れて落ちること。
a10|幽咽|ゆうえん|細く、むせぶような音がすること。
`,
  },
  {
    title:'山寺の文庫',
    text:'〔縹渺〕たる雲海を背に、山の古寺へ上った。玄関の【沓】を脱ぎ、僧の案内で【庫裏】の奥にある文庫へ入った。〔黴臭い〕棚には古い文書が重なり、【葛籠】のふたは軋んだ。僧は古図の〔傍注〕を指して、昔この山を越えた旅人の〔踪跡〕を語った。夕べ、【灯籠】に火を入れ、【杖】を手に門外へ出ると、谷の雲は闇に〔消尽〕していた。',
    w:`
b1|沓|くつ|足に履くもの。ここでは古い履物。
b2|庫裏|くり|寺の台所。また僧侶の居所をいう。
b3|葛籠|つづら|竹などを編んで作ったふた付きの物入れ。
b4|灯籠|とうろう|火をともす器具。「灯篭」という表記も見られる。
b5|杖|つえ|手に持ち、歩行のとき体を支える棒。
`,
    r:`
b6|縹渺|ひょうびょう|かすかで、はっきりと見えないさま。
b7|黴臭い|かびくさい|かびが生えたような臭いを感じること。
b8|傍注|ぼうちゅう|文章や図などの傍らに書く注。
b9|踪跡|そうせき|人などが行き来したあと。足取り。
b10|消尽|しょうじん|すっかり消えてなくなること。
`,
  },
];
const articleItems=passages.flatMap(({title,text,w,r})=>{
  const writes=rows(w);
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
    ...rows(r).map(([key,word,kana,note])=>item('article-read',key,{
      ...reading([word,kana,context(word)]),instruction:'文章を読み、下線部の読みをひらがなで答えましょう。',
      explanation:explain(word,kana,note),passageId:title,
    })),
  ];
});

export const formats = [...choiceItems,...fillItems,...idiomItems,...pairItems,...relationItems,...proverbs,...articleItems];
