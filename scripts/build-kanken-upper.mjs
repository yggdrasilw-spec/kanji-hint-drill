import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {sentenceBank} from '../sentences.mjs';
import {normalizeReading} from '../reading.mjs';
import {gradeFormats} from '../kanken/grade-formats.mjs';
import {opposing,similar,association,radicalFamilies,excludedRadicals,homophones,rows} from './kanken-content.mjs';
import {definitionSets,gradeNineRadicalWords,radicalPairs,sameSoundCompounds,spellingPairs,strokeEndings,threeCharacterWriting} from './kanken-exam-items.mjs';
import {formations,construction,three,quadParts,soundWords,correctionRows} from './kanken-vocabulary.mjs';
import {fillExamContexts,gradeFiveSoundWords,gradeSevenCompounds,homophoneTriples,upperRadicalWords} from './kanken-format-items.mjs';

const root = new URL('../',import.meta.url);
const {glyphs} = JSON.parse(await readFile(new URL('data/curriculum.json',root),'utf8'));
const {characters:shapeCharacters} = JSON.parse(await readFile(new URL('data/shape-components.json',root),'utf8'));
const extract = value => String(value).match(/\p{Unified_Ideograph}/gu) || [];
const unique = values => [...new Set(values)];
const gradeFor = char => glyphs[char]?.grade ?? Infinity;
const katakana = value => value.replace(/[ぁ-ゖ]/g,char => String.fromCharCode(char.charCodeAt(0) + 96));
const isHan = value => /^\p{Unified_Ideograph}$/u.test(value);
const readingOf = p => normalizeReading(p.reading);
const simple = rows(`
山|やま|登山|とざん|登山の計画を立てる。|山に雪が残る。
近|ちか|近所|きんじょ|近所の人にあいさつをする。|駅の近くに住む。
頭|あたま|先頭|せんとう|列の先頭に立つ。|頭にぼうしをかぶる。
海|うみ|海外|かいがい|海外のくらしを調べる。|海に夕日がしずむ。
家|いえ|家族|かぞく|家族で写真をとる。|家の前に花を植える。
明|あか|発明|はつめい|発明の歴史を知る。|明るいへやで本をよむ。
首|くび|首都|しゅと|日本の首都を地図でさがす。|首にマフラーをまく。
星|ほし|星座|せいざ|星座の形を調べる。|東の空に星が見える。
池|いけ|電池|でんち|時計の電池を入れかえる。|池に小さな魚がいる。
風|かぜ|台風|たいふう|台風にそなえる。|風で木の葉がゆれる。
楽|たの|音楽|おんがく|音楽の時間に歌を歌う。|楽しい遠足だった。
心|こころ|心配|しんぱい|帰りがおそくて心配だ。|心をこめて手紙を書く。
合|あ|合計|ごうけい|人数の合計をたしかめる。|くつの大きさがぴったり合う。
雪|ゆき|大雪|おおゆき|大雪で列車が止まった。|庭に雪がつもる。
切|き|親切|しんせつ|親切な人が道を教えてくれた。|はさみで紙を切る。
作|つく|作家|さっか|好きな作家の本をかりる。|工作でふねを作る。
売|う|売店|ばいてん|売店でお茶を買う。|お店で米を売る。
教|おし|教室|きょうしつ|教室のまどを開ける。|道を教えてください。
通|とお|通学|つうがく|毎日の通学で橋をわたる。|道を通って家に帰る。
毎|ごと|毎日|まいにち|毎日、日記を書く。|人ごとに好みがちがう。
開|ひら|開会|かいかい|開会のあいさつをする。|本を開いて読む。
表|おもて|表現|ひょうげん|気持ちを絵で表現する。|紙の表に名前を書く。
植|う|植物|しょくぶつ|植物の育ち方を記録する。|庭に木を植える。
重|おも|体重|たいじゅう|毎月、体重をはかる。|重い荷物を運ぶ。
運|はこ|運動|うんどう|朝の運動を続ける。|机を二人で運ぶ。
美|うつく|美術|びじゅつ|美術の展示を見る。|美しい景色が広がる。
決|き|決心|けっしん|最後まで走ると決心した。|行き先を決める。
調|しら|調子|ちょうし|楽器の調子を整える。|地図で場所を調べる。
消|け|消火|しょうか|消火のために水を使う。|電気を消して帰る。
深|ふか|深海|しんかい|深海の生き物を調べる。|井戸が深くて底が見えない。
寒|さむ|寒冷|かんれい|寒冷な地方に雪が多い。|今朝は外が寒い。
落|お|落下|らっか|ものが落下しないようにとめる。|木から実が落ちる。
緑|みどり|緑茶|りょくちゃ|温かい緑茶をいれる。|緑の絵の具を使う。
拾|ひろ|拾得|しゅうとく|拾得物をとどける。|落ちたごみを拾う。
無|な|無事|ぶじ|夕方に無事に帰る。|心配は無い。
利|き|便利|べんり|便利な道具を使う。|左の手が利く。
`).filter(row => !['雪','毎','明'].includes(row[0]) && !(row[0]==='切' && row[2]==='親切' && row[3]!=='しんせつ'));

