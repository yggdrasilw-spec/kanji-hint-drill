# 漢検3級 第3回模試

第1・2回と通常練習を含むレビュー済み `6cb3811` に、第3回のオリジナル問題を追加します。既存の設問、問題ID、履歴の形式、共通の採点処理はそのままです。第3回の保存IDは `k3-paper-3`、設問の接頭辞は `k3-m3-` です。

2026年度第1回Aの形式に合わせた10大問・120小問・200点・60分です。送り仮名は漢字とひらがな、四字熟語は漢字二字、誤字訂正は誤字・正字の両欄を採点します。用紙と解答は出題形式の確認に使いました。 [公式問題](https://www.kanken.or.jp/kanken/grades/sample/data/outline_degree_example_3m_3.pdf) · [標準解答](https://www.kanken.or.jp/kanken/grades/sample/data/outline_degree_example_3k_3.pdf) · [配点資料](https://www.kanken.or.jp/dan-sprt/kanken/tool/data/sup_k_h_c_10_1.pdf#page=4)

| 大問 | 小問 | 点 | 本文に新出字あり | 正答に新出字あり |
| --- | ---: | ---: | ---: | ---: |
| 読み | 30 | 30 | 25 | — |
| 同音・同訓異字 | 15 | 30 | 3 | 12 |
| 漢字識別 | 5 | 10 | 1 | 4 |
| 熟語の構成 | 10 | 20 | 5 | — |
| 部首 | 10 | 10 | 9 | — |
| 対義語・類義語 | 10 | 20 | 1 | 2 |
| 漢字と送り仮名 | 5 | 10 | 2 | 3 |
| 四字熟語 | 10 | 20 | 2 | 3 |
| 誤字訂正 | 5 | 10 | 1 | 1 |
| 書き取り | 20 | 40 | 2 | 15 |
| 合計 | 120 | 200 | 51 | 40 |

本文と正答に現れる新出字は重複を除いて87字／284字（30.6%）です。本文53字、正答38字で、本文には選択肢や空欄に書く字を含めません。正答の集計は漢字を答える大問を対象とし、誤字訂正では正字を数えました。新出字が正答に入る数は、書き取り15／20、同音異字12／15、漢字識別4／5です。既習字の設問には「切削」「乱獲」「上塗り」など、文脈で意味を取る語も入れました。配当の比率は難易度そのものの測定値ではありません。 [級別漢字表](https://www.kanken.or.jp/kanken/outline/data/outline_degree_national_list20200217.pdf#page=10)

## 検証手順

- `node --test tests/kanken3.test.mjs tests/kanken3-paper2.test.mjs tests/kanken3-paper3.test.mjs tests/kanken3-practice-expansion.test.mjs`。新出字の集計は `GRADE3_PAPER3_REPORT=1`。既存データとの同一性を確認するときは `GRADE3_PAPER3_REFERENCE` に基点の `kanken3/questions.mjs` を指定します。
- 既存2回・通常練習・第3回内で、出題語の漢字表記、正規化した問題文、12字以上で編集距離20%以下の近似文を照合します。候補を入れ替えた別解、露出する正答、認識ラベルと配当を検査します。
- 同音の選択肢25字と送り仮名5問を常用漢字表、部首10問の対応をKanjiVGの分類と照合しました。別の部首表記があり得る場合も、設問の四択には同じ部首の異なる形を並べていません。 [常用漢字表の音訓索引](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/kanji/joyokanjisakuin/)
- 追加の手書き参照データ17字は `node scripts/build-grade3-paths.mjs <KanjiVGのSVGディレクトリ> --paper3` で生成します。 [KanjiVG](https://kanjivg.tagaini.net/) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- `APP_URL` をローカルサーバーに設定し、`GRADE3_PAPER=1`、`2`、`3` で `node tests/kanken3-browser.mjs` を実行します。
