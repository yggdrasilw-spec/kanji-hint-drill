import {katakana} from '../../kanken-pre2/items.mjs';

const endings = `
4|k4-m1-okurigana-01-r2|詳|くわしい|しい||0|魚の種類に□同級生に、絵に描いた魚の名前を聞いた。
4|k4-m1-okurigana-02-r2|薄|うすめる|める||0|絵の具の色が濃いときは、水で□。
4|k4-m1-okurigana-03-r2|乱|みだれる|れる||0|机を動かしたら、きれいにそろえた列が□。
4|k4-m1-okurigana-04-r2|恐|おそれる|れる||0|結果を□より、今できる準備をしておこう。
4|k4-m1-okurigana-05-r2|営|いとなむ|む||0|おじは町の駅前で小さな店を□。
4|k4-m2-okurigana-01-r2|捕|とらえる|らえる||0|放牧場から出た羊を、係が網を使って□。
4|k4-m2-okurigana-02-r2|浮|うかべる|かべる||0|話を聞いた妹は、顔にえみを□。
4|k4-m2-okurigana-03-r2|認|みとめる|める||0|相手の工夫を□ことから、協力が始まった。
4|k4-m2-okurigana-04-r2|畳|たたむ|む||0|雨がやんだら、かさを□。
4|k4-m2-okurigana-05-r2|整|ととのえる|える||0|試合の前に道具の数をそろえ、準備を□。
4|k4-m3-okurigana-01-r2|悩|なやましい|ましい||0|大切な二つの行事が重なり、どちらに出るか□問題になった。
4|k4-m3-okurigana-02-r2|響|ひびく|く||0|学校の合図の音が、川の向こう岸まで□。
4|k4-m3-okurigana-03-r2|詳|くわしく|しく||0|見つけた石の特徴を、ノートに□書いた。
4|k4-m3-okurigana-04-r2|包|つつんで|んで||0|作った花かざりを紙で□、持ち帰った。
4|k4-m3-okurigana-05-r2|誇|ほこらしい|らしい||0|一年間通い続けた妹は、賞状を受け取って□気持ちになった。
3|k3-m1-okurigana-01|恨|うらむ|む||1|思いどおりにいかなくても、友人を□理由はない。
3|k3-m1-okurigana-02|飽|あき|き||1|同じ料理が続いて味に□てしまい、別の料理を試した。
3|k3-m1-okurigana-03|焦|あせらず|らず||1|手順を忘れても、□、説明書を確かめてから作業を続けよう。
3|k3-m1-okurigana-04|硬|かたく|く||1|気温が下がり、道の土が□なった。
3|k3-m1-okurigana-05|衰|おとろえ|え||1|地域の商店街の活気が□、閉店する店が増えた。
3|k3-m2-okurigana-01|劣|おとる|る||1|新機種は小型だが、性能は従来の製品に□ことはない。
3|k3-m2-okurigana-02|催|もよおした|した||1|図書館は開館の日に合わせて、子どもの読書会を□。
3|k3-m2-okurigana-03|和|やわらいだ|らいだ||1|夕方になると、昼から続いた暑さが□。
3|k3-m2-okurigana-04|慎|つつしんで|んで||1|のどを痛めたので、大声で話すのを□しばらく声を休めた。
3|k3-m2-okurigana-05|著|いちじるしい|しい||1|調査の結果、二つの地区では人口の差が□。
3|k3-m3-okurigana-01|潔|いさぎよく|く||1|決勝で敗れた選手は、□負けを認めて相手と握手した。
3|k3-m3-okurigana-02|脅|おびやかす|かす||1|大型船の航行が増え、川を使う小舟の安全を□。
3|k3-m3-okurigana-03|憂|うれえて|えて||1|練習場所が減ることを□、地域の団体は利用者の意見を集めた。
3|k3-m3-okurigana-04|惑|まどわされず|わされず||1|見慣れた図に□、目盛りの間隔を読み直そう。
3|k3-m3-okurigana-05|倣|ならって|って||1|先の班の進め方に□、私たちも分担を決めた。
pre2|kp2-okurigana-m1-01|損|そこなう|なう||1|保存の温度が合わないと、食品の風味を□。
pre2|kp2-okurigana-m1-02|恥|はじた|じた||1|うわさだけで人を責めた自分の態度を□。
pre2|kp2-okurigana-m1-03|久|ひさしい|しい||1|町の商店街に、映画館がなくなってから□。
pre2|kp2-okurigana-m1-04|慕|したって|って||1|子どもたちは、長く世話になった先生を□話を聞きに行く。
pre2|kp2-okurigana-m1-05|携|たずさわる|わる||1|文化財の調査に□人を集め、現地で記録を取った。
pre2|kp2-okurigana-m2-01|伴|ともなう|う||1|道具を入れ替えるには、一定の費用が□。
pre2|kp2-okurigana-m2-02|育|はぐくむ|む||1|異なる意見を聞く機会は、広い視野を□。
pre2|kp2-okurigana-m2-03|傾|かたむく|く||1|土台の一方が沈むと、塀が道路側に□。
pre2|kp2-okurigana-m2-04|醜|みにくい|い||1|お互いの悪口を言い合う□争いになった。
pre2|kp2-okurigana-m2-05|恭|うやうやしい|しい||1|小さな使者は、□身ぶりで貴重な書を差し出した。
pre2|kp2-okurigana-m3-01|顧|かえりみる|みる||1|傷の危険を□ことなく、彼は足場を渡って仲間を助けた。
pre2|kp2-okurigana-m3-02|挙|あげる|げる||1|計画の欠点を説明するため、検討した事例を二つ□。
pre2|kp2-okurigana-m3-03|誘|さそった|った||1|帰り道で、図書館の展示を見に行こうと友人を□。
pre2|kp2-okurigana-m3-04|担|になう|う||1|新しい館の運営を□職員が、地域の人から意見を聞く。
pre2|kp2-okurigana-m3-05|欺|あざむく|く||1|架空の料金を示して客を□行為が問題になった。
2|k2-okurigana-m1-01|曇|くもる|る||1|湯気が当たると眼鏡が□ので、少し後ろへ下がった。
2|k2-okurigana-m1-02|羨|うらやむ|む||1|兄の成績を□だけで終わらず、自分でも学び直した。
2|k2-okurigana-m1-03|遡|さかのぼる|る||1|この建物が建てられた理由を知るため、創立時の記録まで□。
2|k2-okurigana-m1-04|握|にぎる|る||1|手を離すと道具が落ちるので、柄を強く□。
2|k2-okurigana-m1-05|縮|ちぢむ|む||1|ゴムの端を引いてから手を離すと、元の長さまで□。
2|k2-okurigana-m2-01|侮|あなどる|る||1|相手が新人だという理由で□と、予想を超えた技量に負けかねない。
2|k2-okurigana-m2-02|癒|いやす|やす||1|短い旅は、働き続けた半年の疲れを□ための休暇だ。
2|k2-okurigana-m2-03|漂|ただよう|う||1|古い木の箱を開けると、ほのかな香りが□。
2|k2-okurigana-m2-05|漏|もれる|れる||1|ふたをゆるめたまま袋に入れると、中の液体が□ことがある。
2|k2-okurigana-m3-01|拭|ぬぐう|う||1|作業を終えると、額に流れた汗を布で□。
2|k2-okurigana-m3-02-r2|携|たずさえて|えて||1|調査員は地図と記録帳を□山の調査に出発した。
2|k2-okurigana-m3-03|慰|なぐさめる|める||1|別れを悲しむ子を□ために、祖父は夜まで話を聞いた。
`.trim().split('\n');

