import {elementaryLanguageTarget} from './elementary-language-review.mjs';

const writingRows=new Map(`
危険|先の 見えない カーブなので、ここで 道を わたるのは □だ。
宇宙|夜、空に 見える 星も □に ある。
内閣|ニュースで、新しい □の 大臣が 発表された。
看病|熱を 出した 弟の □を する ため、母は そばに いた。
指揮|先生が 両手を 動かして、合唱の 速さを □した。
子供|この 本は、字が 大きいので □も 読みやすい。
故郷|長い 旅を 終え、生まれ育った □に 帰った。
警察|道で ひろった さいふを、□に とどけた。
権利|だれにも、自分の 意見を 自由に 話す □が ある。
憲法|国の きまりの 基本に なる □を、社会の 授業で 学んだ。
皇后|この 絵には、明治天皇と □が ならんで えがかれている。
紅葉|秋の 山へ、赤や 黄に 色づいた □を 見に 行った。
穀物|倉には 米や 麦などの □が 置いてあった。
姿勢|いすに すわったら、背すじを のばして □を 正した。
雑誌|旅行の 写真が のった □を、本屋で 買った。
磁石|□を 近づけると、鉄の くぎが くっついた。
宗教|世界には、さまざまな 教えや いのり方を もつ □が ある。
心臓|走った あとは、血液を 送り出す □が 速く 動く。
内臓|胃や 肺など、体の 中で はたらく □を 理科で 学んだ。
小腸|胃の あとに つづく □では、食べ物の 栄養を 取りこむ。
運賃|バスを おりる 前に、かかった □を はらった。
討論|発表の あと、おたがいの 意見を 出し合って □した。
政党|選挙の 前に、それぞれの □が 政治の 方針を 発表した。
俳句|春の 風を 思い出し、五・七・五の □を 作った。
秘密|おどろかせる 計画を 立てたので、当日まで □に する。
模型|船の 形を 調べて、小さな □を 作った。
図書室|学校の □で、読みたい 本を 二さつ かりた。
反作用|ふうせんから 空気を 後ろに 出すと、□で ふうせんは 前に 動く。
保健室|休み時間に 足を すりむき、□で 手当てを 受けた。
不自然|この 絵では、光と かげの 向きが □だ。
均等|同じ 大きさになるよう、大きな 石けんを □に 分けた。
`.trim().split('\n').map(line=>line.split('|')));

