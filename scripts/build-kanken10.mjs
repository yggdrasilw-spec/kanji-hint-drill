import {readFile, writeFile} from 'node:fs/promises';
import {fillExamContexts} from './kanken-format-items.mjs';
const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const {glyphs} = await read('../data/curriculum.json');
const sections = [
  ['reading','かん字の よみ','せんの かん字を どう よむかな？','reading-choice',2,20],
  ['stroke','ひつじゅん','ふとい せんは なんかくめ？','stroke-order',1,12],
  ['onkun','おなじ 字・ちがう よみ','おなじ かん字の よみを、二つの ぶんで こたえよう。','reading-choice',2,4,2],
  ['kana','ひらがなの かき方','ただしい ひらがなの かき方を えらぼう。','reading-choice',2,5],
  ['fill','□に はいる ひらがな','□に はいる ひらがな 一もじを こたえよう。','reading-choice',2,6],
  ['word-write','ことばの かん字','□に はいる かん字を かこう。','handwriting',2,10],
  ['sentence-write','ぶんの 中の かん字','□の よみを 見て、かん字で かこう。','handwriting',2,20]
].map(([key,title,instruction,module,pointsPerQuestion,mockCount,parts = 1], i) =>
  ({sectionNo:i + 1,id:'sec' + (i + 1) + '-' + key,title,instruction,module,pointsPerQuestion,mockCount,parts}));
sections[0].examSizes = [4,2,4,4,2,4];
sections[4].examSizes = [1,1,1,1,2];
sections[6].examSizes = [2,1,3,2,2,3,3,4];
const questions = [];
const rows = text => text.trim().split('\n').map(row => row.split('|'));
const add = (section, subtype, payload, key = questions.length + 1) => {
  const {id, module} = sections[section - 1];
  questions.push({id:'k10-s' + section + '-' + key,sectionId:id,grade:1,type:module,subtype,...payload});
};
const bounds = (text, token) => {
  const [before,after] = text.split(token);
  if (after === undefined) throw Error(text);
  return {before,after};
};
const kanji = (...strings) => [...new Set(strings.join('').match(/\p{Unified_Ideograph}/gu) || [])];
const readingRow = (target, prompt, answer, ...distractors) =>
  ({...bounds(prompt,'*'),target,answer,choices:[answer,...distractors]});

