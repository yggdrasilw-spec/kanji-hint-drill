import {rows} from './kanken-content.mjs';

// The grade-six pairs share the dictionary radical and the printed component.
export const radicalPairs = rows(`
氵|さんずい|河浅
亻|にんべん|仮保
扌|てへん|技招
糸|いとへん|経統
刂|りっとう|制判
阝|こざとへん|陸限
礻|しめすへん|祖祝
宀|うかんむり|容察
艹|くさかんむり|草菜
攵|のぶん|故改
灬|れっか|然照
木|きへん|検標
日|ひへん|晴暗
貝|かいへん|財貯
車|くるまへん|転輸
竹|たけかんむり|筆箱
忄|りっしんべん|情性
广|まだれ|庭度
彳|ぎょうにんべん|役往
石|いしへん|研破
`);

export const strokeEndings = rows(`
小|1|はね
水|1|はね
手|4|はね
寺|5|はね
町|7|はね
外|4|とめ
上|3|とめ
止|4|とめ
正|5|とめ
土|3|とめ
王|4|とめ
山|3|とめ
`);

// Each line supplies three slots with the same reading and two distractors.
export const sameSoundCompounds = rows(`
コウ|大□:工|□庭:校|□海:航|候香
ショウ|□品:商|文□:章|□負:勝|照招
セイ|□理:整|□功:成|□造:製|性勢
カン|水□:管|□光:観|習□:慣|感完
シン|□者:信|前□:進|□聞:新|深真
キ|□械:機|□間:期|□録:記|気季
ヨウ|西□:洋|□心:用|落□:葉|様要
セン|□手:選|直□:線|汽□:船|戦千
トウ|□山:登|本□:当|□票:投|答島
`);

// Each set uses one option bank. A character occurs at most once per set.
export const definitionSets = [
  ['通学','運転','植林','着席','帰国'],
  ['造船','記録','消火','登校','解散'],
  ['選曲','帰宅','調整','貯金','採点'],
  ['発芽','筆記','通訳','納税','就任'],
  ['録音','観測','選挙','傷口','採集']
];

export const spellingPairs = rows(`
遠|そく||足|速
校|ない||内|台
夏|やす|み|休|木
画|よう|紙|用|羊
|えん|足|遠|園
|しん|聞|新|親
|かい|場|会|回
|ちょう|上|頂|長
|こう|園|公|工
風|せん||船|線
朝|しょく||食|色
東|ぐち||口|日
|しょ|店|書|所
|とう|番|当|答
青|ぞら||空|雲
|ほう|向|方|歩
`);

export const threeCharacterWriting = rows(`
図書室|トショシツ|昼休みには{}で本を読む。
反作用|ハンサヨウ|力を加えると{}が生じる。
保健室|ホケンシツ|頭が痛くなり、{}で休んだ。
不自然|フシゼン|この文章の表現は少し{}だ。
`);
