# 漢検4級 新出313字の通常練習を各形式1問以上にする増補

第3次レビュー済みの `ac2614e` と同じツリーを基点に、4級新出313字の字別・形式別の不足を抽出しました。読み109字、書き取り105字が不足しており、うち82字は両形式とも未出題でした。読みだけ不足していた27字と書き取りだけ不足していた23字を含め、対象は132字です。

| 追加セット | 対象字 | 読み | 書き取り | 合計 |
| --- | ---: | ---: | ---: | ---: |
| 25〜30 | 60 | 60 | 60 | 120 |
| 31〜35 | 72 | 49 | 45 | 94 |
| 計 | 132 | 109 | 105 | 214 |

| 新出313字の通常練習 | 増補前 | 増補後 |
| --- | ---: | ---: |
| 読み1問以上 | 204字 | 313字 |
| 書き取り1問以上 | 208字 | 313字 |
| 両形式とも1問以上 | 181字 | 313字 |
| 読み2問以上 | 30字 | 30字 |
| 書き取り2問以上 | 30字 | 30字 |
| 両形式とも2問以上 | 30字 | 30字 |
| 両形式とも未出題 | 82字 | 0字 |

通常練習は、読み349問、書き取り345問、四字熟語8問の計702問です。追加214問は不足していた形式をそれぞれ1問ずつ埋めます。この段階の集計目標は、各字で読みと書き取りを少なくとも1問ずつ用意することです。音訓の種類別集計はラベルの付いているセット11〜35を対象とし、各字の別の音訓・文脈を一通り学べるかどうかは別の集計です。模試は別枠で、3回の360採点欄を集計しました。セット11〜35で記録した常用音訓が2種類以上ある字は、読みで17字、書き取りで13字、両形式を通して105字です。梅雨・土産・太刀などの熟字訓は語単位で扱います。

「壱」「弐」は金額を記す大字、「薪」は「薪炭」と「薪能」、「舟」の書き取りは「舟状骨」で扱い、一般的な異表記が成立しやすい語を避けました。「川の小さな舟」のように読みを聞く場合は、本文に見えている字の読みを答えます。促音などを伴う「越冬」の入力「えっ」は、音訓別の集計では「エツ」にまとめます。

## 再現

```text
node scripts/audit-grade4-practice-batch2.mjs --coverage --missing-only
node scripts/audit-grade4-practice-batch2.mjs --coverage --per-character
python scripts/check-grade4-official-allocation.py <級別漢字表PDF>
python scripts/check-grade4-practice-batch2-readings.py --coverage <文化庁の音訓索引を保存したHTML>
node --test tests/kanken4-practice-expansion.test.mjs
```

不足票は増補前のデータから再現できます。監査は、第3次までの通常練習で不足していた字・形式と追加設問が一対一で一致することを検証します。文面の照合は既存4級練習、模試3回、5〜10級の展開済み設問、追加同士が対象です。正規化後の文が10字以上で編集距離22%以下を近似とし、対象字の本文への露出、安定ID、筆順パス、DaKanjiラベルも確認します。

Edgeの確認は `scripts/serve.mjs` でローカル起動し、`APP_URL` を設定して `tests/kanken4-practice-expansion-browser.mjs`、`tests/kanken4-browser.mjs`、`tests/kanken4-mock-browser.mjs` を実行します。

- 配当と採点の参照先は日本漢字能力検定協会です。 [級別漢字表](https://www.kanken.or.jp/kanken/outline/data/outline_degree_national_list20200217.pdf) [採点基準](https://www.kanken.or.jp/kanken/saiten/)
- 音訓の参照先は文化庁の常用漢字表です。 [音訓索引](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/kanji/joyokanjisakuin/)
- 書き取り105字の筆順見本はKanjiVG © Ulrich Apelの標準SVGから筆順パスを抽出しました。 [KanjiVG](https://kanjivg.tagaini.net/) [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