for (const [char, answer, read, write, ...distractors] of rows(`
一|いち|カードに *と かきます。|さいしょの かずは *です。|はち|に|し
右|みぎ|えきは みちの *に あります。|ひだりの はんたいは *です。|ひだり|うえ|した
雨|あめ|*で くつが ぬれました。|かさに *が あたります。|ゆき|かぜ|くも
円|えん|パンは 百*です。|この ガムは 十*です。|まる|せん|えき
王|おう|おしろの *が てを ふります。|むかし むかし、ある くにに *が いました。|たま|おお|よう
音|おと|ドアを たたく *が します。|かねの *が きこえました。|おん|こえ|ねつ
下|した|つくえの *に ねこが います。|はしの *を ふねが とおります。|うえ|うしろ|よこ
火|ひ|ろうそくの *を けします。|マッチで *を つけます。|か|みず|ほ
花|はな|にわに *が さいたよ。|びんに *を かざります。|くさ|み|えだ
貝|かい|すなはまで *を ひろう。|なみうちぎわに *がらが ありました。|いし|こえ|うみ
学|まな|きょうは くものことを *びます。|えほんで さかなのことを *びます。|がく|まね|あそ
気|き|ころばないように *を つけてね。|つぎの しあいが *に なります。|け|いき|げ
九|きゅう|八の つぎは *です。|十の 一つ まえは *です。|く|はち|なな
休|やす|いすに すわって *みます。|つかれたので、すこし *みます。|きゅう|すす|と
玉|たま|あかい *を ころがす。|ひもに きの *を とおします。|ぎょく|まる|さら
金|かね|さいふに お*を 入れます。|お*を はらって、きっぷを かいます。|きん|とか|せん
空|そら|*に たこが あがった。|まどから *を ながめます。|くう|あお|うみ
月|つき|まるい *が のぼる。|よるの そらに *が みえます。|がつ|ほし|ひ
犬|いぬ|となりの *が ほえた。|さんぽの *が しっぽを ふりました。|ねこ|けん|うま
見|み|まどから すずめを *る。|とおくの ふねを *ます。|けん|き|ね
五|ご|四に 一を たすと *です。|六より 一つ すくない かずは *です。|し|ろく|よん
口|くち|*を あけて はを みがく。|スープを *に はこびます。|め|こう|みみ
校|こう|ランドセルを せおって 学*へ いく。|学*で うたを うたいます。|きょう|がく|こお
左|ひだり|ポストは みちの *に あります。|みぎと はんたいの ほうは *です。|みぎ|まえ|うしろ
三|さん|二と 四の あいだは *です。|二より 一つ おおきな かずは *です。|し|に|ご
山|やま|*の 上に ゆきが ある。|とおくに たかい *が 見えます。|かわ|さん|もり
子|こ|小さな *が てを ふる。|まいごの *が なきました。|し|ひと|ちち
四|よん|三より 一つ おおきい かずは *。|五の すぐ まえの かずは *です。|さん|ご|なな
糸|いと|あかい *で ボタンを つける。|たこに *を むすびました。|し|ひも|えだ
字|じ|ノートに 大きな *を かこう。|えんぴつで *を かきます。|あざ|え|し
耳|みみ|うさぎの *は ながい。|かぜの 音に *を すまします。|め|くち|じ
七|なな|六の つぎの かずは *です。|八から 一を ひくと *です。|はち|く|ろく
車|くるま|*に のって うみへ いく。|おもちゃの *を おして あそぶ。|しゃ|ふね|みち
手|て|せっけんで *を あらう。|わたる まえに *を あげます。|しゅ|あし|ゆび
十|じゅう|九の つぎは *です。|九に 一を たすと *です。|きゅう|はち|しゅう
出|で|ひよこが たまごから *ました。|ねこが はこから *てきます。|だ|しゅつ|い
女|おんな|あの *の 子は なわとびが すき。|うたが すきな *の 子です。|おとこ|じょ|こ
小|ちい|こねこは *さい。|この くつは *さくて、はけません。|しょう|おお|ほそ
上|うえ|たなの *に さらを おく。|せなかの *に こねこが のりました。|した|じょう|となり
森|もり|*の おくに きつねが いる。|木が たくさん ある *を あるきます。|はやし|しん|やま
人|ひと|えきに *が あつまる。|わたしは やさしい *に なりたい。|じん|にん|こ
水|みず|コップに *を いれる。|のどが かわいて *を のみます。|すい|あめ|ゆ
正|ただ|この こたえは *しい。|えの なかから *しい ものを えらびます。|せい|まさ|ひと
生|う|どうぶつえんで パンダが *まれた。|たまごから ひよこが *まれます。|い|なま|せい
青|あお|そらの *が きれいだね。|うみを *く ぬりました。|あか|しろ|せい
夕|ゆう|*ごはんの したくを する。|そろそろ *ごはんに しましょう。|ゆ|あさ|せき
石|いし|かわらで まるい *を ひろった。|この *は つるつる しています。|せき|かわ|すな
赤|あか|トマトは *い。|いちごを *く ぬります。|あお|しろ|せき
千|せん|百が 十こで *です。|この ぼうしは *円です。|ひゃく|まん|えん
川|かわ|*の 水が ながれる。|*に かかる はしを わたる。|うみ|せん|やま
先|さき|えんぴつの *が おれた。|つくえより *まで なわを のばします。|せん|した|あと
早|はや|きょうは *おき した。|あしたは *く おきます。|そう|おそ|かる
草|くさ|うさぎが *を たべる。|にわに はえた *を ぬきます。|はな|そう|き
足|あし|*に くつしたを はく。|うさぎが *で じめんを けりました。|て|そく|みみ
村|むら|山の ふもとに *が ある。|この *には いえが 十けん あります。|まち|そん|もり
大|おお|ぞうは *きい。|こえを *きく して よみます。|だい|ちい|おも
男|おとこ|あの *の 子は かけっこが すき。|ぼうしを かぶった *の 子が はしる。|おんな|だん|おと
竹|たけ|パンダが *を たべる。|ながい *の ぼうを たてました。|ちく|きく|うめ
中|なか|はこの *に ボールを 入れる。|かばんの *に 本が あります。|そと|ちゅう|うえ
虫|むし|はっぱに 小さな *が いる。|くさむらで *が ないています。|とり|ちゅう|くさ
町|まち|この *に えきが ある。|わたしの *には パンやが あります。|むら|ちょう|みち
天|てん|はれの *気が つづく。|きょうの *気を しらべます。|そら|き|あま
田|た|*に なえを うえます。|おこめを つくる *に 水を 入れます。|でん|は|ち
土|つち|*に たねを うめる。|うえきばちに *を 入れました。|すな|ど|いし
二|に|一と 三の あいだは *です。|一に 一を たして *に なります。|いち|さん|し
日|ひ|*が しずむと くらくなる。|山の むこうから *が のぼります。|び|にち|か
入|はい|とを あけて へやに *る。|しずかに へやに *ります。|い|で|にゅう
年|とし|あたらしい *に なった。|もうすぐ あたらしい *を むかえます。|ねん|つき|ひ
白|しろ|ゆきは *い。|くもを *く ぬりました。|あか|はく|あお
八|はち|七より 一つ おおきい かずは *。|九の 一つ まえは *です。|なな|しち|く
百|ひゃく|十が 十こで *です。|十円玉が 十まいで *円です。|せん|まん|じゅう
文|ぶん|ことばを ならべて *を つくる。|ノートに みじかい *を かきます。|もん|じ|え
木|き|にわの *に とりが とまる。|こうえんに たかい *が あります。|もく|くさ|け
本|ほん|おもしろい *を よむ。|としょかんで *を かりました。|ぼん|ぽん|もと
名|な|この 花の *は なんですか。|かいじゅうに *まえを つけました。|めい|ね|い
目|め|*を とじて かぞえる。|すなから *を まもるために ゴーグルを します。|みみ|くち|もく
立|た|いすから *ちます。|ならんで *って まちます。|りつ|すわ|ま
力|ちから|おもい はこを *いっぱい おす。|おしあいで *を くらべます。|りょく|りき|か
林|はやし|*の 中で きのみを さがす。|まつの 木が ならぶ *を とおります。|もり|りん|やま
六|ろく|五と 七の あいだは *です。|五に 一を たすと *です。|ご|しち|はち
`)) {
  add(1,'sentence-reading',{...readingRow(char,read,answer,...distractors),targetChars:kanji(char,read)},char);
  add(7,'sentence-write',{...bounds(write,'*'),reading:answer,answer:char,boxes:1,targetChars:kanji(char,write)},char);
}

