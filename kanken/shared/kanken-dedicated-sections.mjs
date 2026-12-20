const antonyms = [
  ["空席", "満席", "まん", 0, "会場に、すわれる席があるか、一つもないか"],
  ["成功", "失敗", "しっ", 0, "試作品が計画どおりにできたか"],
  ["正当", "不当", "ふ", 0, "理由が道理にかなうか"],
  ["集中", "分散", "さん", 1, "人が一か所に集まるか"],
  ["月初", "月末", "まつ", 1, "一か月の始めと終わり"],
  ["同室", "別室", "べっ", 0, "とまる部屋が同じか"],
  ["連発", "単発", "たん", 0, "打ち上げ花火を一発だけ上げるか、何発も続けて上げるか"],
  ["運動", "静止", "せい", 0, "理科で物体が動いているか"],
  ["固定", "変動", "へん", 0, "料金が同じままか動くか"],
  ["未満", "以上", "い", 0, "ある数をさかいに数を分ける"],
  ["人工", "自然", "ぜん", 1, "人の手によってできたものか"],
  ["海面", "海底", "てい", 1, "海の上の面といちばん下"],
  ["集荷", "配達", "たつ", 1, "にもつを家へとどけるか、あつめるか"],
  ["起工", "完工", "かん", 0, "工事の始めと終わり"],
  ["消極", "積極", "せっ", 0, "進んで取り組もうとするか"],
  ["本業", "副業", "ふく", 0, "中心となる仕事か、それに加えてする仕事か"],
  ["不調", "好調", "こう", 0, "体のぐあい"],
  ["冷風", "熱風", "ねっ", 0, "つめたい風と、やけどしそうな風"],
  ["黒字", "赤字", "あか", 0, "入ってくるお金と出ていくお金のどちらが多いか"],
  ["白星", "黒星", "くろ", 0, "試合で勝ったか負けたか"],
  ["上記", "下記", "か", 0, "その文よりさきに書いてあるか、あとに書いてあるか"],
  ["自力", "他力", "た", 0, "だれの力をたよりにするか"],
  ["直線", "曲線", "きょく", 0, "線がまっすぐか、丸みがあるか"],
  ["遠景", "近景", "きん", 0, "絵に出てくる物までのきょり"],
  ["晴天", "雨天", "う", 0, "行事の日に、ぬれないようにかさをさす天気かどうか"],
  ["弱火", "強火", "つよ", 0, "料理で火をどれくらい大きくするか"],
  ["実線", "点線", "てん", 0, "線がつながっているか、小さなしるしがならんでいるか"],
  ["転入", "転出", "しゅつ", 1, "よその学校にうつるか、よそから来るか"],
  ["生前", "死後", "し", 0, "人が生きていたときと、なくなったあと"],
  ["内野", "外野", "がい", 0, "野球で守る場所"],
  ["上着", "下着", "した", 0, "服を重ねて着るときの内側と外側"],
  ["終点", "起点", "き", 0, "路線が始まる場所とおわる場所"],
  ["高音", "低音", "てい", 0, "音の高さ"],
  ["勝者", "敗者", "はい", 0, "勝負の結果"],
  ["平時", "戦時", "せん", 0, "国どうしがあらそっている時期か、平和な時期か"],
  ["子犬", "成犬", "せい", 0, "犬が大人になっているか"],
  ["先行", "後続", "ぞく", 1, "列でさきに進む車とあとを追う車"],
  ["下書き", "清書", "せい", 0, "文章を書き始めるときと仕上げるとき"],
  ["有線", "無線", "む", 0, "機器の間で信号を送るのに線を使うか"],
  ["良好", "不良", "ふ", 0, "品物がきちんとできているか"],
  ["明所", "暗所", "あん", 0, "その場所に光がじゅうぶんにあるか"],
  ["洋食", "和食", "わ", 0, "料理が西洋式か日本式か"],
  ["朝日", "夕日", "ゆう", 0, "日が出るときとしずむとき"],
  ["終戦", "開戦", "かい", 0, "国どうしのあらそいが始まるか、おわるか"],
  ["南極", "北極", "ほっ", 0, "地球が回るじくの両はし"],
  ["直筆", "代筆", "だい", 0, "本人が書くか、ほかの人にたのむか"],
  ["大雨", "小雨", "こ", 0, "ふる雨の量"],
  ["点火", "消火", "しょう", 0, "火をつけるか、火を止めるか"],
  ["運行", "運休", "きゅう", 1, "電車が予定どおり走るか、とりやめるか"],
  ["消去", "記録", "ろく", 1, "きかいに文や音をのこすか、けすか"],
  ["本名", "芸名", "げい", 0, "ふだんの正式な名か、ぶたいに出るときの名か"],
  ["中古", "新品", "しん", 0, "まだ使われていない品物か"],
  ["始業", "終業", "しゅう", 0, "その日の仕事を始めるか、おえるか"],
];