const chooseRows = rows(`
坂|板|さか|長い＊を自転車で上る。
地|池|ち|＊図で場所をたしかめる。
週|周|しゅう|来＊は学校の行事がある。
晴|清|は|朝になって空が＊れた。
計|形|けい|日記に＊画を書いた。
合|会|かい|クラスでお楽しみ＊を開く。
答|当|とう|＊番が教室の前に立つ。
書|所|しょ|図＊室で本を返す。
科|家|か|理＊の時間に温度をはかる。
楽|学|がく|新しい学校に入＊する。
園|遠|えん|公＊でなわとびをする。
組|祖|そ|＊父と買い物に出かける。
島|鳥|とう|小さな＊に船がつく。
親|新|しん|＊しい長ぐつを買った。
外|多|がい|海＊のくらしを本で知る。
輪|和|わ|みんなで＊になっておどる。
折|雪|お|色紙を半分に＊る。
路|露|ろ|道＊を安全にわたる。
課|果|か|放＊後に図書室へ行く。
静|清|せい|＊書の前に下書きを直す。
管|官|かん|水道＊を取りかえる。
象|像|ぞう|公園に銅＊を立てる。
治|辞|じ|紙の＊書で意味を調べる。
健|建|けん|＊康のために歩く。
史|士|し|昔のことを歴＊で学ぶ。
票|表|ひょう|表に印をつけて投＊する。
章|賞|しょう|本の次の＊を読む。
航|候|こう|飛行機の＊路を調べる。
議|義|ぎ|会＊で学校の行事を話し合う。
芽|歯|め|種から＊が出る。
初|所|しょ|最＊のページを読む。
橋|教|はし|川にかかる＊をわたる。
測|則|そく|温度の変化を観＊する。
`).filter(([a]) => !['計','合','答','楽','組','輪','島','親','静','象','治'].includes(a));

const youngChoices = rows(`
池|地|いけ|こうえんの＊に、かもが いた。
場|馬|ば|みんなで あそぶ あそび＊。
毎|海|まい|＊日、朝ごはんを 食べます。
海|毎|うみ|夏休みに ＊で およぎました。
星|生|ほし|よるの 空に ＊が 見えました。
牛|午|うし|ぼくじょうで ＊を 見ました。
午|牛|ご|＊前十時に、いえを 出ます。
今|会|いま|＊から、外へ あそびに 行きます。
会|今|かい|おたのしみ＊で、歌を うたいました。
父|交|ちち|わたしの ＊は、パンを 作るのが すきです。
刀|力|かたな|むかしの ＊の えを 見ました。
力|刀|ちから|はこを もつのに ＊が いりました。
間|聞|あいだ|森と 山の ＊を 川が ながれます。
聞|間|き|耳を すまして 音を ＊きました。
岩|石|いわ|海べの 大きな ＊の 上に とりが いた。
岩|岸|いわ|山で 大きな ＊を 見つけました。
理|里|り|＊かの 時間に 生きものを しらべます。
白|百|しろ|＊い ぼうしを かぶります。
百|白|ひゃく|十が 十こで ＊に なります。
石|右|いし|川で まるい ＊を ひろいました。
右|石|みぎ|道を ＊に まがります。
名|各|な|ノートに ＊まえを かきました。
点|店|てん|テストで 九十＊を とりました。
店|点|みせ|まちの ＊で 本を 買いました。
青|春|あお|空を ＊く ぬりました。
春|青|はる|＊に なると 花が さきます。
近|返|ちか|学校の ＊くに 公園が あります。
返|近|かえ|本を かりたところへ ＊しました。
語|話|ご|英＊の 歌を ききましょう。
記|話|き|夏休みの 日＊を かきました。
`);
const extraHomophones = rows(`
しゅう|学シユウした字を今日も書く。|習|今シユウの予定を決める。|週
あう|店の前で友だちとアう。|会|ひもと穴の大きさがアう。|合
かえる|日がしずむ前に家へカエる。|帰|本を図書室にカエす。|返
あつい|アツい日は水を飲む。|暑|アツいお茶を少しさます。|熱
はやい|朝ハヤい時間に出発する。|早|弟は足がハヤい。|速
ちょう|店がならぶチョウ内を歩く。|町|予定を手チョウに書く。|帳
き|空キを入れかえる。|気|文を日キにまとめる。|記
せい|セイ門の横に桜がある。|正|三年セイが植木ばちを運ぶ。|生
たん|その問題への答えはかんタンだ。|単|タンい時間で用意する。|短
きょう|教室でキョウ科書を読む。|教|兄弟で今日の話をする。|兄
こう|コウ園へ散歩に行く。|公|コウ通量の多い道をさける。|交
かい|本のあらすじを紹カイする。|介|屋上へカイ段で上がる。|階
かい|カイがらで遊ぶ。|貝|三カイの教室に行く。|階
せん|紙に太いセンを引いた。|線|港に着くと、セン長があいさつをした。|船
しょう|小学校の先生になる。|小|商店で果物を買う。|商
どう|ドウ物を観察する。|動|ドウ路をわたる。|道
じ|ジ間をしらべてから出る。|時|ジ分の服をたたむ。|自
かん|感想を図書カンで書く。|館|新しい望遠鏡で月をカン察する。|観
はん|夕ハンのしたくをする。|飯|言葉の意味がハン対です。|反
く|家族で市内の西クに住む。|区|小説の主人公がク労を重ねる。|苦
こう|先生がコウ門で子どもをむかえる。|校|コウ園の池に鳥が来た。|公
じょう|野球ジヨウで試合をする。|場|子犬がジヨウ手におすわりした。|上
くん|野球の特クンをして帰る。|訓|絶滅した恐竜は地上にクン臨した。|君
さん|おやつを買う前に計サンする。|算|夕方に家族でサン歩に行く。|散
せき|電車のセキにすわる。|席|宝セキの色が光に当たってかわる。|石
かい|豆を食べる会に出る。|会|紙のカイ答らんに名前を書く。|解
`).filter(([kana])=>kana!=='きょう');
const radicalCorrection = new Map([['病','疒']]);
const normalizeRadical = glyph => radicalCorrection.get(glyph) || glyph;
const categorize = {対:'反対・対になる',近:'似た意味',修:'上の字が下の字を説明',動:'下から上へ読むと意味が分かる'};
const kanaPieces = ['き','し','つ','ち','ゆ','い','う','ん','っ','ゃ','ゅ','ょ','じ','び','ぽ'];
const compoundReadings = Object.fromEntries(rows(`
第一|だいいち
一週|いっしゅう
臣下|しんか
下山|げざん
通学|つうがく
学校|がっこう
意見|いけん
見学|けんがく
漢字|かんじ
字典|じてん
電車|でんしゃ
車輪|しゃりん
相手|あいて
手本|てほん
改正|かいせい
正直|しょうじき
昨日|きのう
日記|にっき
絵本|えほん
本州|ほんしゅう
望遠|ぼうえん
遠足|えんそく
司会|しかい
会議|かいぎ
記録|きろく
時計|とけい
計算|けいさん
入場|にゅうじょう
場所|ばしょ
地図|ちず
図書|としょ
直径|ちょっけい
交通|こうつう
夕方|ゆうがた
方法|ほうほう
安全|あんぜん
全体|ぜんたい
反対|はんたい
対話|たいわ
運動|うんどう
動物|どうぶつ
児童|じどう
童話|どうわ
発表|はっぴょう
表面|ひょうめん
学問|がくもん
問題|もんだい
育成|いくせい
成長|せいちょう
季節|きせつ
節約|せつやく
希望|きぼう
約束|やくそく
`));
const compoundClues = Object.fromEntries(rows(`
委員|役目を引き受けた人
温度|熱さや冷たさの度合い
商品|店で売る品物
栄養|体を育て、元気に保つのに必要なもの
協力|力を合わせること
衛生|健康を守るために清潔にすること
本堂|寺の中心の建物
版画|版にインクをつけて、紙などに写し取った絵
内容|何が書かれているかなど、その中身
童話|子ども向けの物語
`));

