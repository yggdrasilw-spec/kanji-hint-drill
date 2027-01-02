import {specialistRound39Practice} from './specialist-round39-practice.mjs';
import {build} from './build.mjs';

import {specialistRound24Practice} from './specialist-round24-practice.mjs';
import {specialistRound38Practice} from './specialist-round38-practice.mjs';
import {specialistRound37Practice} from './specialist-round37-practice.mjs';
import {specialistRound36Practice} from './specialist-round36-practice.mjs';
import {specialistRound35Practice} from './specialist-round35-practice.mjs';
import {specialistRound34Practice} from './specialist-round34-practice.mjs';
import {specialistRound33Practice} from './specialist-round33-practice.mjs';
import {specialistRound32Practice} from './specialist-round32-practice.mjs';
import {specialistRound31Practice} from './specialist-round31-practice.mjs';
import {specialistRound30Practice} from './specialist-round30-practice.mjs';
import {specialistRound29Practice} from './specialist-round29-practice.mjs';
import {specialistRound28Practice} from './specialist-round28-practice.mjs';
import {specialistRound27Practice} from './specialist-round27-practice.mjs';
import {specialistRound26Practice} from './specialist-round26-practice.mjs';
import {specialistRound25Practice} from './specialist-round25-practice.mjs';
import {specialistRound23Practice} from './specialist-round23-practice.mjs';
import {specialistRound22Practice} from './specialist-round22-practice.mjs';
import {specialistRound21Practice} from './specialist-round21-practice.mjs';
import {specialistRound20Practice} from './specialist-round20-practice.mjs';
import {specialistRound19Practice} from './specialist-round19-practice.mjs';
import {specialistRound18Practice} from './specialist-round18-practice.mjs';
import {specialistRound17Practice} from './specialist-round17-practice.mjs';
import {specialistRound16Practice} from './specialist-round16-practice.mjs';
import {specialistRound15Practice} from './specialist-round15-practice.mjs';
import {specialistRound14Practice} from './specialist-round14-practice.mjs';
import {specialistRound13Practice} from './specialist-round13-practice.mjs';
import {specialistRound12Practice} from './specialist-round12-practice.mjs';
import {specialistRound11Practice} from './specialist-round11-practice.mjs';
import {specialistRound10Practice} from './specialist-round10-practice.mjs';
import {specialistRound9Practice} from './specialist-round9-practice.mjs';
import {specialistRound8Practice} from './specialist-round8-practice.mjs';
import {specialistRound7Practice} from './specialist-round7-practice.mjs';
import {reviewPractice} from './review-practice.mjs';
import {formatPractice} from './format-practice.mjs';
import {pairedCharacters} from './paired-characters.mjs';
import {specialistPractice} from './specialist-practice.mjs';
import {specialistRound2Practice} from './specialist-round2-practice.mjs';
import {specialistRound3Practice} from './specialist-round3-practice.mjs';
import {specialistRound4Practice} from './specialist-round4-practice.mjs';
import {specialistRound5Practice} from './specialist-round5-practice.mjs';
import {specialistRound6Practice} from './specialist-round6-practice.mjs';

