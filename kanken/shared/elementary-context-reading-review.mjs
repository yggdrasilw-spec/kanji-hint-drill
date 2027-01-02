
import {normalizeReading} from '../../reading.mjs';

const examples=new Map(`
山やま|山に のぼる|やまに のぼる
近ちか|学校の 近く|がっこうの ちかく
頭とう|列の 先頭|れつの せんとう
頭あたま|頭に ぼうしを かぶる|あたまに ぼうしを かぶる
海かい|海上|かいじょう
海うみ|海で およぐ|うみで およぐ
家か|家族|かぞく
家いえ|家に 帰る|いえに かえる
首しゅ|首都|しゅと
首くび|首を かしげる|くびを かしげる
池ち|電池|でんち
池いけ|池の こい|いけの こい
風ふう|台風|たいふう
風かぜ|風が ふく|かぜが ふく
楽がく|音楽|おんがく
楽たの|楽しい|たのしい
心こころ|心が おどる|こころが おどる
合ごう|合計|ごうけい
合あ|力を 合わせる|ちからを あわせる
切せつ|大切|たいせつ
切き|紙を 切る|かみを きる
作つく|工作で 飛行機を 作る|こうさくで ひこうきを つくる
売ばい|売店|ばいてん
売う|花を 売る|はなを うる
教きょう|教室|きょうしつ
教おし|やり方を 教える|やりかたを おしえる
通つう|通学|つうがく
通とお|公園を 通る|こうえんを とおる
開かい|開会|かいかい
開ひら|本を 開く|ほんを ひらく
植しょく|植物|しょくぶつ
植う|なえを 植える|なえを うえる
重じゅう|体重|たいじゅう
重おも|にもつが 重い|にもつが おもい
決き|当番を 決める|とうばんを きめる
調ちょう|体調|たいちょう
調しら|図かんで 調べる|ずかんで しらべる
消しょう|消火|しょうか
消け|ろうそくの 火を 消す|ろうそくの ひを けす
深しん|深海|しんかい
深ふか|深い 池|ふかい いけ
寒かん|寒波|かんぱ
寒さむ|寒い 朝|さむい あさ
落お|葉が 落ちる|はが おちる
緑りょく|緑茶|りょくちゃ
緑みどり|葉の 緑|はの みどり
無ぶ|無事|ぶじ
無な|何も 無い|なにも ない
利り|利用|りよう
利き|気が 利く|きが きく
`.trim().split('\n').map(line=>{const [key,text,reading]=line.split('|');return [key,{text,reading}];}));

export function elementaryReadingUseTarget(q,p) {
  if (q.sectionId==='onkun' && p.type==='choice-generic' && ['音読み','訓読み'].includes(p.answer)) {
    const match=/^(\p{Unified_Ideograph})[（(]([ぁ-ゖ]+)[）)]/u.exec(p.word||'');
    if (!match) return null;
    const [,word,reading]=match;
    return {section:q.sectionId,word,reading,kind:'reading-use',answer:p.answer,
      example:examples.get(word+reading)};
  }
  if (q.sectionId==='sec3-onkun' && q.subtype==='same-kanji-pair' && p.target && p.answer && q.pair?.length===2) {
    return {section:q.sectionId,word:p.target,reading:p.answer,kind:'reading-contrast',
      contexts:[p,...q.pair.filter(other=>other!==p)]};
  }
  return null;
}

const oneHan=/^\p{Unified_Ideograph}$/u;
export function elementaryWordSlotTarget(q,p) {
  const original=q.sectionId==='sec6-word-write' && p.subtype==='word-write';
  const practice=q.sectionId==='sec7-sentence-write' && q.practiceOnly && /^k10-/u.test(q.id) && !p.cue;
  if (!(original||practice) || p.type!=='handwriting' || p.boxes!==1 || !oneHan.test(p.answer) ||
      p.kanaTail || !p.reading || (!p.before && !p.after)) return null;
  if (q.practiceOnly && ((p.before||'')+(p.after||'')).includes(p.answer)) return null;
  return {section:'sec6-word-write',word:(p.before||'')+p.answer+(p.after||''),
    reading:normalizeReading(p.reading),answer:p.answer,kind:'word-slot',cue:p.cue};
}

const wordSlots=[
  ['円','えん','おやつを かって、おつりを 五',' もらった。'],
  ['円','えん','二十','の けしゴムを かいました。'],
  ['本','ほん','かばんに ','を 二さつ いれた。'],
  ['学','がっ','ともだちと ','こうの まえで あう。'],
  ['校','こう','','もんの まえに、せんせいが たっていた。'],
  ['百','ひゃく','とけいで はかりながら、','メートルを はしった。'],
  ['土','ど','こんしゅうの ','よう日は、おじいちゃんの いえに いく。'],
];

export function elementaryWordSlotPractice(bank) {
  if (bank.kankenGrade!==10) return [];
  return wordSlots.map(([answer,reading,before,after],index)=>({
    id:'k10-word-slot-review-'+answer+'-'+(index+1),sectionId:'sec7-sentence-write',type:'handwriting',
    answer,reading,before,after,boxes:1,targetChars:[answer],practiceOnly:true,
  }));
}
