const kanji = value => String(value ?? '').match(/\p{Unified_Ideograph}/gu) || [];
const partsOf = question => question.items || question.pair || [question];

export function practiceTargets(question) {
  if (question.sectionId === 'radical-pair') return kanji(question.target);
  return partsOf(question).flatMap(part => {
    if (part.char) return kanji(part.char);
    if (['handwriting','correction','compound-build'].includes(part.type)) return kanji(part.answer);
    if (part.type === 'choice-generic') {
      if (['kanji-choice','compound'].includes(question.sectionId)) return kanji(part.answer);
      return kanji(part.word?.split('（')[0]);
    }
    return kanji(part.target || part.word || question.word);
  });
}

const rows = [
  ['sound-pair',5,`
郵便|ゆう・びん|音・音
臨時|りん・じ|音・音
縮図|しゅく・ず|音・音
論点|ろん・てん|音・音
値段|ね・だん|訓・音
絵巻|え・まき|音・訓
船便|ふな・びん|訓・音
絹糸|きぬ・いと|訓・訓
背骨|せ・ぼね|訓・訓
窓口|まど・ぐち|訓・訓
片道|かた・みち|訓・訓
胸元|むな・もと|訓・訓
乳歯|にゅう・し|音・音
樹木|じゅ・もく|音・音
展望|てん・ぼう|音・音
`],
  ['sound-pair',6,`
条件|じょう・けん|音・音
規則|き・そく|音・音
査定|さ・てい|音・音
断面|だん・めん|音・音
適温|てき・おん|音・音
経路|けい・ろ|音・音
液体|えき・たい|音・音
空港|くう・こう|音・音
夕飯|ゆう・はん|訓・音
試合|し・あい|音・訓
`],
  ['homophone',5,`
しょう|承|先生の□認を受けてから発表する。|傷|試合中に転んで負□した。
そう|奏|音楽会で笛を演□する。|装|作業に必要な□備を確認する。
こう|鋼|□鉄の板を細く切る。|降|一日の□水量を記録する。
き|危|暗い道は足元が見えず□険だ。|揮|練習した力を本番で発□した。
たん|担|班ごとに係を分□する。|探|海の底を調べるため、□査機を使う。
し|姿|いすに深くこしをかけ、□勢を正す。|詞|新しい歌の歌□を覚える。
ひ|批|新聞で政策に対する□判を読む。|否|申し出を受けるか□か、明日までに決める。
せい|聖|□火が競技場へ運ばれた。|盛|人が次々と集まり、祭りは□大になった。
けい|敬|目上の人に□語を使う。|警|強い雨のため、気象台が□報を出した。
じゅん|純|まじりけのない□金のメダルを見る。|順|早く来た□番に教室へ入る。
かん|巻|この本の上□を読み終えた。|簡|□単な道具なら家で作れる。
よう|幼|公園に□児向けの遊び場がある。|様|体育館の□子を見に行く。
せん|泉|山の近くの温□に入る。|宣|校長先生が開会を□言した。
じ|磁|北を知るため□石を使う。|次|本の目□を開く。
`],
  ['homophone',6,`
こう|航|船の□路を地図で調べる。|構|橋がどんな□造かを学ぶ。
しょう|証|できごとを見た人の□言を聞く。|賞|作文が入□した。
か|価|代金を出す前に□格を見る。|可|この場所で写真をとるには許□がいる。
けん|検|道具に問題がないか点□する。|件|先月の相談は十□あった。
こう|効|方法を変えた□果が出た。|耕|春の田で米を□作する。
さい|採|係がテストを□点した。|際|多くの国が国□会議に集まる。
だん|団|公園で合唱□が歌う。|断|二つの案から一つを選ぶ決□をした。
`],
  ['relations',5,`
対義語|登場|□場|たい|退
対義語|公的|□的|し|私
類義語|まちがい|□り|あやま|誤
類義語|着任|□任|しゅう|就
類義語|作者|□者|ちょ|著
類義語|新しく作る|□作|そう|創
類義語|たしかめる|確□|にん|認
`],
  ['relations',6,`
対義語|順境|□境|ぎゃく|逆
対義語|加速|□速|げん|減
類義語|ねだん|□格|か|価
類義語|見通すこと|予□|そく|測
類義語|ねらい|目□|てき|的
類義語|土地をうつること|移□|てん|転
類義語|ゆるし|許□|か|可
対義語|出席|□席|けっ|欠
対義語|点火|□火|しょう|消
対義語|新式|□式|きゅう|旧
対義語|地上|地□|か|下
類義語|解説|説□|めい|明
類義語|永久|永□|えん|遠
類義語|快晴|晴□|てん|天
類義語|支給|給□|ふ|付
`],
  ['antonym',7,`
反対のことば|温水|□水|れい|冷
反対のことば|外側|□側|うち|内
反対のことば|上流|□流|か|下
反対のことば|勝つ|□ける|ま|負
反対のことば|温める|□ます|さ|冷
反対のことば|初回|最□回|しゅう|終
`],
  ['four-kanji',5,`
起承転結|承|しょう|物語を四つの流れに分ける考え方。
臨機応変|臨|りん|場面に合わせてやり方を変えること。
一心同体|体|たい|気持ちが一つになり、同じように行動すること。
自業自得|業|ごう|自分の行いの結果を自分で受けること。
表裏一体|裏|り|二つのものが切りはなせないこと。
舌先三寸|舌|した|口先だけで、うまいことを言うこと。
意気投合|投|とう|おたがいの考えや気持ちが合うこと。
完全無欠|欠|けつ|不足や問題が一つもないこと。
`],
  ['correction',5,`
宣|選|委員長が開始を□言した。
派|波|調査のために隊員を島へ□けんした。
展|転|去年の作品を□示する。
優|有|最後の試合に勝ち、□勝した。
訪|方|休みの日に祖父の家を□れた。
暮|墓|日が□れる前に帰る。
訳|約|英語の手紙を日本語に□す。
脳|能|人の□がどんな働きをするか学ぶ。
誠|成|失敗した理由を□実に伝える。
縮|宿|服が洗うと□んでしまった。
`],
  ['reading-pair',7,`
管|かん|水道□を新しくする。|くだ|細い□から水が出る。
鏡|きょう|望遠□で遠い山を見る。|かがみ|□にうつる自分の顔を見る。
種|しゅ|鳥の□類を調べる。|たね|庭に花の□をまく。
節|せつ|食べ物のむだをへらし□約する。|ふし|たけの□を数える。
旗|き|体育館に国□をかざる。|はた|船に白い□を立てる。
`],
  ['reading-pair',8,`
植|しょく|□物の葉を調べる。|う|庭に木を□える。
進|しん|次の学年へ□級する。|すす|工事が□むようすを見た。
登|と|□山道の入り口を調べる。|のぼ|一歩ずつ山を□る。
豆|とう|□ふのみそしるを飲んだ。|まめ|半分に切った□を水につけた。
発|はつ|朝八時□の電車に乗る。|はっ|星を□見した人の名を調べる。
面|めん|紙の表□をさわる。|おも|水の□に月がうつる。
油|ゆ|植物□で目玉やきを作る。|あぶら|□をひいて肉をやく。
羊|よう|□毛から糸を作る。|ひつじ|原っぱに□のむれがいる。
`],
  ['kana-fill',9,`
強風|き□うふう|ょ|ゅゃっ
夕食|ゆうし□く|ょ|ゅゃっ
金魚|き□ぎょ|ん|うよっ
弱点|じ□くてん|ゃ|ゅょっ
日記|に□き|っ|んゃゅ
秋風|あきか□|ぜ|ざずぞ
海外|かい□い|が|やざだ
`],
  ['context',5,`
閉口|へいこう|同じいたずらが何度も続き、□した。
一念発起|いちねんほっき|□して、毎朝走ることにした。
以心伝心|いしんでんしん|二人は目が合うだけで通じる。まるで□だ。
苦心|くしん|短い言葉で思いを伝えるのに、□した。
一家言|いっかげん|植物の育て方については□を持っている。
成就|じょうじゅ|長く持ち続けた願いが□した。
郷土|きょうど|□に残る古い祭りについて調べる。
異議|いぎ|その決め方には□があると伝えた。
辞退|じたい|予定が重なったので出場を□した。
朗読|ろうどく|詩を声に出して□する。
展開|てんかい|物語がどう□するか予想した。
`],
  ['context',6,`
功績|こうせき|地いきに のこした□を調べた。
実質|じっしつ|休みをのぞくと、作業時間は□一時間だった。
改修|かいしゅう|古くなった体育館を□する。
急務|きゅうむ|安全な通学路を見つけることが□だ。
講演|こうえん|研究者の□を聞いた。
増減|ぞうげん|人口の□を表にまとめる。
快方|かいほう|病気は□に向かっている。
`],
  ['context',7,`
観察|かんさつ|芽が出るようすを□した。
愛着|あいちゃく|長く使った道具には□がある。
合唱|がっしょう|学年のみんなで□する。
照明|しょうめい|発表の前に会場の□を落とす。
時代|じだい|昔の□の道具を見る。
`],
  ['context',8,`
写真|しゃしん|海で見つけた貝の□をとる。
見物|けんぶつ|港に来た船を□する。
世話|せわ|学校で花の□をする。
係員|かかりいん|入り口で□に道を聞く。
`],
  ['context',9,`
親友|しんゆう|遠くにすむ□に手紙を書く。
内線|ないせん|となりのへやへ□でれんらくする。
`],
  ['context',10,`
草木|くさき|雨で□が ぬれている。
名人|めいじん|こままわしの □が わざを 見せる。
学力|がくりょく|□を つける。
空中|くうちゅう|しゃぼん玉が □に うかぶ。
`],
  ['compound',5,`
腹痛|ふくつう|おなかがいたむこと。
誤解|ごかい|別の意味に取りちがえること。
縮小|しゅくしょう|規模を前よりせまくすること。
刻印|こくいん|文字やしるしをほってつけること。
障害|しょうがい|進むときにさまたげになるもの。
処理|しょり|決めた手順で事がらをかたづけること。
操縦|そうじゅう|乗り物の動きを自分であやつること。
暖流|だんりゅう|海を移動する、まわりより温かい水のうごき。
投票|とうひょう|えらびたい人の名前などを紙に書いて出すこと。
沿岸|えんがん|海や川にそった陸地。
補足|ほそく|説明に欠けていたことをおぎなうこと。
模様|もよう|ぬのや紙などに見られるくり返しの形や色。
純金|じゅんきん|ほかの物がまじっていない、きん色のきんぞく。
貴重|きちょう|数が少なかったりして、ねうちが高いこと。
磁力|じりょく|じしゃくが物を引きつけたり、しりぞけたりするはたらき。
`],
  ['structure',5,`
吸血|下から上へ読むと意味が分かる
郵送|上の字が下の字を説明
操船|下から上へ読むと意味が分かる
晩秋|上の字が下の字を説明
難問|上の字が下の字を説明
呼吸|反対・対になる
忠誠|似た意味
困難|似た意味
`],
  ['three-kanji',6,`
無関□|しん|心
望□鏡|えん|遠
□刊紙|ちょう|朝
観□所|そく|測
無□任|せき|責
消□者|ひ|費
□線図|はい|配
大□領|とう|統
小□点|すう|数
□圧計|けつ|血
□化物|サン|酸
手数□|リョウ|料
□送船|ユ|輸
□住所|ゲン|現
有□性|コウ|効
□不足|カ|過
反□例|ヒ|比
□利用|サイ|再
□効果|ギャク|逆
新□線|カン|幹
`],
  ['three-kanji',7,`
学□会|ゲイ|芸
道□内|アン|案
工□品|ゲイ|芸
□関車|キ|機
□気球|ネツ|熱
信号□|キ|機
印□機|サツ|刷
□札口|カイ|改
□会話|エイ|英
加□器|ネツ|熱
楽□店|キ|器
□庫番|ソウ|倉
感□器|カク|覚
□業者|シツ|失
□文集|レイ|例
□内板|アン|案
□声期|ヘン|変
□化球|ヘン|変
□言板|デン|伝
地下□|テツ|鉄
分度□|キ|器
花時□|ケイ|計
□用書|シャク|借
□心力|キュウ|求
□音室|ロク|録
□力家|ド|努
天□水|ゼン|然
分□表|ルイ|類
文□書|ポウ|法
□金表|リョウ|料
受話□|キ|器
集音□|キ|器
教□書|カ|科
□書会|ドク|読
`],
  ['sentence-writing',5,`
幼少|ようしょう|祖母の□時代の写真を見た。
専念|せんねん|今月はけがの回復に□する。
推定|すいてい|地図から歩いたきょりを□する。
納入|のうにゅう|品物を期日までに□する。
操業|そうぎょう|この工場は来月から□を始める。
条約|じょうやく|二つの国が貿易の□を結ぶ。
初志|しょし|困ったときこそ□を忘れずにいたい。
格差|かくさ|地いきによる収入の□を調べた。
`],
  ['sentence-writing',6,`
精米|せいまい|お米は食べる分だけ□する。
耕地|こうち|この村では川ぞいに□が広がる。
建設|けんせつ|町では新しい橋を□する。
意義|いぎ|話し合いの□について考え直す。
`],
  ['sentence-writing',7,`
共通|きょうつう|二つの考えに□する点をさがす。
特産|とくさん|この町では梅が□品だ。
`],
  ['sentence-writing',8,`
開業|かいぎょう|駅前にパンの店を□した。
祭日|さいじつ|昔の□について本で調べる。
横着|おうちゃく|□をせず、使った物を元にもどす。
`],
  ['sentence-writing',9,`
内外|ないがい|学校の□をきれいにする。
`],
  ['sec6-word-write',10,`
大小|だいしょう|□の まるを ひとつずつ かく。
早口|はやくち|□で はなすと ききとりにくい。
下見|したみ|おでかけの ばしょを □した。
`],
  ['sec5-fill',10,`
中学|ち□うがく|ゅ|ゃょっ
女子|じ□し|ょ|ゃゅっ
火山|か□ん|ざ|ずぜぞ
`],
  ['homophone',8,`
よう|様|教室の□子を見に行く。|羊|□毛で温かい服を作る。
し|詩|先生が新しい□集を読んでくれた。|歯|入口で□科の先生に会った。
しょう|勝|さいごに□者が決まった。|章|本の第一□を読み終えた。
ちょう|帳|新しい手□を買う。|調|笛の□子をたしかめる。
かい|階|二□のわたりろうかへ行く。|開|□店は朝十時です。
`],
  ['onkun',7,`
鏡|きょう|音読み|鏡台
種|しゅ|音読み|種類
折|お|訓読み|折る
群|ぐん|音読み|群集
群|む|訓読み|群れる
照|しょう|音読み|照明
照|て|訓読み|照る
季|き|音読み|季節
街|がい|音読み|街灯
街|まち|訓読み|街を歩く
建|た|訓読み|建てる
器|うつわ|訓読み|器に入れる
径|けい|音読み|直径
清|せい|音読み|清流
清|きよ|訓読み|清い
静|せい|音読み|静止
静|しず|訓読み|静か
`]
];