function bounds(text,marker = '＊') {
  const i = text.indexOf(marker);
  return {before:text.slice(0,i),after:text.slice(i + marker.length)};
}
function written(answer,reading,before,after,extra = {}) {
  return {type:'handwriting',answer,reading,before,after,boxes:[...answer].length,...extra};
}
function reading(target,answer,before,after) {
  return {type:'reading-choice',target,answer,before,after};
}
function choice(word,answer,choices,explanation) {
  return {type:'choice-generic',word,answer,choices:unique(choices),explanation};
}
function highest(value) {
  return Math.max(1,...extract(value).map(gradeFor));
}
function splitReading(word,kana) {
  const walk = (remaining,offset) => {
    if (!remaining.length) return offset === kana.length ? [] : null;
    const [char,...rest] = remaining;
    const readings = unique((glyphs[char]?.readings || []).map(x => normalizeReading(x.reading.split('.')[0]).replace(/-/g,'')));
    for (const candidate of readings.filter(Boolean).sort((a,b) => b.length - a.length)) {
      if (!kana.startsWith(candidate,offset)) continue;
      const next = walk(rest,offset + candidate.length);
      if (next) return [candidate,...next];
    }
    return null;
  };
  return walk([...word],0);
}

function bankFor(format) {
  const grade = format.schoolGrade;
  const kyu = format.kankenGrade;
  const sections = new Set(format.sections.map(section => section.id));
  const questions = [];
  const counts = new Map();
  const canRead = text => highest(text) <= grade;
  function add(section,payload,anchor) {
    if (!sections.has(section)) return;
    const {contextText,...question} = payload;
    const parts = payload.items || [payload];
    const data = (contextText || '') + parts.flatMap(part => [part.word, part.target, part.before,part.after,part.char,
      part.text,part.type === 'handwriting' || part.type === 'choice-generic' || part.type === 'correction' || part.type === 'compound-build' ? part.answer : '',
      ...(part.choices || []), ...(part.firstChoices || []), ...(part.secondChoices || [])]).join('');
    if (!canRead(data) && !payload.allowWrongGlyph) return;
    const id = (counts.get(section) || 0) + 1;
    if (!payload.id) counts.set(section,id);
    questions.push({id:'k' + kyu + '-' + section + '-' + id,sectionId:section,
      targetChars:unique(extract(data).filter(c => gradeFor(c) <= grade)),
      focusGrade:anchor ? highest(anchor) : Math.min(grade,highest(data)),...question});
  }

  const used = new Set();
  const words = [];
  for (const source of sentenceBank) {
    const [before,after] = source.template.split('{}');
    if (!canRead(before + after)) continue;
    const display = source.parts.map(part => canRead(part.text) ? part.text : part.reading);
    for (const [index,part] of source.parts.entries()) {
      if (!isHan(part.text) || !canRead(part.text)) continue;
      const start = before + display.slice(0,index).join('');
      const end = display.slice(index + 1).join('') + after;
      if (!readingOf(part)) continue;
      const signature = start + '*' + part.text + end;
      if (used.has(signature)) continue;
      used.add(signature);
      add('reading',reading(part.text,readingOf(part),start,end),part.text);
      const oneCharacterWord = source.word.length === 1 || !source.word.split('').some((char,i) =>
        i !== index && isHan(char));
      add('sentence-writing',written(part.text,readingOf(part),start,end,
        kyu <= 7 && !oneCharacterWord ? {practiceOnly:true} : {}),part.text);
      const suffix = end.match(/^[ぁ-ゖ]{1,5}/u)?.[0];
      // Match the reading and the literal suffix against a dictionary entry.
      if (suffix && !'一二三四五六七八九十百千万'.includes(part.text) && glyphs[part.text].readings.some(r => {
        const [stem,tail] = r.reading.split('.');
        return tail && normalizeReading(stem) === readingOf(part) && suffix.startsWith(tail);
      })) {
        const tail = glyphs[part.text].readings.find(r => {
          const [stem,end] = r.reading.split('.');
          return end && normalizeReading(stem) === readingOf(part) && suffix.startsWith(end);
        }).reading.split('.')[1];
        add('okurigana',written(part.text,katakana(readingOf(part)+tail),start,end.slice(tail.length),
          {kanaTail:tail,...(kyu >= 6 ? {givenKanji:part.text} : {})}),part.text);
      }
    }
    if ([...source.word].every(isHan) && canRead(source.word) && source.word.length >= 2) {
      const word = source.word, kana = normalizeReading(source.reading);
      words.push(word);
      add('reading',reading(word,kana,before,after),word);
      if (kyu <= 7 && word.length === 2) add('sentence-writing',written(word,katakana(kana),before,after),word);
      for (const [i,kanaChar] of [...kana].entries()) {
        if (!kanaPieces.includes(kanaChar) || kana.length < 3) continue;
        add('kana-fill',{type:'reading-choice',word,answer:kanaChar,readingBefore:kana.slice(0,i),
          readingAfter:kana.slice(i+1),choices:unique([kanaChar,...kanaPieces]).slice(0,4)},word);
        break;
      }
    }
  }

  for (const [char,alone,word,wordKana,s1,s2] of simple) {
    if (!canRead(char + word + s1 + s2) || !s1.includes(word) || !s2.includes(char)) continue;
    const compound = reading(word,wordKana,...Object.values(bounds(s1,word)));
    const single = reading(char,alone,...Object.values(bounds(s2,char)));
    add('reading-pair',{type:'group',items:[compound,single],target:char},char);
    const split = splitReading(word,wordKana);
    if (split && word.length === 2) add('onkun',choice(char + '（' + split[[...word].indexOf(char)] + '）','音読み',['音読み','訓読み']),char);
    add('onkun',choice(char + '（' + alone + '）','訓読み',['音読み','訓読み']),char);
  }
  // Characters with independently attested readings in two original contexts.
  const wordPairs = new Map();
  for (const q of questions.filter(q => q.sectionId === 'reading' && q.target?.length === 1)) {
    if (!wordPairs.has(q.target)) wordPairs.set(q.target,[]);
    wordPairs.get(q.target).push(q);
  }
  for (const [char,list] of wordPairs) {
    const first = list[0];
    const other = list.find(q => q.answer !== first.answer);
    if (other) add('reading-pair',{type:'group',target:char,items:[first,other].map(q => reading(q.target,q.answer,q.before,q.after))},char);
  }

  // One diagram per character, with a reproducible highlighted stroke.
  for (const [char,glyph] of Object.entries(glyphs)) {
    if (glyph.grade > grade) continue;
    const totalStrokes = glyph.paths.length;
    const highlightStroke = 1 + char.codePointAt(0) % totalStrokes;
    const order = {type:'stroke-order',char,highlightStroke,totalStrokes,answer:highlightStroke,subtype:'which-stroke'};
    const total = {type:'stroke-order',char,totalStrokes,answer:totalStrokes,subtype:'total-strokes',label:'全部で何画？'};
    add('stroke-order',order,char);
    add('total-strokes',total,char);
    add('stroke-pair',{type:'group',char,items:[order,total],...(kyu === 7 ? {practiceOnly:true} : {})},char);
  }
  if (kyu === 7) {
    const eligible = questions.filter(q => q.sectionId === 'stroke-pair');
    for (const [index,q] of eligible.entries()) {
      const other = eligible[(index + Math.floor(eligible.length / 2)) % eligible.length];
      add('stroke-pair',{type:'group',char:q.char,items:[q.items[0],other.items[1]],examOnly:true},q.char+other.char);
    }
    for (const [index,q] of eligible.entries()) {
      if (index+10 > eligible.length) break;
      for (const [part,label] of ['太い画は 何画目？','全部で 何画？'].entries()) {
        const items = eligible.slice(index+part*5,index+part*5+5).map(item => item.items[part]);
        add('stroke-pair',{id:'k7-exam-stroke-'+part+'-'+q.char,type:'group',examOnly:true,
          groupKey:label,groupInstruction:label,items},items.map(item=>item.char).join(''));
      }
    }
  }
  if (kyu === 9) for (const [char,stroke,answer] of strokeEndings) {
    add('stroke-ending',{type:'exam-ink',inkKind:'ending',char,stroke:Number(stroke),answer},char);
  }

  const vocab = [...association,...opposing].filter(([,answer])=>answer.length === 1);
  for (const [clue,answer,kana] of vocab) add('word-writing',written(answer,kana,clue + '　…　',''),answer);
  function relation(section,list,kind) {
    for (const [clue,word,kana] of list) {
      if (!canRead(clue+word)) continue;
      const points = splitReading(word,kana);
      const previous = points ? [...word].reduce((best,char,i) => gradeFor(char) > gradeFor(word[best]) ? i : best,0) : 0;
      if (!isHan(word[previous])) continue;
      if (!points && !/^[ぁ-ゖ]+$/.test(word.slice(1))) continue;
      const canHide = (char,index) => isHan(char) && (points || index === 0) &&
        !(clue+word.slice(0,index)+word.slice(index+1)).includes(char);
      const pos = canHide(word[previous],previous) ? previous : [...word].findIndex(canHide);
      // Keep the original ID so old results and paused tests can still be loaded.
      const index = pos === -1 ? previous : pos;
      const flags = pos === -1 ? {retired:true} : pos === previous ? {} : {reviewRevision:3};
      const answerReading = points?.[index] || kana.slice(0,kana.length - word.slice(1).length);
      add(section,written(word[index],answerReading,word.slice(0,index),word.slice(index+1),
        {cue:kind + '　' + clue,sampleGroup:kind,...flags}),word);
    }
  }
  relation('antonym',opposing,'反対のことば');
  relation('relations',opposing.filter(([clue])=>['安心','開始','成功','集合','最高','増加','輸出','入学','出席','有料','前半','最初','前進','国内','受信','生産','反対','有料','落下'].includes(clue)),'対義語');
  relation('relations',similar,'類義語');

  function selectKanji(answer,distractor,kana,before,after) {
    const options = [answer,distractor];
    if (kyu === 7) {
      const exact = normalizeReading(kana);
      const third = Object.keys(glyphs).find(char =>
        char !== answer && char !== distractor && canRead(char) && glyphs[char].readings.some(row =>
          normalizeReading(row.reading.split('.')[0]).replace(/-/g,'') === exact));
      if (!third) return;
      options.push(third);
    }
    const revised = kyu === 7 && ['放＊後に図書室へ行く。','水道＊を取りかえる。','＊康のために歩く。','本の次の＊を読む。'].includes(before+'＊'+after);
    const choiceContext = kyu === 9 ? {before:before.match(/[\p{Script=Han}]+$/u)?.[0] || '',
      after:after.match(/^[\p{Script=Han}]+/u)?.[0] || ''} : null;
    add('kanji-choice',{...reading(kyu===9 ? kana : katakana(kana),answer,before,after),type:'choice-generic',choices:options,
      ...(kyu === 9 ? {practiceOnly:true} : {}),
      ...(choiceContext && (choiceContext.before || choiceContext.after) ? {choiceContext} : {}),
      ...(revised ? {revised} : {})},answer);
  }
  for (const [a,b,kana,template] of [...chooseRows,...youngChoices]) {
    if (!canRead(a+b+template) || !template.includes('＊')) continue;
    const {before,after} = bounds(template);
    selectKanji(a,b,kana,before,after);
  }

  for (const [kana,textA,a,textB,b] of [...homophones,...extraHomophones]) {
    const key = katakana(kana).replaceAll('ュ','ユ');
    const canonical = value => value.replaceAll('ュ','ユ');
    if (a === b || !canRead(textA+textB+a+b) || !canonical(textA).includes(key) || !canonical(textB).includes(key)) continue;
    const one = written(a,katakana(kana),...Object.values(bounds(canonical(textA),key)));
    const two = written(b,katakana(kana),...Object.values(bounds(canonical(textB),key)));
    const updated = ['船','校','細'].includes(b) ? {reviewRevision:4} : {};
    if (kyu === 6) {
      add('homophone',{...one,...updated},a);
      add('homophone',{...two,...updated},b);
      add('homophone',{id:'k6-homophone-pair-'+a+b,type:'group',examOnly:true,groupKey:normalizeReading(kana),items:[one,two]},a+b);
    } else {
      add('homophone',{type:'group',items:[one,two],...updated},a+b);
    }
    selectKanji(a,b,kana,one.before,one.after);
    selectKanji(b,a,kana,two.before,two.after);
  }
  if (kyu === 9) for (const [before,kana,after,answer,other] of spellingPairs) {
    if (!canRead(before+after+answer+other)) continue;
    add('kanji-choice',{...reading(kana,answer,before,after),type:'choice-generic',choices:[answer,other],
      choiceContext:{before,after}},answer);
  }

  for (const [glyph,name,members] of radicalFamilies) {
    const chars = members.split(' ').map(pair => pair.split(':'))
      .filter(([char]) => !excludedRadicals.has(char) && gradeFor(char) <= grade);
    for (const [char,hint] of chars) {
      const shown = normalizeRadical(glyph);
      // The dictionary classifies these by a different component than the old bank did.
      const retired = '助字初'.includes(char);
      const cue = kyu === 9 ? shown : shown + '（' + name + '）';
      const writingFlags = kyu >= 7 ? {cue,retired,examLegacy:true} : {cue,retired};
      const context = questions.find(q => q.sectionId === 'sentence-writing' && q.answer === char && q.reading === hint);
      if (context) {
        add('radical-writing',written(char,hint,context.before,context.after,writingFlags),char);
      } else {
        const example = questions.find(q => q.sectionId === 'sentence-writing' && q.answer === char);
        if (example) add('radical-writing',written(char,example.reading,example.before,example.after,writingFlags),char);
      }
      const alternatives = radicalFamilies.filter(([other]) => other !== glyph).map(([other,otherName]) => [normalizeRadical(other),otherName]);
      const shift = char.codePointAt(0) % (alternatives.length - 5);
      const selected = alternatives.slice(shift,shift + 5);
      add('radical-pair',{type:'group',target:char,examLegacy:kyu === 6,retired,items:[
        choice(char + ' の部首',shown,[shown,...selected.map(row => row[0])]),
        choice(char + ' の部首名',name,[name,...selected.map(row => row[1])])
      ]},char);
    }
  }
  if (kyu === 9) for (const [radical,...words] of gradeNineRadicalWords) {
    const clues = words.map(word => {
      const [answer,reading,template] = word.split(':');
      const [before,after] = template.split('□');
      if (!canRead(answer+before+after) || (before+after).includes(answer)) throw Error('9級の同じなかまの漢字: ' + word);
      return written(answer,reading,before,after);
    });
    for (const [index,first] of clues.entries()) for (const second of clues.slice(index+1)) {
      if ((first.before+first.after).includes(second.answer) || (second.before+second.after).includes(first.answer)) continue;
      const answers = first.answer+second.answer;
      add('radical-writing',{id:'k9-radical-pair-'+answers,type:'group',radical,items:[first,second]},answers);
    }
  }
  for (const [radical,radicalName,...words] of upperRadicalWords[kyu] || []) {
    const items = words.map(word => {
      const [answer,reading,template] = word.split(':');
      const [before,after] = template.split('□');
      if (!canRead(answer+before+after) || !shapeCharacters[answer].components.some(({attributes}) =>
        attributes.radical && [attributes.element,attributes.original].includes(radical))) throw Error(word);
      return written(answer,reading,before,after);
    });
    for (const size of kyu === 8 ? [2] : [3,4]) {
      for (let start = 0; start+size <= items.length; start++) {
        const group = items.slice(start,start+size);
        const answers = group.map(item => item.answer);
        if (group.some(item => answers.some(answer => (item.before+item.after).includes(answer)))) continue;
        add('radical-writing',{id:'k'+kyu+'-radical-group-'+answers.join(''),type:'group',
          radical,radicalName,items:group},answers.join(''));
      }
    }
  }
  if (kyu === 6) for (const [glyph,name,pair] of radicalPairs) {
    const [char] = pair;
    const svgGlyph = glyph === '阝' ? '⻖' : glyph;
    const component = shapeCharacters[char].components.find(item =>
      item.attributes.radical && [item.attributes.element,item.attributes.original].includes(svgGlyph));
    if (!component) throw Error(pair + ' radical geometry is missing');
    const alternatives = radicalPairs.filter(([other]) => other !== glyph).map(row => row[1]);
    const start = char.codePointAt(0) % (alternatives.length - 5);
    add('radical-pair',{type:'group',target:pair,items:[
      choice(pair + ' に共通する部首名',name,[name,...alternatives.slice(start,start+5)]),
      {type:'exam-ink',inkKind:'radical',word:pair + ' に共通する部首の形',answer:glyph,char,indices:component.strokes}
    ]},pair);
  }

  for (const [word,kana,kind] of soundWords) {
    add('sound-pair',{...choice(word + '（' + kana + '）',kind,['音・音','音・訓','訓・訓','訓・音']),
      ...(kyu === 5 ? {practiceOnly:true} : {})},word);
  }
  for (const [word,kind] of construction) {
    if (!categorize[kind]) continue;
    add('structure',choice(word,categorize[kind],Object.values(categorize)),word);
  }

  const compoundWords = unique([...words.filter(word => word.length === 2),...formations.flat()]).filter(canRead);
  if (kyu === 7) for (const pivot of Object.keys(glyphs).filter(char => gradeFor(char) <= grade)) {
    const first = compoundWords.find(word => word[1] === pivot);
    const second = compoundWords.find(word => word[0] === pivot);
    if (!first || !second || first[0] === second[1]) continue;
    const dictionary = unique([...(glyphs[pivot].words || []).map(w => w.word),...compoundWords]);
    const extras = compoundWords.flatMap(word => [...word]).filter(c => c !== pivot && c !== first[0] && c !== second[1] &&
      ![...dictionary,...compoundWords].includes(c+pivot) && ![...dictionary,...compoundWords].includes(pivot+c));
    const choices = unique([first[0],second[1],...extras]).slice(0,5);
    if (choices.length < 5) continue;
    if (!compoundReadings[first] || !compoundReadings[second]) throw Error(first + ' / ' + second);
    add('compound',{type:'group',target:pivot,sameChoices:true,practiceOnly:true,items:[
      {...choice('□' + pivot + '（' + compoundReadings[first] + '）',first[0],choices,'熟語　' + first),examWord:'□' + pivot},
      {...choice(pivot + '□（' + compoundReadings[second] + '）',second[1],choices,'熟語　' + second),examWord:pivot + '□'}
    ]},first+second);
  }
  if (kyu === 7) for (const [pivot,first,second,distractors] of gradeSevenCompounds) {
    const choices = [first[0],second[1],...distractors];
    if (!canRead(first+second+distractors) || new Set(choices).size !== 5) throw Error(pivot);
    add('compound',{id:'k7-exam-compound-'+pivot,type:'group',target:pivot,sameChoices:true,examOnly:true,items:[
      choice('□'+pivot,first[0],choices),choice(pivot+'□',second[1],choices)
    ]},first+second);
  }
  if (kyu === 6) for (const word of compoundWords) {
    const kana = soundWords.find(([candidate])=>candidate===word)?.[1].replace('・','') ||
      sentenceBank.find(row=>row.word===word)?.reading;
    if (!kana) continue;
    const split = splitReading(word,normalizeReading(kana));
    if (!split) continue;
    const pos = gradeFor(word[0]) >= gradeFor(word[1]) ? 0 : 1;
    const letters = Object.keys(glyphs).filter(c => c!==word[pos] && canRead(c) && glyphs[c].readings.some(row => normalizeReading(row.reading)===split[pos]));
    if (letters.length < 2) continue;
    const dictionary = glyphs[word[1-pos]].words.map(row => row.word);
    const alternatives = letters.filter(c => !dictionary.includes(pos===0 ? c+word[1] : word[0]+c)).slice(0,4);
    const clue = compoundClues[word] ? '　' + compoundClues[word] : '';
    if (alternatives.length >= 2) add('compound',{...choice(word.slice(0,pos)+'□'+word.slice(pos+1)+'（'+normalizeReading(kana)+'）'+clue,
      word[pos],[word[pos],...alternatives],'熟語　'+word),practiceOnly:true},word);
  }
  if (kyu === 6) for (const [kana,...parts] of sameSoundCompounds) {
    const distractors = [...parts.pop()];
    const entries = parts.map(part => part.split(':'));
    const choices = [...entries.map(([,answer])=>answer),...distractors];
    if (!canRead(entries.flat().join('')+choices.join('')) || new Set(choices).size !== choices.length) throw Error('6級熟語 ' + kana);
    for (const [word,answer] of entries) {
      add('compound',{...choice(word+'（□の読み：'+kana+'）',answer,choices,'熟語　'+word.replace('□',answer)),practiceOnly:true},word.replace('□',answer));
    }
    add('compound',{id:'k6-exam-compound-'+kana,type:'group',examOnly:true,groupKey:kana,sharedReading:kana,
      items:entries.map(([word,answer])=>choice(word,answer,choices)),distractors},entries.map(([,answer])=>answer).join(''));
  }
  if (kyu === 6) for (const [kana,...entries] of homophoneTriples) {
    add('homophone',{id:'k6-homophone-triple-'+kana,type:'group',examOnly:true,groupKey:normalizeReading(kana),items:entries.map(entry => {
      const [answer,template] = entry.split(':');
      return written(answer,kana,...template.split('□'));
    })},entries.map(entry=>entry[0]).join(''));
  }
  const definitions = rows(`
読書|本を読むこと。|どくしょ
造船|船を造ること。|ぞうせん
運転|車などを動かすこと。|うんてん
植林|山などに木を植えること。|しょくりん
選曲|演奏する曲を選ぶこと。|せんきょく
着席|指定の席にすわること。|ちゃくせき
記録|あとで見返せるように書き残すこと。|きろく
帰国|自分の国へ帰ること。|きこく
消火|火事の火を消すこと。|しょうか
登校|授業を受けるために学校へ行くこと。|とうこう
開会|会を始めること。|かいかい
解散|集まっていた人が分かれて帰ること。|かいさん
帰宅|自分の家に帰ること。|きたく
調整|ちょうどよいように整えること。|ちょうせい
貯金|お金をためること。|ちょきん
採点|答案の点数をつけること。|さいてん
採集|見つけたものを集めること。|さいしゅう
折半|半分ずつに分けること。|せっぱん
開封|封を開けること。|かいふう
録音|音をあとで聞けるように記録すること。|ろくおん
読解|文章を読んで意味を理解すること。|どっかい
観測|様子を観察し、数値などを測ること。|かんそく
発芽|種などから芽が出ること。|はつが
筆記|文字にして書き記すこと。|ひっき
寄付|ある目的のために金品をおくること。|きふ
通訳|異なる言語を話す人どうしの会話を訳すこと。|つうやく
選挙|代表となる人を投票で選ぶこと。|せんきょ
傷口|けがをした部分のうち、皮ふが切れたところ。|きずぐち
防災|自然災害などによる被害を防ぐこと。|ぼうさい
納税|税を国や自治体に納めること。|のうぜい
就任|ある役職に新しくつくこと。|しゅうにん
訳文|別の言語の文章を訳した文。|やくぶん
誕生|新しく生まれること。|たんじょう
通学|自宅などから学校へ通うこと。|つうがく
`);
  if (kyu === 5) for (const [word,meaning,kana] of definitions) {
    const pos = definitions.findIndex(row => row[0] === word);
    const extras = [...definitions.slice(pos+1),...definitions.slice(0,pos)].filter(([candidate,clue])=>canRead(candidate+clue)).slice(0,5);
    const common = unique([word[0],word[1],...extras.flatMap(([candidate])=>[...candidate])]).slice(0,8);
    add('compound',{type:'compound-build',word:'（'+kana+'）'+meaning,answer:word,firstChoices:common,secondChoices:common,practiceOnly:true},word);
  }
  if (kyu === 5) for (const [index,set] of definitionSets.entries()) {
    const common = set.flatMap(([word])=>[...word]);
    if (new Set(common).size !== common.length) throw Error('5級熟語の候補が重複しています: ' + set);
    for (const [word,meaning] of set) {
      if (!canRead(word+meaning) || [...word].some(char=>meaning.includes(char))) throw Error('5級熟語 ' + word);
      add('compound',{type:'compound-build',word:meaning,answer:word,firstChoices:common,secondChoices:common,examGroup:index+1},word);
    }
  }

  for (const [word,kana] of three) {
    const parts = splitReading(word,kana);
    if (!parts || !canRead(word)) continue;
    const h = Math.max(...[...word].map(gradeFor));
    const pos = [...word].findIndex(c=>gradeFor(c)===h);
    add('three-kanji',written(word[pos],katakana(parts[pos]),word.slice(0,pos),word.slice(pos+1)),word);
  }
  for (const row of quadParts) {
    const [before,char,kana,after,meaning] = row.length === 4
      ? (row[1].match(/^[ぁ-ゖ]/u) ? ['',row[0],row[1],row[2],row[3]] : [row[0],row[1],row[2],'',row[3]])
      : row;
    const word = before + char + after;
    if (word.length === 4) {
      const retired = (before+after).includes(char);
      const cue = meaning?.includes(char) ? undefined : meaning;
      add('four-kanji',written(char,katakana(kana),before,after,{cue,practiceCue:true,retired}),word);
    }
  }
  for (const [sentence,right,wrong] of correctionRows) {
    const position = [...sentence].indexOf(right);
    if (position < 0 || !canRead(sentence)) continue;
    const text = sentence.replace(right,wrong);
    // A practice error may contain a character outside the scope, so remove it
    // from the required-character list while retaining the correct glyph.
    add('correction',{type:'correction',text,answer:right,position,allowWrongGlyph:true},right);
  }
  if (kyu === 5) for (const [word,kana,template] of threeCharacterWriting) {
    const [before,after] = template.split('{}');
    add('sentence-writing',written(word,kana,before,after),word);
  }
  fillExamContexts(kyu,(section,payload) => {
    if (format.sections.find(row => row.id === section)?.examSizes?.includes(payload.items.length)) add(section,payload);
  },canRead);
  if (kyu === 5) for (const [word,kana,kind] of gradeFiveSoundWords) {
    add('sound-pair',{...choice(word,kind,['音・音','音・訓','訓・訓','訓・音']),examOnly:true,referenceReading:kana},word);
  }
  return {...format,questions};
}

for (const format of Object.values(gradeFormats)) {
  const bank = bankFor(format);
  const directory = new URL('kanken' + format.kankenGrade + '/data/',root);
  await mkdir(directory,{recursive:true});
  await writeFile(new URL('questions.json',directory),JSON.stringify(bank)+'\n');
}
