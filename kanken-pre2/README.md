# 漢検準2級

練習は `/kanken-pre2/`、模試は `/kanken-pre2/mock/`。3級の練習画面から準2級の練習へ移動できます。練習問題と模試はいずれも独自作問です。記録のブラウザー保存キーは `kanken-drill-v1-gradepre2` です。

## 出題と配点

対象1,951字は既習1,623字と準2級新出328字。模試3回はいずれも2026年度第1回Aおよび第2回D・Eと同じ形式で、120採点単位、60分、200点。判定の目安は140点です。2024年度第3回Gでは大問2が部首だったため、部首は通常練習にも収録しています。

| 大問 | 形式 | 単位 | 点 |
| --- | --- | --- | --- |
| 1 | 読み | 30欄、ひらがな | 30 |
| 2 | 音訓読み | 同じ字の音訓5組。各組の音と訓を独立に1点ずつ | 10 |
| 3 | 熟語の構成 | 10問、各2点 | 20 |
| 4 | 四字熟語 | 漢字一字の補充10問と同じ語群から意味を選ぶ5問。各2点を独立採点 | 30 |
| 5 | 対義語・類義語 | 各5問。読み候補に対応する熟語二字を一組で各2点 | 20 |
| 6 | 同音・同訓異字 | 5組に2欄ずつ、漢字一字で各2点 | 20 |
| 7 | 誤字訂正 | 誤字・正字がそろって各2点、5問 | 10 |
| 8 | 漢字と送り仮名 | 漢字一字と送り仮名がそろって各2点、5問 | 10 |
| 9 | 書き取り | 下線部全体で各2点、25問 | 50 |

四字熟語の意味選択では、一字分を空欄にした候補を表示します。手書きが「要確認」の場合は既存の採点器と同じく模試の暫定得点に含まれ、結果画面で訂正できます。

[漢検の級概要・級別漢字表](https://www.kanken.or.jp/kanken/grades/overview/)
[準2級の検定時間](https://www.kanken.or.jp/kanken/grades/meyasucheck/grade-p2/)
[2026年度第1回Aの問題と解答](https://www.kanken.or.jp/kanken/grades/sample/)
[2024年度第3回Gの問題](https://www.kanken.or.jp/kanken/grades/sample/data/outline_degree_example_j2m.pdf) · [標準解答](https://www.kanken.or.jp/kanken/grades/sample/data/outline_degree_example_j2k.pdf)
[2026年度第2回Dの標準解答](https://www.kanken.or.jp/kanken/result/data/kanken_hyoujun_kaitou20261018.pdf#page=4) · [Eの標準解答](https://www.kanken.or.jp/kanken/result/data/kanken_hyoujun_kaitou20261023.pdf#page=2)
[漢検の採点基準](https://www.kanken.or.jp/kanken/saiten/) · [常用漢字表](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/pdf/joyokanjihyo_20101130.pdf)

## 問題を追加する

新出字の基本問題は `practice-core-a.mjs` と `practice-core-b.mjs` に置いています。同じ字の別文脈は `practice-second-context.mjs` の形式で、次のファイルを追加し、`practice.mjs` で別の系列と未使用のセット番号を割り当てます。既存の系列・IDは維持します。目標字の読みは常用漢字表の見出しで記録します。連濁・促音で変わった読みや、語に固有の読みは音訓の種類数に足しません。

模試は `paper-3.mjs` を参照し、`papers.mjs` に次の番号で登録します。書き取り対象を変更した場合は、KanjiVGから筆順パスを再生成します。抽出元は KanjiVG の `9b39713b8901dbd8ac7fc69d27935168e3e44553`。筆順パスは © Ulrich Apel、CC BY-SA 3.0 です。

```sh
node scripts/build-pre2-paths.mjs /path/to/kanjivg/kanji
node scripts/audit-pre2.mjs /path/to/級別漢字表.pdf /path/to/常用漢字表.pdf
APP_URL=http://127.0.0.1:8897/ node tests/kanken-pre2-browser.mjs
APP_URL=http://127.0.0.1:8897/ PRE2_PAPER=2 node tests/kanken-pre2-browser.mjs
APP_URL=http://127.0.0.1:8897/ PRE2_PAPER=3 node tests/kanken-pre2-browser.mjs
```

監査のPDF引数は任意です。音訓・出題対象の集計、同文・近似文、答えと設問が同じ文に出ていないかを機械検査し、語義の違いによる別解は目視で確認します。