const priority = '火右左上王玉九出正生糸花男女空休竹貝村林車年草虫田小大学校森';
for (const [char,glyph] of Object.entries(glyphs).filter(([,g]) => g.grade === 1)) {
  const totalStrokes = glyph.paths.length;
  for (let n = 1; n <= totalStrokes; n++) {
    add(2,'which-stroke',{char,totalStrokes,highlightStroke:n,answer:n,
      priority:priority.includes(char) ? 'high' : 'normal',targetChars:[char]},char + '-' + n);
  }
  add(2,'total-strokes',{char,totalStrokes,answer:totalStrokes,practiceOnly:true,targetChars:[char]},char + '-total');
}
for (const [char,a,ar,b,br] of rows(`
水|プールで *えいを する。|すい|じょうろで *を まく。|みず
九|めざましを *じに かける。|く|ビーだまが *つ ある。|ここの
手|ともだちと あく*を する。|しゅ|おばあちゃんに *がみを かく。|て
年|らい*も おまつりに いく。|ねん|おじいちゃんに *を きく。|とし
山|しずおかから ふじ*が みえた。|さん|*に のぼって おべんとうを たべる。|やま
木|*ようびに えを かく。|もく|りすが *の えだに のる。|き
日|*ようびに パンを やく。|にち|まどから *が さす。|ひ
月|八*は あついね。|がつ|*の そばに ほしが みえた。|つき
火|*ようびに プールへ いく。|か|*を けしてから へやを でよう。|ひ
金|*ようびに そとで あそぶ。|きん|お*を ためて おもちゃを かう。|かね
生|一ねん*が うたう。|せい|いけの いきものは 水の 中で *きる。|い
大|りんごが *すきです。|だい|この かさは *きくて つかいやすい。|おお
人|*ぎょうを いすに すわらせる。|にん|あの *は はなやさんだ。|ひと
白|*ちょうが いけを およぐ。|はく|*い ぼうしを かぶる。|しろ
空|まどを あけて *きを いれかえよう。|くう|青い *に ひこうきが とぶ。|そら
音|*がくに あわせて おどる。|おん|とおくから たいこの *が きこえる。|おと
出|はっぴょうかいに *せきした。|しゅつ|かばんから 本を *して よむ。|だ
目|こくばんに かいた *ひょうを よむ。|もく|あかるくて *が さめた。|め
`)) {
  const filler = ['き','せい','く','ひ','あお','も','み'].filter(x => x !== ar && x !== br).slice(0,2);
  add(3,'same-kanji-pair',{targetChars:kanji(char,a,b),pair:[
    readingRow(char,a,ar,br,...filler),readingRow(char,b,br,ar,...filler)
  ]},char);
}
for (const [word,answer,wrong,category] of rows(`
王さま|おうさま|おおさま|ou
学校|がっこう|がっこお|ou
校ちょう|こうちょう|こおちょう|ou
大きい|おおきい|おうきい|ou
大雨|おおあめ|おうあめ|ou
大そうじ|おおそうじ|おうそうじ|ou
夕日|ゆうひ|ゆーひ|small
青空|あおぞら|あおそら|voice
六名|ろくめい|ろくめえ|ei
先生|せんせい|せんせえ|ei
正月|しょうがつ|しようがつ|small
名人|めいじん|めえじん|ei
一年生|いちねんせい|いちねんせえ|ei
正かい|せいかい|せえかい|ei
女子|じょし|ぢょし|ji
みか月|みかづき|みかずき|ji
字てん|じてん|ぢてん|ji
小学校|しょうがっこう|しようがっこう|small
こん虫|こんちゅう|こんちゅー|small
一年中|いちねんじゅう|いちねんじゆう|small
百円|ひゃくえん|ひやくえん|small
出ぱつ|しゅっぱつ|しゅつぱつ|small
十ぷん|じゅっぷん|じゅつぷん|small
八本|はっぽん|はつぽん|small
入学|にゅうがく|にゆうがく|small
空気|くうき|くーき|small
`)) {
  const explanation = '「' + word + '」は「' + answer + '」と かくよ。';
  add(4,'kana-spelling-2choice',{word,answer,choices:[answer,wrong],category,explanation,targetChars:kanji(word),
    ...(['大雨','正月','小学校','一年中'].includes(word) ? {reviewRevision:2} : {})});
}