export const questions = [
  ...build('practice','reading',`
ain|隘路|あいろ|登山隊は□を通る間、横一列に並ばず一人ずつ進んだ。|通り抜けにくい狭い道。
gotsu|突兀|とっこつ|平らな海岸線の先に、岩山が□としてそびえている。|周囲より高く突き出たさま。
chucho|躊躇|ちゅうちょ|相談すべきだと思いながら、連絡するのを□した。|どうするか迷ってためらうこと。
shiki|閾値|いきち|入力が一定の□を超えると、装置は警報を出す。|反応が起きる境目の値。
ban|蟠踞|ばんきょ|峡谷の奥では、反乱軍が砦に□していた。|ある場所に勢力を張って居座ること。
zan|讒言|ざんげん|無実の家臣が、同僚の□によって城を追われた。|人を陥れるために事実を曲げて告げ口すること。
san|簒奪|さんだつ|史料には、重臣が幼い王から王位を□した経緯が記されている。|君主の地位などを臣下が奪うこと。
hin|顰蹙|ひんしゅく|静かな展示室で大声を上げ、周囲の□を買った。|嫌悪や不快を感じて眉をひそめること。
sogo|齟齬|そご|議事録と契約書の間に、納期をめぐる□があった。|二つの内容がかみ合わないこと。
doku|慟哭|どうこく|事故の報せに、遺族は人目をはばからず□した。|ひどく悲しんで声を上げて泣くこと。
son|忖度|そんたく|上司の意向を□せず、観測結果をそのまま伝えた。|相手の心中を推し量ること。
shun|逡巡|しゅんじゅん|公開を□しているうちに、締切が翌朝に迫った。|決断できず、行動に移れないこと。
kun-a|毟|むし|鳥を調理する前に、残っていた羽を□った。|つまんで引き抜く。「むしる」の語幹。
kun-b|怺|こら|せきが出そうになったが、静かな場なので□えた。|出そうなものをこらえる。「こらえる」の語幹。
kun-c|聳|そび|雲が切れると、正面に岩壁が□えていた。|高く立つ。「そびえる」の語幹。
kun-d|滾|たぎ|薪を足すと、鍋の湯が□り始めた。|激しくわき立つ。「たぎる」の語幹。
`),
  ...build('practice','sentence-writing',`
rei|黎明|れいめい|展示では、まだ試作機しかなかった航空技術の□期を取り上げる。|物事が始まったばかりの時期、または夜明け。
sho|瀟洒|しょうしゃ|小ぶりながら、柱や窓枠に品のある□な洋館だった。|すっきりしていて洗練されたさま。
en|涎|よだれ|昼寝から起きると、口元の□で枕が少しぬれていた。|口から流れ出た唾液。
sho-a|憔悴|しょうすい|食事も眠りも取れず、数日のうちに見違えるほど□した。|心身が疲れ果て、やつれること。
kaitai|懈怠|けたい|修行の日課をおろそかにする□を戒める一節を読んだ。|仏教の語で、努めるべきことを怠ること。
san-a|燦然|さんぜん|雲が晴れ、塔の上の金色の風見鶏が□と輝いた。|あざやかに輝くさま。
dan|断腸|だんちょう|思い出の家を取り壊す知らせを、□の思いで受け止めた。|はらわたがちぎれるほど悲しいこと。
ko|膠着|こうちゃく|双方が譲歩を拒んだため、交渉は□状態に入った。|行き詰まって動かなくなること。
dokan|洞察|どうさつ|表面の数字だけに頼らず、値下がりの背景を□する。|表からは見えにくい事情を見抜くこと。
kai|潰|つぶ|ゆでた豆をへらで□してから、塩で味を調える。|押しつぶして形を崩す。「つぶす」の語幹。
rou|籠|かご|外で摘んだ木の実を編んだ□に入れて持ち帰った。|竹やつるなどを編んで作った容器の字の一例。
yoroi|鎧|よろい|武具の展示では、胸や肩を守る□の内側まで観察できた。|戦場で体を守るための防具。
`),
  ...build('practice','ateji',`
akubi|欠伸|あくび|眠気がさして、話の途中に思わず□が出た。|眠いときなどに口を大きく開けて息を吸うこと。
tsukushi|土筆|つくし|春の土手で、胞子をつけたスギナの茎である□を見つけた。|春に出るスギナの胞子茎。
hototogisu|杜鵑|ほととぎす|夏の森で聞いた□の声を、野鳥の記録に残した。|初夏にやって来るカッコウ科の鳥。この文では鳥の和名。
umiushi|海牛|うみうし|岩礁で色鮮やかな□を見つけた。殻の目立たない貝の仲間だ。|海にすむ貝の仲間。大型海獣を指す読みとは文脈で区別する。
tombo|蜻蛉|とんぼ|池の上を飛び交う□は、二対の翅を広げて枝に止まった。|ヤゴから羽化する昆虫。この文では一般的な和名。
`),
  ...build('practice','four-kanji',`
kikkutsu|佶屈聱牙|きっくつごうが|文がごつごつしていて、すらすら読めないこと。|難しい語句が重なって読みづらい文章について使う。
kokotsu|換骨奪胎|かんこつだったい|先人の表現などを手掛かりに、工夫を加えて作り変えること。|先行作品の着想などを別の形に作り直す。
gafu|臥薪嘗胆|がしんしょうたん|目的を果たすために長く苦労に耐えること。|呉・越の故事に基づく。
gashin|画竜点睛|がりょうてんせい|全体を生かす最後の仕上げを施すこと。|描いた竜のひとみに点を入れる故事に由来する。
kotou|刻舟求剣|こくしゅうきゅうけん|状況が変わったのに、古い方法に固執すること。|船に目印を刻んで、水に落ちた剣を探した故事に基づく。
sekkou|切磋琢磨|せっさたくま|互いに励まし合いながら、技術や人格を磨くこと。|原義は骨や石などを切り、磨くこと。
`),
  ...build('practice','proverbs',`
kijou|杞憂|きゆう|杞の国の人が空の落下を恐れた故事にちなみ、取り越し苦労を□という。|根拠のない過度な心配。
gofu|漁夫|ぎょふ|二人が争っている間に第三者が利益を取ることを、□の利という。|漁師が争う鳥と貝を容易に捕らえた故事に基づく。
goso|五十歩|ごじっぽ|程度の差だけで本質は同じだと指摘するには、□百歩という表現がある。|同じように逃げた者どうしが相手を笑う故事に基づく。
kan|邯鄲|かんたん|一生の栄華が短い夢だったという故事から、□の夢は栄華のはかなさを表す。|古い中国の地名を冠した表現。
`),
  ...build('practice','sentence-writing',`
kokuji-monme|匁|もんめ|国字一字で答える。古い帳簿では貫の千分の一に当たる、真珠の重さを表す□が使われていた。|日本で使われた質量の単位を表す国字。一匁は約3.75グラム。
kokuji-shitsuke|躾|しつけ|国字一字で答える。食事の作法を教えることも、家庭での□の一つだ。|礼儀や習慣を身に付けさせること。身と美を合わせた国字。
`).map(question=>({...question,reviewKind:'国字'})),
  ...formatPractice,
  ...pairedCharacters,
  ...specialistPractice,
  ...specialistRound2Practice,
  ...specialistRound3Practice,
  ...specialistRound4Practice,
  ...specialistRound5Practice,
  ...specialistRound6Practice,
  ...reviewPractice,
  ...specialistRound7Practice,
  ...specialistRound8Practice,
  ...specialistRound9Practice,
  ...specialistRound10Practice,
  ...specialistRound11Practice,
  ...specialistRound12Practice,
  ...specialistRound13Practice,
  ...specialistRound14Practice,
  ...specialistRound15Practice,
  ...specialistRound16Practice,
  ...specialistRound17Practice,
  ...specialistRound18Practice,
  ...specialistRound19Practice,
  ...specialistRound20Practice,
  ...specialistRound21Practice,
  ...specialistRound22Practice,
  ...specialistRound23Practice,
  ...specialistRound24Practice,
  ...specialistRound25Practice,
  ...specialistRound26Practice,
  ...specialistRound27Practice,
  ...specialistRound28Practice,
  ...specialistRound29Practice,
  ...specialistRound30Practice,
  ...specialistRound31Practice,
  ...specialistRound32Practice,
  ...specialistRound33Practice,
  ...specialistRound34Practice,
  ...specialistRound35Practice,
  ...specialistRound36Practice,
  ...specialistRound37Practice,
  ...specialistRound38Practice,
  ...specialistRound39Practice,
];
