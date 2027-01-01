const fillRows = `
4|冷静沈着|沈|ちん|試合直前に会場が変わったが、チームの係は□に選手を案内した。|落ち着いていて、あわてないこと。
4|自業自得|得|とく|連絡を読まず集合に遅れたのだから、□だと反省した。|自分の行いの結果を自分で受けること。
4|前途多難|途|と|工事の資金も人手もまだ足りず、事業は□だ。|これから先に多くの困難が予想されること。
4|意気投合|投|とう|初対面の二人は野鳥の話で□し、二人で観察会へ行った。|互いの気持ちや考えがよく合うこと。
3|温故知新|温故|おんこ|地域に伝わる保存方法から現代の防災用品を考案するのは、□の一例だ。|過去を学んで新しい知識を得ること。
3|無病息災|息災|そくさい|祖父母の□を願って、年賀状を送った。|病気をせず、元気で過ごすこと。
3|順風満帆|満帆|まんぱん|開業してから注文が途切れず、店の経営は□だった。|物事がすべて順調に進むこと。
3|孤軍奮闘|孤軍|こぐん|仲間が全員欠席したので、彼女は一人で展示の説明をして□した。|助けがないまま一人で懸命に取り組むこと。
pre2|優柔不断|柔|じゅう|どの案にも利点があると言うばかりで、部長は□な態度を改めなかった。|決断できず、いつまでも迷うこと。|じゅう・ぜん・きん・こう
pre2|内憂外患|患|かん|組織内の対立と外部からの圧力が重なり、代表は□の状態に置かれた。|内部の心配事と外部からの困難が重なること。|かん・れつ・らん・ぼう
pre2|自画自賛|賛|さん|原稿を見せる前から、作者は最高の出来だと□していた。|自分の仕事や作品を自分でほめること。|さん・きょう・しん・しょう
pre2|異曲同工|曲|きょく|二つの舞台は演出こそ違ったが、伝えた主題は□だった。|やり方は違っていても、本質や趣が共通すること。|きょく・しょう・じゅう・さく
2|雲散霧消|霧消|むしょう|観測の誤りが判明すると、新発見への期待は□した。|まとまっていたものが跡形もなく消えること。|むしょう・いっそう・せいいき・ざんぞう
2|同床異夢|異夢|いむ|会議では協力を約束したが、二社が期待した利益は別々で、実態は□だった。|同じ立場や形を取りながら、思惑が異なること。|いむ・いどう・せんしん・らっか
2|千載一遇|千載|せんざい|廃線になる前の列車で取材できるのは、□の機会だった。|めったにない好機。|せんざい・しちてん・なんこう・ぜんと
2|鶴立鶏群|鶴立|かくりつ|新人の中で唯一、難しい作業を難なく終えた彼は□の存在だった。|多くの人にまじって、特に優れていること。|かくりつ・てきざい・けんこん・しんき
pre1|読書三余|三余|さんよ|農家の日記に、雨の日には畑に出ず□を実践したと記されていた。|仕事の余暇を活用して読書すること。|さんよ・きょくすい・きんしゅう・ふしょう
pre1|鴻鵠之志|鴻鵠|こうこく|村を出た若者は、広い世界で学ぼうと□を抱いていた。|大きな目標を目指す志。|こうこく・がりょう・はんすい・てっし
pre1|傍若無人|無人|ぶじん|混雑した車内で大声を出し続けるその振る舞いは、□だった。|周囲を気にせず、勝手に振る舞うこと。|ぶじん・しゅうち・らっか・れんぼ
pre1|雌伏雄飛|雌伏|しふく|人知れず技術を磨いた若者が、独立して広く活躍した。師はその歩みを□になぞらえた。|機会を待って力を蓄え、のちに大きく活躍すること。|しふく・けいこう・さゆう・しゅうり
`.trim();
const meaningRows = `
pre2|優柔不断|優□不断|どの企画を選ぶか尋ねられても答えを先延ばしにし、いつまでも決められない様子。|意志□弱・□口同音・無□無策
pre2|自画自賛|自画自□|作品を作った本人が、自分ほど見事な仕事をした者はいないとほめる様子。|意□投合・自□自得・有□無実
pre2|異曲同工|異□同工|話の組み立て方はまったく違う二人が、聞き手に同じ余韻を残した状況。|□床異夢・前□多難・同□相求
2|雲散霧消|雲散□□|誤解の原因だった資料が訂正され、会場を包んでいた疑念が跡形もなく消えた状況。|□□一貫・同床□□・沈思□□
2|同床異夢|同床□□|同じ団体で同じ計画を進めているが、各人が心の内で望む結果はばらばらな状況。|雲散□□・□□一遇・首尾□□
2|千載一遇|□□一遇|長く閉じていた資料室を、調査の途中で一日だけ見学できることになった。このようなまれな機会。|同床□□・和魂□□・怒髪□□
pre1|曳尾塗中|とちゅう|高い役職を勧められても受けず、野山で自由な日々を選んだ生き方。|曳尾〈塗中〉・〈一衣〉帯水・〈首尾〉一貫・千載〈一遇〉
pre1|伯楽一顧|いっこ|名もない演奏家が、力量を見抜いた音楽家に見いだされ、舞台に立つきっかけを得た状況。|伯楽〈一顧〉・〈胡蝶〉之夢・〈明鏡〉止水・傍若〈無人〉
pre1|胡蝶之夢|こちょう|夢の中の自分と目覚めた後の自分のうち、どちらが本当か見分けがつかないというたとえ。|〈胡蝶〉之夢・雲散〈霧消〉・〈読書〉三余・狐仮〈虎威〉
`.trim();
const proverbRows = `
河童の川流れ|河童|かっぱ|計算が得意な先輩も今回は転記を間違えた。仲間は「□」と笑った。|得意なことでも失敗はありうるというたとえ。
二階から目薬|目薬|めぐすり|離れた場所から細かい組み立てを指示しても、なかなか伝わらない。まるで「□」だ。|じれったく、思うように効果が出ないこと。
泣きっ面に蜂|蜂|はち|帰り道で自転車がパンクしたうえ、急な雨にも降られた。「□」とはこのことだ。|不運にさらに不運が重なること。
鬼に金棒|金棒|かなぼう|経験豊かな職人が新しい道具を手に入れたのだから、まさに「□」だ。|すでに力のある者に、さらに強みが加わること。
瓢箪から駒|瓢箪|ひょうたん|冗談で話した新商品の案が本当に採用された。「□」だと皆が驚いた。|思いがけないことが実際に起こるたとえ。
塵も積もれば山となる|塵|ちり|わずかな時間でも毎日読み続け、とうとう長編を読み終えた。「□」を実感した。|小さな積み重ねが大きな成果になること。
蛇足を加える|蛇足|だそく|簡潔な説明だけで十分だったのに、念を入れたつもりで「□」形になった。|不要な付け足しで、かえって出来を損なうこと。
閑古鳥が鳴く|閑古鳥|かんこどり|道路の開通で人の流れが変わり、以前はにぎわった店にも「□」ようになった。|客が来ず、商いがさびれていること。
`.trim();