const soundChoices = ['音・音','音・訓','訓・音','訓・訓'];
const structureChoices = ['反対・対になる','似た意味','上の字が下の字を説明','下から上へ読むと意味が分かる'];

function write(template,answer,reading) {
  const [before,after] = template.split('□');
  return {type:'handwriting',answer,reading,before,after,boxes:[...answer].length};
}

function read(template,target,answer) {
  const [before,after] = template.split('□');
  return {type:'reading-choice',target,answer,before,after};
}

function practiceWord(section,q) {
  if (section === 'sound-pair' || section === 'structure' || ['kana-fill','sec5-fill'].includes(section)) return q.word?.split('（')[0];
  if (section === 'onkun') return q.word?.split('）')[0];
  if (section === 'compound' && q.type === 'compound-build') return q.answer;
  if (['relations','antonym','three-kanji','four-kanji'].includes(section)) return q.before+q.answer+q.after;
  if (section === 'reading-pair') return q.target;
  return undefined;
}

export function addPracticeContent(bank,curriculum) {
  const grade = bank.kankenGrade;
  const extra = [];
  const usedWords = new Set(bank.questions.filter(q=>!q.retired && !q.examLegacy && !q.examOnly)
    .map(q=>[q.sectionId,practiceWord(q.sectionId,q)].join('/')));
  function add(section,key,item) {
    const word = practiceWord(section,item);
    const signature = section+'/'+word;
    if (word && usedWords.has(signature)) return;
    const chars = [...new Set(kanji(JSON.stringify(item)))];
    if (chars.some(char => !(curriculum.glyphs[char]?.grade <= bank.schoolGrade))) return;
    if (word) usedWords.add(signature);
    const id = 'k'+grade+'-practice-expansion-'+section+'-'+key;
    extra.push({id,sectionId:section,targetChars:chars,practiceOnly:true,practiceExtension:true,...item});
  }

  for (const [section,kyu,table] of rows) {
    if (kyu !== grade) continue;
    const entries = table.trim().split('\n').map(line => line.split('|'));
    for (const [a,b,c,d,e] of entries) {
      switch (section) {
        case 'sound-pair':
          add(section,a,{type:'choice-generic',word:a+'（'+b+'）',answer:c,choices:soundChoices});
          break;
        case 'onkun':
          add(section,a+b,{type:'choice-generic',word:a+'（'+b+'）　'+d,answer:c,choices:['音読み','訓読み']});
          break;
        case 'structure':
          add(section,a,{type:'choice-generic',word:a,answer:b,choices:structureChoices});
          break;
        case 'homophone':
          add(section,b+d,{type:'group',items:[write(c,b,a),write(e,d,a)]});
          break;
        case 'relations':
        case 'antonym':
          if (!(b+c).includes(e)) add(section,c.replace('□',e),{...write(c,e,d),cue:a+'　'+b,sampleGroup:a});
          break;
        case 'four-kanji':
          if (!d.includes(b) && a.indexOf(b)===a.lastIndexOf(b)) {
            add(section,a,{...write(a.replace(b,'□'),b,c),cue:d,practiceCue:true});
          }
          break;
        case 'three-kanji':
          add(section,a.replace('□',c),write(a,c,b));
          break;
        case 'compound': {
          const others = entries.filter(([word])=>word!==a).flatMap(([word])=>[...word]);
          const choices = [...new Set([...a,...others])].slice(0,8);
          add(section,a,{type:'compound-build',word:'（'+b+'）'+c,answer:a,firstChoices:choices,secondChoices:choices});
          break;
        }
        case 'correction':
          add(section,a,{type:'correction',answer:a,text:c.replace('□',b),position:[...c].indexOf('□')});
          break;
        case 'reading-pair':
          if (b!==d) add(section,a,{type:'group',target:a,items:[read(c,a,b),read(e,a,d)]});
          break;
        case 'sec5-fill':
        case 'kana-fill': {
          const [readingBefore,readingAfter] = b.split('□');
          add(section,a,{type:'reading-choice',subtype:'one-kana-fill',word:a,answer:c,readingBefore,readingAfter,choices:[c,...d]});
          break;
        }
        case 'sec6-word-write':
        case 'sentence-writing':
          add(section,a,write(c,a,b));
          break;
        case 'context':
          if (c.replace('□','').includes(a)) break;
          add(grade===10 ? 'sec1-reading' : 'reading',a,read(c,a,b));
          break;
      }
    }
  }
  return {...bank,questions:[...bank.questions,...extra]};
}