// Align the written word with its reading. Mark the kana to hide with a preceding *.
for (const [written,marked,options] of rows(`
一/本|いっ/*ぽん|ぽぼほも
六/本|ろっ/*ぽん|ぽぼほこ
三/本|さん/*ぼん|ぼぽほも
学/校|が*っ/こう|っつんく
三/百|さん/*びゃく|びひぴぎ
六/百|ろっ/*ぴゃく|ぴびひき
八/百|はっ/ぴ*ゃく|ゃやゅょ
火/力|か/*りょく|りきしち
大/小|だい/*しょう|しちきり
先/生|せん/せ*い|いうおえ
千/円|せ*ん/えん|んついな
青/空|あお/*ぞら|ぞそどこ
貝/がら|*かい/がら|かがこう
子/犬|こ/い*ぬ|ぬねのめ
月/よう/日|*げつ/よう/び|げけでて
火/よう/日|*か/よう/び|かがひほ
水/よう/日|す*い/よう/び|いみうえ
金/よう/日|き*ん/よう/び|んいっつ
山/みち|*やま/みち|やゆよな
小/石|*こ/いし|こおちし
花/びら|は*な/びら|なまねら
白/い|し*ろ/い|ろらるれ
見/つける|*み/つける|みめにま
男/の/子|お*とこ/の/こ|とたどち
一/年/生|い*ち/ねん/せい|ちつとき
学/校/へ|がっ/こ*う/へ|うおえい
出/入/り|*で/い/り|でてだた
手/足|て/*あし|あいおえ
木/かげ|*こ/かげ|こきかご
大人|お*とな|とどたて
夕/がた|ゆ*う/がた|うおわあ
雨/ぐつ|あ*ま/ぐつ|まなめみ
`)) {
  const forms = written.split('/');
  const readings = marked.split('/');
  const targetIndex = readings.findIndex(part => part.includes('*'));
  if (forms.length !== readings.length || !/^\p{Unified_Ideograph}+$/u.test(forms[targetIndex] || '') ||
      !/^[ぁ-ゖ]+$/.test(marked.replace(/[*/]/g,'')) || !/\*[ぁ-ゖ]/.test(readings[targetIndex]) ||
      marked.split('*').length !== 2 || forms.some((form,i) =>
        !/^\p{Unified_Ideograph}+$/u.test(form) && form !== readings[i])) throw Error(written);
  const word = forms.join('');
  const {before:readingBefore,after} = bounds(readings.join(''),'*');
  const [answer,...rest] = after;
  const readingAfter = rest.join('');
  const reading = readingBefore + answer + readingAfter;
  const choices = [...options];
  if (new Set(choices).size !== 4 || choices.length !== 4 || !choices.includes(answer)) throw Error(written);
  const revised = ['火よう日','山みち','花びら','見つける','木かげ','雨ぐつ'].includes(word);
  add(5,'one-kana-fill',{word,readingBefore,readingAfter,answer,choices,...(revised ? {revised} : {}),
    explanation:'みんな つなげると「' + reading + '」だよ。',targetChars:kanji(word)});
}