const corrections = `
4|k4-m1-correction-01|有優|優先|雪の日は到着の早さより、車の安全を有先した。
4|k4-m1-correction-02|連練|訓練|朝の防災訓連では、別の出口から外に出る手順も試した。
4|k4-m1-correction-03|前全|安全|食品の安前を確かめるために、給食室で温度を記録する。
4|k4-m1-correction-04|時事|記事|町の祭りについての記時が、今朝の新聞に載った。
4|k4-m1-correction-05|白拍|拍手|台に上がった優勝選手を、観客は白手で迎えた。
4|k4-m2-correction-01|方報|予報|風が強まるとの予方を受けて、船は運航を見合わせた。
4|k4-m2-correction-02|則測|観測|流れ星を観則するため、町の明かりから離れた広場に行った。
4|k4-m2-correction-03|名迷|迷惑|早朝の大きな音は、近所の名惑になる。
4|k4-m2-correction-04|団断|決断|目標を取りやめるかどうか、代表はその場で決団した。
4|k4-m2-correction-05|天点|点検|長い旅に出る前に、自転車のブレーキを天検した。
4|k4-m3-correction-01|底定|予定|来週は新しい図書館を見に行く予底を立てた。
4|k4-m3-correction-02|採取|受け取った|郵便で届いた品を、玄関で妹が受け採った。
4|k4-m3-correction-03|点典|式典|学校ができて百年を祝う式点に、卒業生を招いた。
4|k4-m3-correction-04|正整|整備|自転車で遠出する前に、タイヤやブレーキを正備した。
4|k4-m3-correction-05|起記|記憶|幼いころに家の前で見た景色を、今でもはっきりと起憶している。
3|k3-m1-correction-01|時示|開示|申し出を受けた役所は、調査の結果を開時した。
3|k3-m1-correction-02|算産|生産|農園では冬にも野菜を生算できるよう温室を増やした。
3|k3-m1-correction-03|量了|完了|資料の発送が完量したら、依頼した人に連絡する。
3|k3-m1-correction-04|託拓|開拓|商社は地元の品を売る新しい市場を開託した。
3|k3-m1-correction-05|粋水|増水|上流で大雨が降って川が増粋し、遊歩道は通行止めになった。
3|k3-m2-correction-01|以意|意志|困難な目標を達成するには、最後まで続けるという強い以志が必要だ。
3|k3-m2-correction-02|値置|措置|市は事故を防ぐために、急な坂を夜は通行止めにする措値を取った。
3|k3-m2-correction-03|申伸|延伸|新しい駅の建設に合わせて、路線の延申が決まった。
3|k3-m2-correction-04|基記|記録|夏の間は毎朝、庭に来た鳥の種類を基録した。
3|k3-m2-correction-05|官管|保管|引き渡すまで、預かった書類を金庫で保官した。
3|k3-m3-correction-01|準順|道順|地図を広げ、集合場所から山小屋までの道準を確かめた。
3|k3-m3-correction-02|低定|鑑定|持ち込まれた絵の作者を確かめるため、画廊が鑑低を頼んだ。
3|k3-m3-correction-03|照象|対象|この割引の対照は、三日前までに申し込んだ利用者だ。
3|k3-m3-correction-04|水酔|酔客|駅前で、酒を飲んで大声を出す水客を係員がたしなめた。
3|k3-m3-correction-05|必筆|直筆|額に入った手紙は、作家が恩師に送った直必の書状だ。
pre2|kp2-correction-m1-01|強響|反響|がけの間で呼びかけると、声が何度も反強した。
pre2|kp2-correction-m1-02|伸申|答申|審議会は調査結果を踏まえ、町の交通計画について市長に答伸した。
pre2|kp2-correction-m1-03|廷定|協定|共同で川を管理するため、二つの自治体が協廷を結んだ。
pre2|kp2-correction-m1-04|事示|掲示|会場の入り口に当日の進行表を掲事した。
pre2|kp2-correction-m1-05|考工|施工|空調を新しく取り付けるため、利用者の少ない時期に施考する。
pre2|kp2-correction-m2-01|火化|劣化|長く日に当たった看板は、表面の塗膜が劣火していた。
pre2|kp2-correction-m2-02|科火|防火|共同住宅では防科のため、廊下に物を置かないようにしている。
pre2|kp2-correction-m2-03|服幅|拡幅|すれ違いにくい歩道を拡服し、二人が並んで歩けるようにした。
pre2|kp2-correction-m2-04|幣弊|疲弊|長期の不作で農家の経営が疲幣した。
pre2|kp2-correction-m2-05|完還|返還|資料を持ち出した団体に、持ち主は早急な返完を求めた。
pre2|kp2-correction-m3-01|旅慮|配慮|周囲の家で眠る人に配旅して、早朝は大きな音を立てない。
pre2|kp2-correction-m3-02|値置|設置|通学する子の安全のため、交差点に信号機を設値した。
pre2|kp2-correction-m3-03|緒庶|庶務|事務室で用具の貸し出しなどの緒務を受け持っている。
pre2|kp2-correction-m3-04|官棺|納棺|遺族は故人と最後に対面し、納官の儀を見守った。
pre2|kp2-correction-m3-05|婦付|給付|申請内容が認められ、市は子育て世帯に手当を給婦した。
2|k2-correction-m1-01|期機|臨機応変|通行止めの知らせを受け、案内係は臨期応変に別の経路を示した。
2|k2-correction-m1-02|道導|誘導|火災の知らせを聞いた職員は、来館者を非常口へ誘道した。
2|k2-correction-m1-03|登討|検討|古い図面が見つかり、専門家は建物の復元が可能か検登した。
2|k2-correction-m1-04|採載|記載|製品の説明書には、作動に必要な条件が記採されている。
2|k2-correction-m1-05|定訂|訂正|会報で名前を誤って紹介したため、翌号で表記を定正した。
2|k2-correction-m2-01|値置|処置|けがをした人に、医師が必要な応急処値を施した。
2|k2-correction-m2-02|度土|出土|遺跡から出度した器の模様を調べ、使われた年代を推定した。
2|k2-correction-m2-03|源減|削減|運ぶ回数を少なくして、物流の費用を削源した。
2|k2-correction-m2-04|各画|計画|工事を梅雨に入る前に終えられるよう、担当者が計各を立てた。
2|k2-correction-m2-05|郷響|影響|急な気温の変動が苗の育ちに与える影郷を調べた。
2|k2-correction-m3-01|会回|巡回|管理人は閉館後に各階を巡会し、窓の鍵を確かめた。
2|k2-correction-m3-02|証承|伝承|村で語り継がれてきた伝証を、聞き書きにまとめた。
2|k2-correction-m3-03|池遅|遅延|倒木で鉄道が池延し、駅の窓口に乗客が集まった。
2|k2-correction-m3-04|錬練|訓練|遭難を想定した救助訓錬に、地域の団体が参加した。
2|k2-correction-m3-05|券権|著作権|図版の著作券が誰にあるか、刊行前に出版社へ問い合わせた。
pre1|kp1-m1-correction-01|択琢|切磋琢磨|若い棋士たちは互いに対局し、切磋択磨して腕を磨いた。
pre1|kp1-m1-correction-02|芳訪|探訪|建築史を調べる学生が、各地に残る古い劇場を探芳した。
pre1|kp1-m1-correction-03|宣穿|穿孔|革ひもを通す位置を測り、金具で革を宣孔した。
pre1|kp1-m1-correction-04|罰伐|伐採|強風で倒れそうな木を、歩道の安全のために罰採した。
pre1|kp1-m1-correction-05|城醸|吟醸酒|果実を思わせる香りのする吟城酒を、小さな杯で味わった。
pre1|kp1-m2-correction-01|財在|混在|古地図には、江戸時代の地名と後から加えられた地名が混財している。
pre1|kp1-m2-correction-02|階戒|警戒|大雨の後は、山沿いにある道路の崩落を警階する必要がある。
pre1|kp1-m2-correction-03|呈定|鑑定|骨董店で手に入れた書画が本物かどうか、専門家に鑑呈を頼んだ。
pre1|kp1-m2-correction-04|室湿|除湿|梅雨の間は除室機を動かし、保管場所を乾いた状態に保った。
pre1|kp1-m2-correction-05|衆修|補修|傷んだ石段を補衆し、通れるようになるまで別の道を案内した。
pre1|kp1-m3-correction-01-r2|新針|方針|展示品を保存するため、しばらく貸し出しを見合わせる方新を決めた。
pre1|kp1-m3-correction-02|席跡|痕跡|古い火事の痕席が、天井裏の黒く焦げた梁に残っていた。
pre1|kp1-m3-correction-03|休救|救助|雪で身動きが取れなくなった登山者を休助するため、隊が出発した。
pre1|kp1-m3-correction-04|洛落|脱落|印刷の工程で脚注が一行脱洛していたため、刷り直した。
pre1|kp1-m3-correction-05|想走|奔走|会場を確保するため、担当者は関係者への連絡に奔想した。
`.trim().split('\n');