const structureLabels = [
  '反対・対になる',
  '似た意味',
  '上の字が下の字を説明',
  '下から上へ読むと意味が分かる',
];

const structureWords = [
  [
    '正誤', '公私', '難易', '寒暖', '収支', '善悪', '縦横',
    '朝晩', '表裏', '取捨', '進退', '賛否', '存亡', '貸借',
    '拡縮', '紅白', '成否',
  ],
  [
    '簡易', '苦痛', '拡大', '延長', '供給', '貯蔵', '保存',
    '存在', '議論', '批評', '訪問', '裁断', '装備', '創作',
    '誕生', '尊敬', '収納', '承認', '服従', '勤務', '優良',
    '法律', '損傷',
  ],
  [
    '磁石', '絹糸', '紅茶', '砂地', '片道', '暖流', '純金',
    '若木', '乳牛', '脳波', '胸骨', '縦線', '樹皮', '専用',
    '密閉', '腹筋', '株券', '激痛', '劇場', '翌朝', '地層',
    '歌詞', '並木', '温泉', '水源', '合奏',
  ],
  [
    '納税', '受難', '除雪', '担任', '補欠', '発券', '製糖',
    '創業', '変装', '延命', '採卵', '就職', '調律', '謝恩',
    '負傷', '欠勤', '預金', '署名', '臨海',
  ],
];

const kanji = text => text.match(/\p{Unified_Ideograph}/gu) || [];

export function expandDedicatedSections(bank, curriculum) {
  const gradeOf = char => curriculum.glyphs[char]?.grade;
  let additions;
  if (bank.kankenGrade === 7) {
    additions = antonyms.map(([given, word, reading, slot, context]) => ({
      id: 'k7-dedicated-antonym-' + word,
      sectionId: 'antonym',
      type: 'handwriting',
      sampleGroup: '反対のことば',
      cue: '反対のことば　' + given + '（' + context + '）',
      before: word.slice(0, slot),
      after: word.slice(slot + 1),
      answer: word[slot],
      reading,
      boxes: 1,
      targetChars: [...new Set(kanji(given + context + word))],
      focusGrade: gradeOf(word[slot]),
      practiceDedicated: true,
      dedicatedSection: true,
    }));
  } else if (bank.kankenGrade === 5) {
    additions = structureWords.flatMap((words, category) => words.map(word => ({
      id: 'k5-dedicated-structure-' + word,
      sectionId: 'structure',
      type: 'choice-generic',
      word,
      answer: structureLabels[category],
      choices: structureLabels,
      targetChars: [...new Set(kanji(word + structureLabels.join('')))],
      focusGrade: Math.max(...kanji(word).map(gradeOf)),
      practiceDedicated: true,
      dedicatedSection: true,
    })));
  } else {
    return bank;
  }
  return {...bank, questions: [...bank.questions, ...additions]};
}

export function drawDedicatedSection(items, section, schoolGrade) {
  if (section.id === 'antonym') {
    const seen = new Set();
    const take = (questions, count) => {
      const chosen = [];
      for (const q of questions) {
        if (chosen.length === count) break;
        if (seen.has(q.reading)) continue;
        seen.add(q.reading);
        chosen.push(q);
      }
      return chosen;
    };
    const current = items.filter(q => q.focusGrade === schoolGrade);
    const earlier = items.filter(q => q.focusGrade !== schoolGrade);
    const chosen = take(current, section.mockCount - 1);
    chosen.push(...take(earlier, section.mockCount - chosen.length));
    chosen.push(...take(items, section.mockCount - chosen.length));
    const selected = new Set(chosen);
    return items.filter(q => selected.has(q));
  }

  const byCategory = Map.groupBy(items, q => q.answer);
  const quota = Math.floor(section.mockCount / structureLabels.length);
  const selected = new Set([...byCategory.values()].flatMap(group => group.slice(0, quota)));
  const usedExtra = new Set();
  for (const q of items) {
    if (selected.size === section.mockCount) break;
    if (selected.has(q) || usedExtra.has(q.answer)) continue;
    usedExtra.add(q.answer);
    selected.add(q);
  }
  return items.filter(q => selected.has(q));
}