for (const [answer,reading,word,cue] of rows(`
一|いち|*ばん|じゅんばん
二|に|*かい|たてもの
三|さん|*かく|かたち
四|よん|*まい|まいすう
五|ご|*にん|にんずう
六|ろく|*さい|とし
七|なな|*ひき|どうぶつの かず
八|はち|*円|おかね
九|く|*月|こよみ
十|じゅう|*時|じこく
木|き|*の えだ|しょくぶつ
山|やま|*の いただき|じめんの かたち
川|かわ|*の ながれ|水の ながれ
目|め|*と はな|かお
月|つき|*と ほし|よるの そら
上|うえ|*と 下|はんたいの ことば
下|した|上と *|はんたいの ことば
大|おお|*きい と 小さい|はんたいの ことば
中|なか|*と そと|はんたいの ことば
犬|いぬ|*と ねこ|どうぶつ
小|ちい|大きい と *さい|はんたいの ことば
白|しろ|*い ゆき|いろ
出|で|*入り|はいったり、とびだしたり
力|ちから|*くらべ|つよさ
見|み|*はらし|とおくまで よく みえる
気|き|元*|からだの ようす
日|ひ|*の 出|あさの そら
火|ひ|*あそび|マッチなどを つかう あそび
水|みず|*あそび|プールなどで する あそび
金|きん|*よう日|よう日
土|ど|*よう日|よう日
花|はな|*たば|はなたてに いれる もの
音|おと|たいこの *|きこえる もの
町|まち|*の パンやさん|いえや おみせが あつまる ところ
字|じ|かん*|もじ
休|やす|なつ*み|学校が あかない 日
車|くるま|*と バス|のりもの
本|ほん|え*|よむ もの
学|がっ|*校|べんきょうする ところ
校|こう|学*|べんきょうする ところ
手|て|*と 足|からだ
赤|あか|*い トマト|いろ
青|あお|*い そら|いろ
口|くち|*と はな|かお
耳|みみ|*と 目|からだ
女|おんな|*の 子|人
男|おとこ|*の 子|人
足|あし|手と *|からだ
右|みぎ|*と 左|はんたいの ことば
左|ひだり|右と *|はんたいの ことば
田|た|*うえ|こめを つくる しごと
千|せん|百と *|大きな かず
百|ひゃく|*円玉|おかね
円|えん|十*玉|おかね
貝|かい|*がら|うみ
糸|いと|*と はり|ぬいもの
玉|たま|ビー*|あそび
雨|あめ|*と ゆき|そらから ふる もの
石|いし|小*|小さな かたい つぶ
草|くさ|*と 花|しょくぶつ
竹|たけ|*の ぼう|しょくぶつ
虫|むし|*とり|あそび
夕|ゆう|*ごはん|ゆうがたから よるに たべる もの
空|そら|青い *|くもが うかぶ ところ
`)) {
  const display = word.replace('時','じ').replace('元','げん');
  add(6,'word-write',{...bounds(display,'*'),reading,answer,boxes:1,cue,targetChars:kanji(answer,display,cue)},answer);
}
const contextSections = {'reading':0,'kana-fill':4,'sentence-writing':6};
fillExamContexts(10,(section,payload) => {
  const format = sections[contextSections[section]];
  if (!format.examSizes.includes(payload.items.length)) return;
  const {contextText,...question} = payload;
  questions.push({...question,sectionId:format.id,grade:1,targetChars:kanji(contextText)});
},text => kanji(text).every(char => glyphs[char]?.grade === 1));

questions.sort((a,b) => a.sectionId.localeCompare(b.sectionId, 'en'));
const bank = {version:1,kankenGrade:10,schoolGrade:1,title:'かんけん 10きゅう たいさく',
  maxScore:150,passScore:120,timeLimitMinutes:40,digitMax:12,sections,questions};
await writeFile(new URL('../kanken10/data/kanken10-questions.json',import.meta.url),
  JSON.stringify(bank,null,2) + '\n');