const firstSet = {4:103,3:90,pre2:149,2:147,pre1:348};

export function editingContextPractice(grade) {
  const results = endings.filter(line=>line.startsWith(grade+'|')).map(line=>{
    const [,editingSource,answer,reading,kanaTail,alternatives,whole,context]=line.split('|');
    const [before,after]=context.split('□');
    return {
      id:'editing-context-'+editingSource,sectionId:'okurigana',editingSource,
      type:'handwriting',answer,reading,boxes:1,target:katakana(reading),kanaTail,before,after,
      acceptedKanaTails:alternatives ? alternatives.split('・') : [],requireHiragana:true,requireWholeAnswer:whole==='1',
      explanation:'「'+answer+kanaTail+'」。',
    };
  });
  for(const line of corrections.filter(row=>row.startsWith(grade+'|'))){
    const [,editingSource,answer,correctWord,word]=line.split('|');
    const [wrong,correct]=[...answer];
    results.push({
      id:'editing-context-'+editingSource,sectionId:'correction',editingSource,
      word,type:'handwriting',answer,boxes:2,boxLabels:['誤字','正字'],
      explanation:'「'+correctWord+'」と書きます。「'+wrong+'」を「'+correct+'」に直します。',
    });
  }
  return results.map((q,index)=>({...q,gradeId:grade==='2'?'grade2':grade,practiceOnly:true,set:firstSet[grade]+Math.floor(index/10)}));
}