// The kana outside the blank stays in the sentence when the tested form ends mid-word.
const okuriRows=new Map(`
大きい|となりの 町には、わたしたちの 町より □ 公園が ある。
小さい|この いすは、大人には □けれど、子どもには ちょうど よい。
正しい|道を まちがえないように、地図で □ 方へ 進む。
白い|木の えだに □ 雪が つもっている。
遠い|駅から □ので、家まで バスに のった。
楽しい|みんなで 歌を 歌う 時間は □。
丸い|工作に 使う □ 石を、川の そばで ひろった。
強い|昼から □ 雨が ふり始めた。
近い|家から □ 店まで、歩いて 買い物に 行った。
古い|おじいさんが 使っていた □ 時計を 見せてもらった。
広い|今日は いつもより □ へやで、音楽の 練習を した。
考え|二つの やり方から、どちらが 早いか □ます。
高い|木の □ ところに、鳥の すが ある。
黒い|□ ペンで、白い 紙に 名前を 書いた。
作り|休みの日に、紙で 風車を □ます。
少ない|冬は 日の 当たる 時間が □。
新しい|ころんで 服が よごれたので、□ 服に 着がえた。
晴れ|夜には 雨が やみ、朝に なると □ました。
切り|大きな 紙を、はさみで 四つに □ます。
多い|この 時間の バスは、のっている 人が □。
長い|冬の 夜は 夏の 夜より □。
当たり|風で とんだ 紙が、顔に □ました。
答え|計算の □を、もう 一度 たしかめた。
同じ|青い かさと 赤い かさは、色は ちがうが 大きさは □だ。
悪い|体の ぐあいが □ので、今日は 家で 休む。
安い|こわれた 時計を 直すほうが、新しく 買うより □。
寒い|山の 上は 風が ふいて □ので、上着を 着た。
苦い|薬を のんだ あと、しばらく □ 味が つづいた。
軽い|この かばんは、見た目より □。
幸せ|家の 人と いっしょに 食事を する ときが □だ。
祭り|夏の □では、広場に ちょうちんが ならぶ。
始まる|会が □ので、早めに いすへ すわった。
写し|図書室の 本から、大切な 文だけを ノートに □ます。
守り|教室を 使う ときは、決められた きまりを □ます。
取り|大きい おさらを、箱の 中から □ます。
習い|秋から、先生に 習字を □ます。
重い|□ 荷物は、二人で はこんだ。
暑い|□ 日は、すずしい 場所を 見つけて 休む。
深い|雪が □ 道は 通れないので、べつの 道を えらんだ。
速い|弟は 走るのが □ので、いつも 先に ゴールする。
代わり|当番の 友だちが 休んだので、□に 黒板を けしました。
短い|出発までの □ 時間に、荷物を そろえた。
調べ|出かける 前に、帰りの 電車の 時間を □ます。
等しい|二つの ひもの 長さを はかると、どちらも □。
悲しい|楽しみに していた 遠足が なくなって □。
美しい|雪の あとに 見えた 山の けしきは □。
平ら|つみ木で 遊ぶ ときは、□な 板の 上に のせる。
落ち|たなの はしから、えんぴつが ゆかに □ました。
流れ|強い 雨で、道の すみに 水が □ました。
共に|きょうは 友だちと □、会の 手つだいを した。
群れ|林の 木に、鳥の □が 集まった。
建て|古い 家を 取りこわした 場所に、来年 新しい 家を □ます。
固い|チームは、□ だんけつで、さいごまで 力を 合わせた。
香り|焼きたての パンの □が、台所に 広がった。
最も|三つの 道の 中で、駅まで □ 近い 道を 通った。
残り|使った 紙を しまうと、白い 紙が 二まい □ました。
辞める|長く つづけた 会社の 仕事を □ 人から、別れの あいさつが あった。
周り|畑の □に、動物が 入らないよう さくを 作った。
初め|家で 育てた 花が、今日 □て さいた。
焼き|集めた くりを、火で □ます。
静か|雨が やむと、外は すっかり □に なった。
折り|手紙を 二つに □ます。
浅い|水が □ ところで、小さい 子と 水遊びを した。
低い|荷物は ゆかから □ たなに 置くと、取り出しやすい。
必ず|道を わたる ときは、□ 左右を たしかめます。
付け|ふたに、名前を 書いた しるしを □ます。
無い|書こうと したけれど、メモする 紙が 一まいも □。
良い|これなら 長く 使える。とても □ 品物だ。
冷たい|水に 氷を 入れると、□ 飲み物に なった。
囲い|花だんの 回りを、木の いたで □ます。
快い|雨が やんで、まどから 入る 風が □。
確か|電気を 消したか どうか、家を 出る 前に □めます。
限り|休み時間には □が あるので、一つだけ 遊びを えらんだ。
厚い|冬の コートは、春に 着る 上着より 布が □。
織り|色の ちがう 糸を くみ合わせて、しまもようの 布を □ます。
勢い|ふたを はずすと、水が □よく とび出した。
造り|町の 人は、川を わたれるように 木の 橋を □ました。
独り|友だちが みんな 帰ると、教室で □ぼっちに なった。
豊か|雨が ほどよく ふり、今年は □な 実りに なった。
余り|四人に 同じ 数を 配ると、カードが 二まい □ました。
割り|からの かたい くるみを、道具で □ます。
巻き|使い終わった ホースを、円を 作るように □ます。
降り|夕方に なると、山から 白い 雪が □始めた。
刻み|にんじんを 細かく □ます。
若い|川べりには、今年 うえた □ 木が ならんでいる。
垂れ|水を 入れすぎて、コップの ふちから 水が □ています。
装い|春は、明るい 色の □で 出かけた。
尊い|どの 人の 命も □と、先生は 話した。
暖か|日が 入ると、ろうかも □いです。
痛い|かたい いすに 長く すわっていると、こしが □。
難しい|初めての 曲なので、さいごの 部分を ひくのが □。
幼い|□ 弟は、まだ 一人で くつを はけない。
`.trim().split('\n').map(line=>line.split('|')));

const visibleContinuation=new Map([['確か','め'],['暖か','い'],['初め','て']]);

function inScope(text,curriculum,schoolGrade) {
  return (text.match(/\p{Unified_Ideograph}/gu)||[]).every(c=>curriculum.glyphs[c]?.grade<=schoolGrade);
}

export function elementaryWritingContexts(bank,curriculum,existing,readingRows) {
  if (bank.kankenGrade>8) return [];
  const readingContexts=new Map(readingRows.split('\n').map(line=>{
    const [word,reading,sentence]=line.split('|');
    return [word+'/'+reading,sentence];
  }));
  const occupied=new Set(existing.map(row=>row.target.key));
  const result=[];
  for (const q of bank.questions) {
    if (q.practiceOnly || q.examOnly || q.examLegacy || q.retired ||
        !['sentence-writing','okurigana'].includes(q.sectionId)) continue;
    for (const [index] of (q.items||q.pair||[q]).entries()) {
      const t=elementaryLanguageTarget(q,index);
      if (!t || occupied.has(t.key)) continue;
      const okuri=t.family==='okurigana';
      const sentence=okuri ? okuriRows.get(t.word) :
        writingRows.get(t.word)||readingContexts.get(t.word+'/'+t.reading);
      if (!sentence || sentence.split('□').length!==2 ||
          !inScope(sentence+t.word,curriculum,bank.schoolGrade)) continue;
      const [before,after]=sentence.split('□');
      const continuation=visibleContinuation.get(t.word);
      if (okuri && continuation && !after.startsWith(continuation)) continue;
      occupied.add(t.key);
      result.push({
        id:'elementary-writing-context-'+bank.kankenGrade+'-'+t.word+'-'+t.reading+(okuri?'-'+t.kind:''),
        sectionId:q.sectionId,type:'handwriting',answer:okuri?t.kanji:t.word,reading:t.reading,
        before,after,boxes:t.boxes,practiceOnly:true,requireHiragana:t.requireHiragana,
        ...(okuri ? {kanaTail:t.tail,givenKanji:t.givenKanji,acceptedKanaTails:t.acceptedKanaTails,
          requireWholeAnswer:t.requireWholeAnswer} :
          t.word==='子供' ? {practiceWritingVariant:'子ども'} : {}),
      });
    }
  }
  return result;
}
