# 部首ヒントの字形・名称

漢検5〜10級のアプリ内で使用する部首を対象とする。出題バンクを走査して、共通部首のヒント、書き取り単問のヒント、部首そのものを問う問題を棚卸しする。部首そのものを問う問題は、従来の選択肢・手書き欄を使い、答え合わせ・提出後に図と名前を表示する。

| 対象 | 現行の出題 | 旧形式 |
| --- | ---: | ---: |
| 共通の部首を見せる問題 | 83 | 0 |
| 単問の書き取りヒント | 0 | 375 |
| 部首そのものを答える問題 | 66 | 19 |
| 図・名称の照合済み | 149/149 | 394/394 |

出題プールは「廃止済み」と「旧形式」を除外する。旧形式も保存済み問題を表示する場合に対応する。位置付きの図は現行29種類、旧形式も含めて33種類。旧形式も含めて部首の正字に換算すると康熙字典214部首のうち32種類に対応する。アプリ用の正字単独図は0種類。比較用の6図はこの集計に含めない。

## 出典と確認方法

- 位置と画線は、リポジトリ既存のKanjiVG由来データの部品番号・座標を使用。[KanjiVGのSVG仕様](https://kanjivg.tagaini.net/svg-format.html)
- 部首の審査基準は協会の「漢検要覧 2〜10級対応」。ここでの名称・部首分類の照合は協会公開の漢字ペディアによる。各部首索引の確認済み字と出典URLを `scripts/kanken-radical-evidence.json` に収録。[採点基準](https://www.kanken.or.jp/kanken/grades/overview/) [漢字ペディアの出典](https://www.kanken.or.jp/topics/2015/post_14.html)
- 図の著作者はUlrich Apel（KanjiVG）。元の座標で部品の画線だけを残し、線幅と色を調整して空欄の点線枠を追加。各SVGに原図・変更内容・ライセンスを記録。改変SVGはCC BY-SA 3.0で利用できる。[KanjiVG](https://kanjivg.tagaini.net/) [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- SVGの名前をアクセシブルなHTMLテキストとして表示する。代表字や他の構成部分の画線は問題画面に出さない。

## 間違えやすい組み合わせ

| ケース | 確認結果 |
| --- | --- |
| 日の位置 | 明・時・晴では左の日へん。星は上、春は下。上・下の図は比較用。[日部](https://www.kanjipedia.jp/sakuin/bushu/detail/4/72) |
| 氵と水 | 氵は左に入る「さんずい」、水は部首の正字。[水部](https://www.kanjipedia.jp/sakuin/bushu/detail/4/85) |
| 阝の左右 | 院・階の左は阜部のこざとへん。都の右は邑部のおおざと。右は比較用。[阜部](https://www.kanjipedia.jp/sakuin/bushu/detail/8/170) [邑部](https://www.kanjipedia.jp/sakuin/bushu/detail/7/163) |
| 肉と月 | 腹の左は肉部のにくづき。服の左にKanjiVGで肉由来の注釈が付くが、漢字ペディアは服を月部に分類する。腹と月の図は比較用。[肉部](https://www.kanjipedia.jp/sakuin/bushu/detail/6/130) [月部](https://www.kanjipedia.jp/sakuin/bushu/detail/4/74) |
| しんにょう | 道の左下に沿う一つ点の⻌から3画を使用。正字との集計は辵に寄せる。[しんにょう](https://www.kanjipedia.jp/sakuin/bushu/detail/7/162) |
| 冠・下・囲い | 雪の雨は上、思の心は下、間の門は囲い。空欄は各図の残りの側に置く。[雨部](https://www.kanjipedia.jp/sakuin/bushu/detail/8/173) [心部](https://www.kanjipedia.jp/sakuin/bushu/detail/4/61) [門部](https://www.kanjipedia.jp/sakuin/bushu/detail/8/169) |
| 前のりっとう | KanjiVGの位置属性が空欄。原図の8・9画から右の刂であることを確認。[KanjiVG 前.svg](https://github.com/KanjiVG/kanjivg/blob/master/kanji/0524d.svg) [刀部](https://www.kanjipedia.jp/sakuin/bushu/detail/2/18) |
| 廃止済み6件 | 字の宀（3件）と初の衤（1件）は字形上の部品。辞書部首はそれぞれ子と刀。助の亻（2件）は部品照合できず、辞書部首は力。現役の出題には使わない。[子部](https://www.kanjipedia.jp/sakuin/bushu/detail/3/38) [刀部](https://www.kanjipedia.jp/sakuin/bushu/detail/2/18) [力部](https://www.kanjipedia.jp/sakuin/bushu/detail/2/19) |

## 再生成

```sh
node scripts/build-kanken-radical-hints.mjs <review-output-dir>
```

指定フォルダーに `audit.json`、`catalog.json`、`contact-sheet.svg` と比較用SVGを生成する。カタログには部首ハンターとの照合用に、漢字ペディアの索引番号付きの部首ID、康熙字典番号、実際の形、形ID、位置、表示名、位置に対応する別名、出典を記録する。番号体系が異なるため、照合には漢字ペディアの索引ページを使う。部首ハンターの辞書照合データとカタログの索引URLで突き合わせられる。コンタクトシートの白はアプリ用、黄色は比較用。濃い線が部品の画線、点線の枠が空欄。各図の下に位置と出典字を記載する。新しい出題に対応する画線・名称・辞書照合が欠けている場合は監査に出し、アプリ用ファイルは更新しない。出題バンク本体の更新は不要。