const rows = source=>source.split('\n').map(row=>row.split('|'));
const upperSets = {4:80,3:68,pre2:130,2:125,pre1:335};
const gradeId = grade=>grade === '2' ? 'grade2' : grade;
const katakana = text=>text.replace(/[ぁ-ゖ]/gu,letter=>String.fromCharCode(letter.charCodeAt(0)+96));

export function phraseContextPractice(grade) {
  const fills = rows(fillRows).filter(([g])=>g===grade).map(([,idiomWord,answer,reading,sentence,explanation,bank],i)=>{
    const [left,right] = sentence.split('□');
    const at = idiomWord.indexOf(answer);
    return {
      id:'phrase-context-'+grade+'-completion-'+(i+1),gradeId:gradeId(grade),sectionId:'four-kanji',
      practiceOnly:true,set:upperSets[grade],type:'handwriting',subtype:'completion',
      idiomWord,answer,boxes:[...answer].length,reading,
      before:left+idiomWord.slice(0,at),after:idiomWord.slice(at+answer.length)+right,
      ...(bank ? {blankWithoutReading:true,kanaBank:bank.split('・').sort((a,b)=>a.localeCompare(b,'ja'))} : {target:katakana(reading)}),
      instruction:bank ? '読みの候補を手がかりに、空欄の漢字を書きましょう。' : 'カタカナの部分を漢字で書きましょう。',
      explanation:idiomWord+'。'+explanation,
    };
  });
  const meanings = rows(meaningRows).filter(([g])=>g===grade).map(([,idiomWord,answer,word,options],i)=>{
    const choices = options.split('・');
    return {
      id:'phrase-context-'+grade+'-meaning-'+(i+1),gradeId:gradeId(grade),sectionId:'four-kanji',
      practiceOnly:true,set:upperSets[grade],subtype:'meaning',idiomWord,answer,word,
      ...(grade==='pre1' ?
        {type:'reading-choice',requireHiragana:true,kanaBank:choices,
          instruction:'意味に合う熟語を選び、〈 〉の部分の読みを答えましょう。'} :
        {type:'choice-generic',choices:[answer,...choices],instruction:'説明に合う四字熟語を選びましょう。'}),
      explanation:idiomWord+'。'+(grade==='pre1'?'〈 〉の部分の読みは「'+answer+'」。':''),
    };
  });
  if (grade !== 'pre1') return [...fills,...meanings];
  const proverbs = rows(proverbRows).map(([reviewPhrase,answer,reading,example,explanation],i)=>{
    const [left,right] = example.split('□');
    const at = reviewPhrase.indexOf(answer);
    return {
      id:'phrase-context-pre1-proverb-'+(i+1),gradeId:grade,sectionId:'proverbs',practiceOnly:true,
      set:upperSets[grade],type:'handwriting',reviewPhrase,answer,boxes:[...answer].length,reading,target:katakana(reading),
      before:left+reviewPhrase.slice(0,at),after:reviewPhrase.slice(at+answer.length)+right,
      explanation:reviewPhrase+'。'+explanation,
    };
  });
  return [...fills,...meanings,...proverbs];
}
